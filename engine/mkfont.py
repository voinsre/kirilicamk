"""mkfont: Macedonian Cyrillic font checker and fixer (prototype).

Pure Python on top of fontTools. The same file runs under CPython and under
Pyodide (Node or a browser), so font files never have to leave the user's
machine.

Public API, JSON in and JSON out, no UI and no file system access:

    check_json(font_bytes, config_json, options_json="{}") -> str
    fix_json(font_bytes, config_json, options_json="{}")   -> (bytes, str)
    glyph_order_json(font_bytes, options_json="{}")        -> str

What "correct Macedonian" means lives in the config (config/macedonian.json),
not in this file.
"""

import copy
import io
import json
import math
import re
import zlib

from fontTools import agl
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot
from fontTools.ttLib.tables import _g_l_y_f as G

TOOL = "mkfont-prototype 0.1"
SEVERITY = ["not-applicable", "ok", "fixable-auto", "fixable-with-caveats", "not-fixable"]


def _worst(statuses):
    statuses = [s for s in statuses if s in SEVERITY]
    if not statuses:
        return "not-applicable"
    return max(statuses, key=SEVERITY.index)


def _u(cp):
    return "U+%04X" % cp


# --------------------------------------------------------------------------
# Outline helpers
# --------------------------------------------------------------------------

class _FlattenPen(BasePen):
    """Collects every contour as a closed polyline. Components are decomposed."""

    STEPS = 8

    def __init__(self, glyphSet):
        BasePen.__init__(self, glyphSet)
        self.contours = []
        self._cur = None

    def _moveTo(self, pt):
        self._cur = [pt]
        self.contours.append(self._cur)

    def _lineTo(self, pt):
        self._cur.append(pt)

    def _curveToOne(self, p1, p2, p3):
        p0 = self._cur[-1]
        n = self.STEPS
        for i in range(1, n + 1):
            t = i / n
            mt = 1 - t
            a, b, c, d = mt * mt * mt, 3 * mt * mt * t, 3 * mt * t * t, t * t * t
            self._cur.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
                              a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))

    def _qCurveToOne(self, p1, p2):
        p0 = self._cur[-1]
        n = self.STEPS
        for i in range(1, n + 1):
            t = i / n
            mt = 1 - t
            a, b, c = mt * mt, 2 * mt * t, t * t
            self._cur.append((a * p0[0] + b * p1[0] + c * p2[0],
                              a * p0[1] + b * p1[1] + c * p2[1]))

    def _closePath(self):
        if self._cur and self._cur[0] != self._cur[-1]:
            self._cur.append(self._cur[0])

    _endPath = _closePath


class Env:
    """Everything the checker and fixer need to know about one open font."""

    def __init__(self, font, cfg):
        self.font = font
        self.cfg = cfg
        self.cmap = dict(font.getBestCmap() or {})
        self.glyphSet = font.getGlyphSet()
        self.upm = font["head"].unitsPerEm
        self.is_glyf = "glyf" in font
        self.is_cff = "CFF " in font or "CFF2" in font
        self.is_var = "fvar" in font
        self._contours = {}
        self.style = self._style()
        self.is_italic = self.style["italic"]
        self.slant = math.tan(math.radians(-self.style["italicAngle"]))
        self.xh = self._height(0x78, "sxHeight", 0.5)
        self.cap = self._height(0x48, "sCapHeight", 0.7)
        te = self.cmap.get(0x442)
        self.cursive = bool(te) and len(self.spans(te, 0.5 * self.xh)) >= 3

    # -- style -------------------------------------------------------------
    def _style(self):
        font = self.font
        os2 = font["OS/2"] if "OS/2" in font else None
        fs = os2.fsSelection if os2 else 0
        mac = font["head"].macStyle
        angle = font["post"].italicAngle if "post" in font else 0
        axes = [a.axisTag for a in font["fvar"].axes] if "fvar" in font else []
        sub = (font["name"].getDebugName(17) or font["name"].getDebugName(2) or "") if "name" in font else ""
        flags = {
            "os2Italic": bool(fs & 0x01),
            "os2Oblique": bool(fs & 0x200),
            "macStyleItalic": bool(mac & 0x02),
            "italicAngle": angle,
            "subfamily": sub,
            "variableAxes": axes,
        }
        flags["italic"] = bool(flags["os2Italic"] or flags["os2Oblique"] or flags["macStyleItalic"]
                               or abs(angle) > 0.5 or re.search(r"italic|oblique", sub, re.I))
        return flags

    def _height(self, cp, os2_attr, fallback):
        g = self.cmap.get(cp)
        b = self.bounds(g) if g else None
        if b and b[3] > 0:
            return b[3]
        v = getattr(self.font["OS/2"], os2_attr, 0) if "OS/2" in self.font else 0
        return v or fallback * self.upm

    def at(self, location):
        """The same font measured at one master of a variable font (normalized axis coordinates)."""
        e = copy.copy(self)
        e.glyphSet = self.font.getGlyphSet(location=location, normalized=True)
        e._contours = {}
        e.xh = e._height(0x78, "sxHeight", 0.5)
        e.cap = e._height(0x48, "sCapHeight", 0.7)
        return e

    # -- outlines ----------------------------------------------------------
    def contours(self, glyph):
        if glyph not in self._contours:
            pen = _FlattenPen(self.glyphSet)
            try:
                self.glyphSet[glyph].draw(pen)
                cs = [c for c in pen.contours if len(c) > 2]
            except Exception:
                cs = []
            self._contours[glyph] = cs
        return self._contours[glyph]

    def bounds(self, glyph):
        pts = [p for c in self.contours(glyph) for p in c]
        if not pts:
            return None
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        return (min(xs), min(ys), max(xs), max(ys))

    def spans(self, glyph, y):
        """Inked horizontal spans of the glyph at height y (non-zero winding)."""
        hits = []
        for c in self.contours(glyph):
            for (x0, y0), (x1, y1) in zip(c, c[1:]):
                if (y0 <= y < y1) or (y1 <= y < y0):
                    hits.append((x0 + (y - y0) * (x1 - x0) / (y1 - y0), 1 if y1 > y0 else -1))
        hits.sort()
        spans, wind, start = [], 0, None
        for x, d in hits:
            if wind == 0:
                start = x
            wind += d
            if wind == 0 and start is not None:
                if x - start > 0.01 * self.upm:
                    spans.append((start, x))
                start = None
        return spans

    def contours_above(self, glyph, y):
        return sum(1 for c in self.contours(glyph) if min(p[1] for p in c) >= y)

    def unmapped_by_name(self):
        """Glyphs that exist in the font, have a standard name, but no cmap entry."""
        mapped = set(self.cmap.values())
        res = {}
        for gn in self.font.getGlyphOrder():
            if gn in mapped or "." in gn:
                continue
            try:
                u = agl.toUnicode(gn)
            except Exception:
                u = ""
            if len(u) == 1 and ord(u) not in self.cmap and self.bounds(gn):
                res.setdefault(ord(u), gn)
        return res


# --------------------------------------------------------------------------
# GSUB reading
# --------------------------------------------------------------------------

def _gsub(font):
    if "GSUB" not in font:
        return None
    t = font["GSUB"].table
    if not getattr(t, "ScriptList", None) or not getattr(t, "FeatureList", None) or not getattr(t, "LookupList", None):
        return None
    return t


def _single_map(t, lookup_index):
    lk = t.LookupList.Lookup[lookup_index]
    m, other = {}, False
    for st in lk.SubTable:
        if hasattr(st, "ExtSubTable"):
            st = st.ExtSubTable
        if isinstance(st, ot.SingleSubst):
            m.update(st.mapping)
        else:
            other = True
    return m, other


def _apply(maps, g):
    for m in maps:
        g = m.get(g, g)
    return g


def _langsys_features(ls):
    idx = list(ls.FeatureIndex)
    if getattr(ls, "ReqFeatureIndex", 0xFFFF) != 0xFFFF:
        idx.append(ls.ReqFeatureIndex)
    return idx


def _feature_maps(t, feature_indices, tag):
    lis = []
    for fi in feature_indices:
        fr = t.FeatureList.FeatureRecord[fi]
        if fr.FeatureTag == tag:
            lis.extend(fr.Feature.LookupListIndex)
    lis = sorted(set(lis))
    maps, other = [], False
    for li in lis:
        m, o = _single_map(t, li)
        maps.append(m)
        other = other or o
    return lis, maps, other


def _cyrl_script(t, script_tag="cyrl"):
    for sr in t.ScriptList.ScriptRecord:
        if sr.ScriptTag == script_tag:
            return sr.Script
    return None


def read_gsub(env):
    """Cyrillic language systems and what their 'locl' feature does."""
    t = _gsub(env.font)
    info = {"hasGSUB": t is not None, "hasCyrillicScript": False, "languages": {}, "defaultLocl": [],
            "_maps": {}, "_dflt": []}
    if t is None:
        return info
    script = _cyrl_script(t, env.cfg["language"].get("script", "cyrl"))
    if script is None:
        return info
    info["hasCyrillicScript"] = True
    rev = {}
    for cp, g in env.cmap.items():
        rev.setdefault(g, cp)
    if script.DefaultLangSys is not None:
        _, maps, _ = _feature_maps(t, _langsys_features(script.DefaultLangSys), "locl")
        info["_dflt"] = maps
        info["defaultLocl"] = sorted(chr(rev[g]) for m in maps for g in m if g in rev)
    for lr in script.LangSysRecord:
        tag = lr.LangSysTag.strip()
        lis, maps, other = _feature_maps(t, _langsys_features(lr.LangSys), "locl")
        subs = {}
        for g, cp in rev.items():
            out = _apply(maps, g)
            if out != g:
                subs[chr(cp)] = out
        info["_maps"][tag] = maps
        info["languages"][tag] = {
            "hasLocl": bool(lis),
            "substitutes": {k: subs[k] for k in sorted(subs)},
            "hasNonSingleSubstitutions": other,
        }
    return info


def stylistic_candidates(env, chars):
    """Stylistic sets / character variants that swap any of the given letters."""
    t = _gsub(env.font)
    if t is None:
        return []
    targets = {env.cmap[ord(c)]: c for c in chars if ord(c) in env.cmap}
    seen, res = set(), []
    for fr in t.FeatureList.FeatureRecord:
        tag = fr.FeatureTag
        if not (re.match(r"^(ss|cv)\d\d$", tag) or tag == "salt"):
            continue
        key = (tag, tuple(fr.Feature.LookupListIndex))
        if key in seen:
            continue
        seen.add(key)
        maps = [_single_map(t, li)[0] for li in sorted(fr.Feature.LookupListIndex)]
        hit = {c: _apply(maps, g) for g, c in targets.items() if _apply(maps, g) != g}
        if not hit:
            continue
        label = None
        params = getattr(fr.Feature, "FeatureParams", None)
        nid = getattr(params, "UINameID", None) or getattr(params, "FeatUILabelNameID", None)
        if nid:
            label = env.font["name"].getDebugName(nid)
        res.append({"feature": tag, "label": label, "substitutes": hit})
    return res


# --------------------------------------------------------------------------
# Shape heuristics (used for reporting and to decide if an italic is cursive)
# --------------------------------------------------------------------------

def shape_label(env, ch, glyph):
    b = env.bounds(glyph)
    if not b:
        return "empty glyph"
    xh = env.xh
    stems = len(env.spans(glyph, 0.5 * xh))
    barred = b[3] > 1.12 * xh
    if ch == "г":
        if barred:
            return "barred (Macedonian/Serbian italic form)"
        return "mirrored-s (Russian italic form)" if env.cursive else "upright form"
    if ch == "п":
        if barred:
            return "barred (Macedonian/Serbian italic form)"
        return "n-like (Russian italic form)" if env.cursive else "upright form"
    if ch == "т":
        if barred:
            return "barred (Macedonian/Serbian italic form)"
        return "m-like (Russian italic form)" if stems >= 3 else "upright form"
    if ch == "д":
        if b[3] > 1.2 * xh:
            return "round form with ascender (Russian italic)"
        # printed д stands on a flat bar that runs the width of the letter; a g-like д has a bowl there
        width = float(b[2] - b[0]) or 1.0
        cover = 0.0
        for k in range(5):
            for a, c in env.spans(glyph, (-0.02 + 0.02 * k) * xh):
                cover = max(cover, (c - a) / width)
        if cover >= 0.7:
            return "upright form (printed д standing on a flat bar)"
        ref = env.cmap.get(0x440) or env.cmap.get(0x70)
        rb = env.bounds(ref) if ref else None
        if b[1] < (0.6 * rb[1] if rb and rb[1] < 0 else -0.25 * xh):
            return "g-like form with descender (Macedonian and Serbian italic)"
        return "other form (no ascender, no descender, no foot bar)"
    if ch == "ѓ":
        return gje_shape(env, glyph)
    return "not classified"


def _column(contour, x):
    """Lowest and highest point of a closed polyline on the vertical line at x, or None."""
    ys = []
    for a, b in zip(contour, contour[1:] + contour[:1]):
        if (a[0] <= x < b[0]) or (b[0] <= x < a[0]):
            ys.append(a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1]))
    return (min(ys), max(ys)) if len(ys) >= 2 else None


def gje_gap_floor(env, bar_th):
    """The least white allowed between the accent of ѓ and the rest of the letter, in font units: 0.08 em
    (a little more than the 0.073 em of the example the owner approved), and in heavy weights as much as
    the bar is thick, up to 0.10 em."""
    rc = env.cfg.get("reconstruct") or {}
    return max(rc.get("minAcuteGap", 0.08) * env.upm,
               min(rc.get("minAcuteGapInBars", 1.0) * bar_th, rc.get("maxAcuteGapFloor", 0.10) * env.upm))


def _seg_dist2(p, a, b):
    ax, ay = a
    dx, dy = b[0] - ax, b[1] - ay
    px, py = p[0] - ax, p[1] - ay
    L = dx * dx + dy * dy
    t = 0.0 if L == 0 else max(0.0, min(1.0, (px * dx + py * dy) / L))
    ex, ey = px - t * dx, py - t * dy
    return ex * ex + ey * ey


def _outline_distance(acc, others, reach):
    """Shortest straight-line distance between one closed polyline and a set of others. Only the parts within
    reach of each other vertically are compared (the accent's foot against whatever lies under it)."""
    y_lo = min(p[1] for p in acc)
    low = [(a, b) for a, b in zip(acc, acc[1:] + acc[:1]) if min(a[1], b[1]) <= y_lo + reach]
    best = None
    for c in others:
        segs = [(a, b) for a, b in zip(c, c[1:] + c[:1]) if max(a[1], b[1]) >= y_lo - reach]
        for a, b in segs:
            for q, r in low:
                d = min(_seg_dist2(q, a, b), _seg_dist2(a, q, r))
                if best is None or d < best:
                    best = d
    return math.sqrt(best) if best is not None else None


def gje_clearance(env, glyph):
    """A barred ѓ measured on its outline: the bar's thickness and the white between the accent and the rest
    of the letter (bar and stem), as the shortest straight-line distance between the outlines; negative when
    the accent overlaps the bar. None if the glyph has no separate bar and accent."""
    tops = _top_contours(env, glyph, 0.95 * env.xh)
    if len(tops) < 2:
        return None
    bar = min(tops, key=lambda c: max(p[1] for p in c))       # the bar is the shape whose top is lowest
    acc = max((c for c in tops if c is not bar), key=lambda c: max(p[1] for p in c))
    bx0, bx1 = min(p[0] for p in bar), max(p[0] for p in bar)
    ax0, ax1 = min(p[0] for p in acc), max(p[0] for p in acc)
    ths = []
    for k in range(1, 8):
        col = _column(bar, bx0 + (bx1 - bx0) * k / 8.0)
        if col:
            ths.append(col[1] - col[0])
    th = sorted(ths)[len(ths) // 2] if ths else max(p[1] for p in bar) - min(p[1] for p in bar)
    gap = None
    lo, hi = max(bx0, ax0), min(bx1, ax1)
    if hi > lo:
        for k in range(0, 25):
            x = lo + (hi - lo) * (k + 0.5) / 25.0
            cb, ca = _column(bar, x), _column(acc, x)
            if cb and ca:
                d = ca[0] - cb[1]
                gap = d if gap is None else min(gap, d)
    if gap is None:
        gap = min(p[1] for p in acc) - max(p[1] for p in bar)
    if gap > 0:
        # not overlapping: the white between the accent and everything else in the letter, in any direction
        d2 = _outline_distance(acc, [c for c in env.contours(glyph) if c is not acc], 0.25 * env.upm)
        if d2 is not None:
            gap = min(gap, d2)
    return {"gap": gap, "barThickness": th, "floor": gje_gap_floor(env, th)}


def gje_clear_everywhere(env, glyph):
    """Does the accent of this barred ѓ clear its bar at every master of the font? (worst case returned too)"""
    cache = env.__dict__.setdefault("_gje_clear", {})
    if glyph not in cache:
        locs = _master_locations(env.font, [glyph]) if "gvar" in env.font and "fvar" in env.font else [{}]
        worst = None
        for loc in locs:
            c = gje_clearance(env.at(loc) if loc else env, glyph)
            if c is None:
                worst = None
                break
            c["location"] = loc
            c["ok"] = c["gap"] >= c["floor"] - 2      # two units of rounding
            if worst is None or (c["gap"] - c["floor"]) < (worst["gap"] - worst["floor"]):
                worst = c
        cache[glyph] = worst
    return cache[glyph]


def gje_shape(env, glyph):
    """Barred ѓ = a bar and an accent as two separate shapes above the letter, the accent clear of the bar at
    every master; anything else is unbarred, or barred with the accent on the bar."""
    tops = _top_contours(env, glyph, 0.95 * env.xh)
    if len(tops) < 2:
        return "unbarred (accent only)"
    w = gje_clear_everywhere(env, glyph)
    if w is None or w["ok"]:
        return "barred г with an accent above the bar"
    return "accent on the bar (a barred г whose accent touches or crowds the bar)"


def de_wanted(env):
    """Which д an italic should show: g-like in a cursive italic, printed in one that keeps upright structure."""
    return "g-like" if env.cursive else "printed"


def de_is_wanted(env, shape):
    return ("g-like" in shape) if env.cursive else shape.startswith("upright")


# --------------------------------------------------------------------------
# Mark placement (shared by tier 2 and tier 3)
# --------------------------------------------------------------------------

def find_mark_glyph(env, kind, upper):
    m = env.cfg["marks"][kind]
    glyphs = set(env.font.getGlyphOrder())
    if upper:
        for n in m["names"]:
            for suf in (".case", ".cap", ".uc"):
                if n + suf in glyphs and env.bounds(n + suf):
                    return n + suf, True
    for key in ("spacing", "combining"):
        cp = int(m[key], 16)
        if cp in env.cmap and env.bounds(env.cmap[cp]):
            return env.cmap[cp], False
    for n in m["names"]:
        if n in glyphs and env.bounds(n):
            return n, False
    return None, False


def place_mark(env, base_g, kind, precedents, upper, bar_width=None):
    """Where to put the font's own accent over base_g. Returns None if impossible."""
    bb = env.bounds(base_g)
    if not bb or not env.is_glyf:
        return None
    glyf = env.font["glyf"]
    bcx = (bb[0] + bb[2]) / 2
    found = None
    for pch in precedents:
        pg = env.cmap.get(ord(pch))
        if not pg or pg not in glyf.glyphs:
            continue
        gl = glyf[pg]
        if not gl.isComposite() or len(gl.components) != 2:
            continue
        comps = list(gl.components)
        if any(hasattr(c, "transform") or not hasattr(c, "x") for c in comps):
            continue
        boxes = [env.bounds(c.glyphName) for c in comps]
        if not all(boxes):
            continue
        # the mark is the component that sits higher
        if boxes[0][1] + comps[0].y > boxes[1][1] + comps[1].y:
            comps.reverse()
            boxes.reverse()
        (c0, c1), (pb, mb) = comps, boxes
        if mb[1] + c1.y < (pb[1] + pb[3]) / 2 + c0.y:
            continue
        off = ((mb[0] + mb[2]) / 2 + c1.x) - ((pb[0] + pb[2]) / 2 + c0.x)
        dtop = bb[3] - (pb[3] + c0.y)
        dy = (c1.y - c0.y) + (dtop if abs(dtop) > 0.03 * env.upm else 0)
        found = (c1.glyphName, mb, bcx + off, dy, "accent and placement copied from " + pch)
        break
    if found is None:
        mark, is_case = find_mark_glyph(env, kind, upper)
        if not mark:
            return None
        mb = env.bounds(mark)
        dy = 0 if (not upper or is_case) else (env.cap - env.xh)
        mcy = (mb[1] + mb[3]) / 2 + dy
        bcy = (bb[1] + bb[3]) / 2
        found = (mark, mb, bcx + (mcy - bcy) * env.slant, dy,
                 "font's own accent, centred on the base letter")
    mark, mb, target_cx, dy, how = found
    sx = 1.0
    mw = mb[2] - mb[0]
    if bar_width and mw > 0:
        want = bar_width * (bb[2] - bb[0])
        if abs(want - mw) / mw > 0.12:
            sx = want / mw
    dx = target_cx - sx * (mb[0] + mb[2]) / 2
    return {"mark": mark, "dx": int(round(dx)), "dy": int(round(dy)), "xScale": round(sx, 4), "placement": how}


def plan_compose(env, spec):
    base_g = env.cmap.get(ord(spec["base"]))
    if not base_g:
        return {"method": None, "verdict": "not-fixable", "reason": "base letter %s is missing" % spec["base"]}
    same = spec.get("sameAs")
    if same and env.cmap.get(ord(same[0])) == base_g and ord(same[1]) in env.cmap:
        return {"method": "alias-latin-accented", "glyph": env.cmap[ord(same[1])], "verdict": "fixable-auto",
                "note": "Cyrillic %s shares its glyph with Latin %s, so Latin %s is reused" % (spec["base"], same[0], same[1])}
    if not env.is_glyf:
        return {"method": None, "verdict": "not-fixable",
                "reason": "glyph composition is implemented for TrueType (glyf) outlines only in this prototype"}
    pl = place_mark(env, base_g, spec["mark"], spec.get("precedents", ""), spec["base"].isupper(), spec.get("barWidth"))
    if not pl:
        return {"method": None, "verdict": "not-fixable", "reason": "the font has no usable %s accent" % spec["mark"]}
    pl.update({"method": "composite", "base": base_g, "verdict": "fixable-with-caveats"})
    return pl


def plan_coverage(env):
    letters = env.cfg["letters"]
    required = letters["upper"] + letters["lower"] + letters["accented"]
    recommended = letters.get("recommended", "")
    unmapped = None
    plan = {}
    for ch in required + recommended:
        cp = ord(ch)
        if cp in env.cmap:
            continue
        if unmapped is None:
            unmapped = env.unmapped_by_name()
        if cp in unmapped:
            p = {"method": "map-existing-glyph", "glyph": unmapped[cp], "verdict": "fixable-auto"}
        elif ch in env.cfg["alias"] and ord(env.cfg["alias"][ch]) in env.cmap:
            lat = env.cfg["alias"][ch]
            p = {"method": "alias", "glyph": env.cmap[ord(lat)], "latin": lat, "verdict": "fixable-auto"}
        elif ch in env.cfg["compose"]:
            p = plan_compose(env, env.cfg["compose"][ch])
        else:
            p = {"method": None, "verdict": "not-fixable",
                 "reason": "this letter cannot be built from other glyphs; it has to be drawn"}
        p["codepoint"] = _u(cp)
        p["required"] = ch in required
        plan[ch] = p
    return {
        "required": required,
        "present": "".join(c for c in required if ord(c) in env.cmap),
        "missing": "".join(c for c in required if ord(c) not in env.cmap),
        "missingRecommended": "".join(c for c in recommended if ord(c) not in env.cmap),
        "plan": plan,
    }


# --------------------------------------------------------------------------
# Letter forms
# --------------------------------------------------------------------------

def plan_traditional(env, gs):
    """Fonts whose DEFAULT Cyrillic letters are the Bulgarian forms, with the traditional ones behind a language rule.

    Macedonian uses the traditional forms, so those become the default (cmap), exactly as tier 1 does for italics.
    """
    tc = env.cfg.get("traditional")
    if not tc:
        return None
    letters = env.cfg["letters"]
    wanted = set(letters["upper"] + letters["lower"] + letters["accented"] + letters.get("recommended", ""))
    for lang in tc["sourceLanguages"]:
        info = gs["languages"].get(lang)
        if not info:
            continue
        subs = info["substitutes"]
        markers = [c for c in tc["markerLetters"] if c in subs]
        if len(markers) >= tc["minMarkers"]:
            return {"source": "locl " + lang, "markers": "".join(markers),
                    "letters": {c: g for c, g in subs.items() if c in wanted}}
    return None


def analyse_forms(env, gs, source_feature=None):
    cfg = env.cfg
    italic = env.is_italic
    policy = cfg["forms"]["italic" if italic else "upright"]
    letters = [k for k in cfg["forms"]["italic"] if not k.startswith("_")]
    sources = cfg["locl"]["sourceLanguages"]
    report_langs = cfg["locl"]["reportLanguages"]
    locl_targets = set()
    for lang in sources:
        for m in gs["_maps"].get(lang, []):
            locl_targets.update(m.values())
    cands = stylistic_candidates(env, letters) if italic else []
    out = {}
    for ch in letters:
        cp = ord(ch)
        pol = policy.get(ch, "keep") if italic else "keep"
        e = {"codepoint": _u(cp), "policy": pol if italic else "upright: never changed",
             "default": None, "localized": {}, "target": None, "status": "not-applicable"}
        out[ch] = e
        g = env.cmap.get(cp)
        if not g:
            e["status"] = "missing"
            continue
        d = _apply(gs["_dflt"], g)
        e["default"] = {"glyph": d, "shape": shape_label(env, ch, d)}
        e["defaultIsLocalized"] = d in locl_targets
        for lang in report_langs:
            if lang in gs["_maps"]:
                lg = _apply(gs["_maps"][lang], g)
                e["localized"][lang] = {"glyph": lg, "shape": shape_label(env, ch, lg)} if lg != d else None
        if not italic:
            continue
        if pol == "by-style":
            # д: the g-like form in a cursive italic, the printed form in an italic that keeps upright structure.
            # Decided by the outline, never by which feature supplied the glyph.
            want = de_wanted(env)
            e["wanted"] = want
            mkd_form = e["localized"].get("MKD")
            if de_is_wanted(env, e["default"]["shape"]):
                e["status"] = "ok"
                e["note"] = "the default italic letter is the %s form, which is right for this kind of italic" % want
                if mkd_form and de_is_wanted(env, mkd_form["shape"]) and "MKD" in sources:
                    e["target"] = {"glyph": mkd_form["glyph"], "source": "locl MKD"}
                    e["status"] = "fixable-auto"
                    e["note"] = "the font has its own %s form for Macedonian; it will be made the default" % want
                elif mkd_form and not de_is_wanted(env, mkd_form["shape"]):
                    e["status"] = "fixable-auto"
                    e["mkdRule"] = "remove"
                    e["note"] = ("the default is the %s form, but the font's own MKD rules swap it to another form "
                                 "(%s); the fix removes that rule" % (want, mkd_form["shape"]))
                continue
            order = [l for l in sources if l in e["localized"]] + [l for l in e["localized"] if l not in sources]
            for lang in order:
                lf = e["localized"].get(lang)
                if lf and de_is_wanted(env, lf["shape"]):
                    e["target"] = {"glyph": lf["glyph"], "source": "locl " + lang}
                    break
            if e["target"]:
                e["status"] = "fixable-auto"
                e["note"] = ("the default italic letter is the %s; the font's own %s form (%s) will be made the default"
                             % (e["default"]["shape"], want, e["target"]["source"]))
            else:
                alts = [{"feature": c["feature"], "label": c["label"], "glyph": c["substitutes"][ch]}
                        for c in cands if ch in c["substitutes"]
                        and de_is_wanted(env, shape_label(env, ch, c["substitutes"][ch]))]
                chosen = next((a for a in alts if a["feature"] == source_feature), None)
                if chosen:
                    e["target"] = {"glyph": chosen["glyph"], "source": "feature " + chosen["feature"]}
                    e["status"] = "fixable-with-caveats"
                elif alts:
                    e["alternates"] = alts
                    e["status"] = "fixable-with-caveats"
                    e["note"] = ("the default italic letter is the %s; a %s form exists in %s (pass sourceFeature to "
                                 "use it)" % (e["default"]["shape"], want, alts[0]["feature"]))
                else:
                    e["status"] = "not-fixable"
                    e["note"] = ("the default italic letter is the %s and the font has no %s form anywhere; "
                                 "a candidate for reconstruction" % (e["default"]["shape"], want))
            continue
        if pol == "barred":
            # ѓ (owner decision): in a cursive italic it is the barred г with the font's acute, matching the г.
            if not env.cursive:
                e["status"] = "ok"
                e["note"] = "this italic keeps upright letter structure, so ѓ is the upright г with its accent"
                continue
            mkd_form = e["localized"].get("MKD")
            em = float(env.upm)
            clr = lambda w: {"gap": round(w["gap"] / em, 4), "needed": round(w["floor"] / em, 4),
                             "barThickness": round(w["barThickness"] / em, 4), "at": w["location"], "ok": w["ok"]}
            w0 = gje_clear_everywhere(env, e["default"]["glyph"])
            if w0:
                # the accent's distance from the bar at the master where it is smallest, in em
                e["clearance"] = clr(w0)
            if e["default"]["shape"].startswith("barred"):
                e["status"] = "ok"
                e["note"] = "the default is already the barred г with an accent clear of the bar"
            elif mkd_form and mkd_form["shape"].startswith("barred"):
                e["target"] = {"glyph": mkd_form["glyph"], "source": "locl MKD"}
                e["status"] = "fixable-auto"
                e["note"] = "the font's own Macedonian ѓ is the barred form, its accent clear of the bar; it will be made the default"
            else:
                e["status"] = "not-fixable"
                crowded = [f for f in [e["default"], mkd_form] if f and f["shape"].startswith("accent on the bar")]
                e["note"] = (("the font's own barred ѓ has its accent on the bar" if crowded else "ѓ is not the barred form")
                             + ", and it cannot be built here (it needs a barred г, the font's acute and TrueType outlines)")
                if crowded:
                    e["ownClearance"] = clr(gje_clear_everywhere(env, crowded[0]["glyph"]))
            continue
        if pol == "keep":
            e["status"] = "info"
            continue
        mkd = e["localized"].get("MKD")
        target = None
        if "MKD" in sources and mkd:
            target = {"glyph": mkd["glyph"], "source": "locl MKD"}
        elif pol in ("localized", "preferred"):
            for lang in sources:
                if lang != "MKD" and e["localized"].get(lang):
                    target = {"glyph": e["localized"][lang]["glyph"], "source": "locl " + lang}
                    break
        if target:
            e["target"] = target
            e["status"] = "fixable-auto"
            continue
        shape = e["default"]["shape"]
        if d in locl_targets or "Macedonian" in shape:
            e["status"] = "ok"
            e["note"] = "the default glyph is already the localized form"
        elif pol == "font-mkd-only":
            e["status"] = "ok"
            e["note"] = "left as designed (changed only when the font's own MKD rules change it)"
        elif not env.cursive:
            e["status"] = "ok"
            e["note"] = "this italic keeps upright letter structure, so no localized form is needed"
        else:
            alts = [{"feature": c["feature"], "label": c["label"], "glyph": c["substitutes"][ch]}
                    for c in cands if ch in c["substitutes"]]
            chosen = next((a for a in alts if a["feature"] == source_feature), None)
            if chosen:
                e["target"] = {"glyph": chosen["glyph"], "source": "feature " + chosen["feature"]}
                e["status"] = "fixable-with-caveats"
            elif pol == "preferred":
                e["status"] = "ok"
                e["note"] = "the font has no Serbian-type form for this letter; the standard form is kept"
                if alts:
                    e["alternates"] = alts
                    e["note"] = ("no Serbian-type form under locl, so the standard form is kept; an alternate exists "
                                 "in %s (pass sourceFeature to use it)" % alts[0]["feature"])
            elif alts:
                e["alternates"] = alts
                e["status"] = "fixable-with-caveats"
                e["note"] = "an alternate exists in %s; pass sourceFeature to use it (check it is the right form first)" % alts[0]["feature"]
            else:
                spec = cfg["experimentalCompose"].get(ch)
                p = plan_compose(env, spec) if spec else None
                if p and p["method"] == "composite":
                    e["experimental"] = p
                    e["status"] = "fixable-with-caveats"
                    e["note"] = "no localized form in the font; tier 3 can compose one (experimental)"
                else:
                    e["status"] = "not-fixable"
                    e["note"] = ("no localized form in the font and no recipe to compose one"
                                 if not p else "cannot compose: " + p.get("reason", ""))
    return out, cands


def analyse_gje(env, gs, forms):
    cp = 0x453
    g = env.cmap.get(cp)
    if not g:
        return {"present": False, "note": "the letter is missing"}
    res = {"present": True, "glyph": g, "status": "info"}
    ge = env.cmap.get(0x433)
    ge_loc = {v["glyph"] for v in (forms.get("г", {}).get("localized") or {}).values() if v}
    how = "drawn as its own outline"
    if env.is_glyf and env.font["glyf"][g].isComposite():
        comps = [c.glyphName for c in env.font["glyf"][g].components]
        res["components"] = comps
        if comps[0] == ge:
            base = "the default " + chr(0x433)
        elif comps[0] in ge_loc:
            base = "the localized " + chr(0x433)
        else:
            base = "glyph " + comps[0]
        how = "composite of %s + %s" % (base, " + ".join(comps[1:]) or "nothing")
    marks = env.contours_above(g, 0.92 * env.xh)
    res["marksAboveXHeight"] = marks
    res["bodyShape"] = shape_label(env, "г", g) if marks == 0 else None
    stems = len(env.spans(g, 0.5 * env.xh))
    if not env.is_italic:
        body = "upright letter"
    elif not env.cursive:
        body = "italic with upright structure"
    else:
        body = "accent only, no bar" if marks <= 1 else "bar plus accent (%d separate marks above the letter)" % marks
    res["localizedVariants"] = {}
    for lang, m in gs["_maps"].items():
        if lang in env.cfg["locl"]["reportLanguages"]:
            lg = _apply(m, g)
            res["localizedVariants"][lang] = lg if lg != g else None
    res["description"] = "%s; %s; %d stem(s) at mid height" % (how, body, stems)
    res["policy"] = env.cfg["forms"]["italic"].get(chr(cp), "keep") if env.is_italic else "upright: never changed"
    return res


# --------------------------------------------------------------------------
# Licence
# --------------------------------------------------------------------------

def licence_info(font):
    name = font["name"]

    def get(i):
        return name.getDebugName(i) or ""

    copyright_, lic, url = get(0), get(13), get(14)
    text = copyright_ + "\n" + lic
    low = (text + "\n" + url).lower()
    is_ofl = "open font license" in low or "scripts.sil.org/ofl" in low or "openfontlicense.org" in low
    rfn = []
    for m in re.finditer(r"Reserved Font Names?\s*:?\s+(.+?)(?:\.\s|\.$|\n|$)", text, re.I):
        for part in re.split(r",|\band\b|\bor\b", m.group(1)):
            p = part.strip().strip("\"'<>()" + chr(0x201C) + chr(0x201D) + chr(0x2018) + chr(0x2019)).strip()
            if p and len(p) < 60 and p not in rfn:
                rfn.append(p)
    fs_type = font["OS/2"].fsType if "OS/2" in font else None
    return {"copyright": copyright_, "licenceDescription": lic[:300], "licenceURL": url, "isOFL": is_ofl,
            "reservedFontNames": rfn, "embeddingBits": fs_type}


def name_plan(font, cfg, options=None, experimental=False):
    """Pick the output family name. A name that contains one of the font's Reserved Font Names is never used."""
    options = options or {}
    naming = cfg["naming"]
    old_family = font["name"].getBestFamilyName() or "Font"
    reserved = licence_info(font)["reservedFontNames"]

    def clash(n):
        return [r for r in reserved if r.lower() in n.lower()]

    def label(n):
        return n if (not experimental or "experimental" in n.lower()) else n + " Experimental"

    default = "%s %s" % (old_family, naming["experimentalSuffix"] if experimental else naming["suffix"])
    fallback = label("%s %04X" % (naming["reservedFallback"], zlib.crc32(old_family.encode("utf-8")) & 0xFFFF))
    cands = [("default-suffix", default), ("generated-fallback", fallback)]
    if options.get("familyName"):
        cands.insert(0, ("option", label(options["familyName"])))
    rejected, chosen = [], None
    for source, n in cands:
        if clash(n) and source != "generated-fallback":
            rejected.append({"name": n, "source": source, "reservedFontNames": clash(n)})
            continue
        chosen = (source, n)
        break
    return {"oldFamily": old_family, "newFamily": chosen[1], "familyNameSource": chosen[0],
            "defaultFamily": default, "fallbackFamily": fallback, "rejectedFamilyNames": rejected,
            "reservedFontNames": reserved, "reservedNameConflict": clash(chosen[1])}


# --------------------------------------------------------------------------
# CHECK
# --------------------------------------------------------------------------

def identity(env):
    font = env.font
    name = font["name"]
    return {
        "family": name.getBestFamilyName(),
        "subfamily": name.getBestSubFamilyName(),
        "fullName": name.getDebugName(4),
        "postScriptName": name.getDebugName(6),
        "version": name.getDebugName(5),
        "outlines": "TrueType (glyf)" if env.is_glyf else ("CFF" if env.is_cff else "other"),
        "variable": env.is_var,
        "glyphCount": len(font.getGlyphOrder()),
        "unitsPerEm": env.upm,
    }


def check_font(font, cfg, options=None):
    options = options or {}
    env = Env(font, cfg)
    gs = read_gsub(env)
    cov = plan_coverage(env)
    forms, cands = analyse_forms(env, gs, options.get("sourceFeature"))
    gje = analyse_gje(env, gs, forms)
    italic = env.is_italic
    report_langs = cfg["locl"]["reportLanguages"]
    trad = plan_traditional(env, gs)

    # reconstruction: what tier 4 could draw in this file, and what was already drawn in it by this tool
    recon = plan_reconstruction(env, forms)
    recon.pop("_designed", None)
    recon.pop("_need", None)
    version = font["name"].getDebugName(5) or ""
    m_rec = re.search(r"RECONSTRUCTED\(([0-9A-F,]+)\)", version)
    rec_done = [chr(int(h, 16)) for h in m_rec.group(1).split(",")] if m_rec else []
    for ch, p in recon["letters"].items():
        if ch in forms:
            forms[ch]["reconstruct"] = p
            if ch == "ѓ" and forms[ch]["status"] == "not-fixable" and p.get("barredGe") == "designed":
                forms[ch]["status"] = "fixable-auto"
                forms[ch]["note"] = (("the font's own barred ѓ has its accent on the bar" if forms[ch].get("ownClearance")
                                      else "ѓ is not the barred form")
                                     + "; the fix builds it from the font's own barred г and its acute, with the accent clear of the bar")
            elif forms[ch]["status"] == "not-fixable" or (forms[ch].get("experimental") and not forms[ch].get("target")):
                forms[ch]["status"] = "fixable-with-caveats"
                forms[ch]["note"] = "no designed Macedonian form in the font; the reconstruction tier can draw one to match it"
    for ch in rec_done:
        if ch in forms:
            forms[ch]["reconstructed"] = True

    # verdict: coverage
    req_plan = [p for p in cov["plan"].values() if p["required"]]
    v_cov = {"status": _worst([p["verdict"] for p in req_plan]) if req_plan else "ok"}
    if req_plan:
        v_cov["detail"] = "missing: " + " ".join(cov["missing"])
    else:
        v_cov["detail"] = "all %d required letters are present" % len(cov["required"])

    # verdict: italic forms
    if not italic:
        v_forms = {"status": "not-applicable",
                   "detail": "upright font: Macedonian uses the standard upright forms, nothing to localize"}
    else:
        active = {c: e for c, e in forms.items() if e["status"] in SEVERITY}
        st = _worst([e["status"] for e in active.values()])
        need = [c for c, e in active.items() if e["status"] not in ("ok", "not-applicable")]
        if not need:
            detail = ("default italic forms are already right for Macedonian"
                      if env.cursive else "italic with upright letter structure: no localized forms needed")
        else:
            detail = "; ".join("%s: %s%s" % (c, forms[c]["status"],
                                             (" via " + forms[c]["target"]["source"]) if forms[c]["target"] else "")
                               for c in need)
        v_forms = {"status": st, "detail": detail, "cursiveItalic": env.cursive}

    # verdict: MKD language system
    langs = gs["languages"]
    will_localize = italic and any(e["target"] for e in forms.values())
    only_experimental = italic and not will_localize and any(e.get("experimental") for e in forms.values())
    if "MKD" in langs:
        v_lang = {"status": "ok", "detail": "the font has an MKD language system"}
        if not italic and langs["MKD"]["substitutes"]:
            v_lang["warning"] = ("upright MKD rules change %s; Macedonian normally keeps the standard upright forms"
                                 % " ".join(langs["MKD"]["substitutes"]))
    elif will_localize and gs["hasCyrillicScript"]:
        v_lang = {"status": "fixable-auto",
                  "detail": "no MKD language system (%s); one will be added"
                            % ("only " + ", ".join(sorted(langs)) if langs else "no Cyrillic languages listed")}
    elif only_experimental:
        v_lang = {"status": "fixable-with-caveats",
                  "detail": "no MKD language system; one is added only if tier 3 (experimental) builds the forms"}
    elif will_localize:
        v_lang = {"status": "fixable-with-caveats",
                  "detail": "the font has no Cyrillic script table in GSUB; forms can still be made default, "
                            "but no MKD language system is added"}
    else:
        v_lang = {"status": "not-applicable" if not italic else "ok",
                  "detail": "no MKD language system, and none is needed because the default forms are used"}

    verdicts = {
        "coverage": v_cov,
        "italicForms": v_forms,
        "macedonianLanguageSystem": v_lang,
        "gje": {"status": "info", "detail": gje.get("description") or gje.get("note")},
    }
    if trad:
        verdicts["defaultForms"] = {
            "status": "fixable-auto",
            "detail": "the default letters %s are Bulgarian forms; the font's own traditional forms (%s) will be "
                      "made the default" % (" ".join(sorted(trad["letters"])), trad["source"])}
    elif not italic and env.cursive:
        # an upright (or script) font whose default г п т are cursive shapes, with nothing in the font to switch to
        odd = [c for c in "гпт" if forms.get(c, {}).get("default")
               and not forms[c]["default"]["shape"].startswith("upright")]
        verdicts["defaultForms"] = {
            "status": "not-fixable", "letters": "".join(odd),
            "detail": "this is not an italic, but its default %s are cursive shapes (Bulgarian-style or handwriting "
                      "forms that read as Latin n and m), and the font has no traditional forms to make the default. "
                      "The reconstruction tier is not attempted on upright or script faces" % " ".join(odd)}
    else:
        verdicts["defaultForms"] = {"status": "ok", "detail": "no Bulgarian default forms found through the font's language rules"}
    verdicts["overall"] = _worst([v_cov["status"], v_forms["status"], v_lang["status"], verdicts["defaultForms"]["status"]])

    # naming: can the default "<family> MK" be used, or does the font reserve its name?
    np = name_plan(font, cfg)
    default_blocked = [r for r in np["rejectedFamilyNames"] if r["source"] == "default-suffix"]
    naming = {"defaultFamily": np["defaultFamily"], "defaultAllowed": not default_blocked,
              "familyNameRequired": bool(default_blocked),
              "reservedFontNames": np["reservedFontNames"],
              "fallbackFamily": np["fallbackFamily"] if default_blocked else None,
              "note": "Reserved Font Names are read from the name table (IDs 0 and 13) only. Some fonts declare "
                      "them only in OFL.txt, which this tool never sees: a library pipeline must read that file too."}
    if default_blocked:
        naming["detail"] = ("the font reserves %s, so '%s' may not be used: pass familyName, or the fixer names "
                            "the output '%s'" % (", ".join("'%s'" % r for r in default_blocked[0]["reservedFontNames"]),
                                                 np["defaultFamily"], np["fallbackFamily"]))

    # which kind of italic be this font shows, in plain words (for a font page). It never decides eligibility.
    be = forms.get(chr(0x431), {})
    if not italic:
        italic_be = {"now": "upright", "afterDefaultFix": "upright",
                     "detail": "upright font: the standard upright letter, never changed"}
    elif not be.get("default"):
        italic_be = {"now": "missing", "afterDefaultFix": "missing", "detail": "the letter is missing"}
    else:
        now = "serbian-type" if be.get("defaultIsLocalized") else "standard"
        after_fix = "serbian-type" if (now == "serbian-type" or be.get("target")) else "standard"
        if now == "serbian-type":
            detail = "the default italic letter is the Serbian-type form (like a Greek delta)"
        elif after_fix == "serbian-type":
            detail = ("the default italic letter is the standard form; the font has a Serbian-type form (%s) that a "
                      "default fix makes the default" % be["target"]["source"])
        else:
            detail = ("the italic letter is the standard form and the font has no Serbian-type form; "
                      "this is allowed and does not affect library eligibility")
        italic_be = {"now": now, "afterDefaultFix": after_fix, "detail": detail,
                     "note": "read from the font's MKD/SRB rules, not from the outline: a font whose only italic "
                             "letter is drawn in the Serbian-type shape with no such rule is reported as standard"}

    # experimental (tier 3) marking, so a library pipeline can exclude such fonts
    tier3_output = (TOOL + " EXPERIMENTAL") in version or "experimental" in (np["oldFamily"] or "").lower()
    tier3_only = [c for c, e in forms.items() if e.get("experimental")] if italic else []
    reasons = []
    if tier3_output:
        reasons.append("this file was built with tier 3: it contains mechanically composed (experimental) letters")
    if tier3_only:
        can = [c for c in tier3_only if c in recon["letters"]]
        reasons.append("%s: the font has no designed Macedonian form%s"
                       % (" ".join(tier3_only), "; the reconstruction tier can draw %s" % " ".join(can) if can else ""))
    bad_forms = [c for c, e in forms.items() if italic and e["status"] == "not-fixable"]
    if bad_forms:
        can2 = [c for c in bad_forms if c in recon["letters"]]
        reasons.append("%s: the font has no form of the right kind%s" % (" ".join(bad_forms),
                       "; the reconstruction tier can build %s" % " ".join(can2) if can2 else ""))
    if v_cov["status"] == "not-fixable":
        reasons.append("required letters are missing and cannot be built")
    if verdicts["defaultForms"]["status"] == "not-fixable":
        reasons.append("%s: cursive default shapes in a font that is not an italic, with no traditional forms to switch to"
                       % " ".join(verdicts["defaultForms"]["letters"]))

    return {
        "tool": TOOL,
        "configVersion": cfg.get("configVersion"),
        "font": identity(env),
        "style": env.style,
        "coverage": cov,
        "openType": {
            "hasGSUB": gs["hasGSUB"],
            "hasCyrillicScript": gs["hasCyrillicScript"],
            "cyrillicLanguageSystems": sorted(langs),
            "locl": {lang: (langs[lang] if lang in langs else None) for lang in report_langs},
            "otherLanguages": {k: v for k, v in langs.items() if k not in report_langs},
            "defaultLoclTouches": gs["defaultLocl"],
            "stylisticAlternates": cands,
        },
        "forms": forms,
        "gje": gje,
        "licence": licence_info(font),
        "naming": naming,
        "italicBe": italic_be,
        "traditional": trad,
        "reconstruction": {"isOutput": bool(rec_done), "letters": rec_done, "possible": sorted(recon["letters"]),
                           "plan": recon["letters"], "problems": recon["problems"], "notes": recon["notes"],
                           "beNote": recon.get("beNote"), "deNote": recon.get("deNote"),
                           "note": "letters listed under 'letters' were drawn by this tool to match the font, not by "
                                   "its designer; say so wherever the font is offered"},
        "experimental": {"tier3Output": tier3_output, "tier3OnlyLetters": tier3_only,
                         "note": "tier 3 never runs in a default fix; it needs options.experimental"},
        "library": {"eligible": not reasons, "reasons": reasons,
                    "note": "eligible = correct for Macedonian as is, or after a default fix (tiers 1 and 2), "
                            "with no experimental letters"},
        "verdicts": verdicts,
    }


# --------------------------------------------------------------------------
# FIX helpers
# --------------------------------------------------------------------------

def set_cmap(env, cp, glyph):
    for t in env.font["cmap"].tables:
        if t.isUnicode() and t.format in (4, 12):
            t.cmap[cp] = glyph
    env.cmap[cp] = glyph


def _unique_name(env, wanted):
    names = set(env.font.getGlyphOrder())
    n, i = wanted, 1
    while n in names:
        n = "%s.mk%d" % (wanted, i)
        i += 1
    return n


def _load_all(font):
    for tag in font.keys():
        try:
            font[tag]
        except Exception:
            pass


def add_composite(env, log, name, base, mark, dx, dy, sx):
    """Append a TrueType composite glyph [base, mark] and keep every dependent table consistent."""
    font = env.font
    if not env.__dict__.get("_all_loaded"):
        _load_all(font)
        env._all_loaded = True
    glyf = font["glyf"]
    g = G.Glyph()
    g.numberOfContours = -1
    g.components = []
    c = G.GlyphComponent()
    c.glyphName, c.x, c.y = base, 0, 0
    c.flags = G.ROUND_XY_TO_GRID | G.USE_MY_METRICS
    g.components.append(c)
    c = G.GlyphComponent()
    c.glyphName, c.x, c.y = mark, int(dx), int(dy)
    c.flags = G.ROUND_XY_TO_GRID
    if abs(sx - 1.0) > 1e-3:
        c.transform = [[sx, 0], [0, 1]]
    g.components.append(c)
    glyf[name] = g
    font.setGlyphOrder(list(glyf.glyphOrder))
    g.recalcBounds(glyf)
    adv = font["hmtx"].metrics[base][0]
    font["hmtx"].metrics[name] = (adv, g.xMin)
    if "vmtx" in font:
        font["vmtx"].metrics[name] = font["vmtx"].metrics[base]
    for tag in ("hdmx", "LTSH"):
        if tag in font:
            del font[tag]
            log["actions"].append({"type": "drop-table", "table": tag,
                                   "why": "per-glyph device metric cache; cannot be extended for new glyphs"})
    if "GDEF" in font and getattr(font["GDEF"].table, "GlyphClassDef", None):
        font["GDEF"].table.GlyphClassDef.classDefs[name] = 1
    if "gvar" in font:
        _add_gvar(font, name, base, mark)
    if "HVAR" in font:
        _add_hvar(font, name, base)
    _inherit_kerning(font, name, base)
    env.glyphSet = font.getGlyphSet()
    env._contours.pop(name, None)


def _add_gvar(font, name, base, mark):
    """Variable fonts: the new composite follows its base's advance; the accent tracks the centre."""
    from fontTools.ttLib.tables.TupleVariation import TupleVariation
    gvar = font["gvar"]
    mark_adv = {}
    for tv in gvar.variations.get(mark, []):
        ph = tv.coordinates[-4:]
        l, r = (ph[0] or (0, 0)), (ph[1] or (0, 0))
        mark_adv[tuple(sorted(tv.axes.items()))] = r[0] - l[0]
    out = []
    for tv in gvar.variations.get(base, []):
        ph = [p if p is not None else (0, 0) for p in tv.coordinates[-4:]]
        d_adv = ph[1][0] - ph[0][0]
        d_mark = mark_adv.get(tuple(sorted(tv.axes.items())), 0)
        shift = int(round((d_adv - d_mark) / 2.0))
        out.append(TupleVariation(dict(tv.axes), [(0, 0), (shift, 0)] + ph))
    gvar.variations[name] = out


def _add_hvar(font, name, base):
    from fontTools.varLib import builder
    hvar = font["HVAR"].table
    order = font.getGlyphOrder()
    if getattr(hvar, "AdvWidthMap", None) is None:
        # implicit mapping (glyph id = delta-set index): make it explicit so the new glyph can share its base's deltas
        n_items = hvar.VarStore.VarData[0].ItemCount
        base_id = order.index(base)
        mapping = [(i if i < n_items else 0) for i in range(len(order))]
        mapping[order.index(name)] = base_id if base_id < n_items else 0
        hvar.AdvWidthMap = builder.buildVarIdxMap(mapping, order)
    else:
        hvar.AdvWidthMap.mapping[name] = hvar.AdvWidthMap.mapping[base]
    for attr in ("LsbMap", "RsbMap"):
        m = getattr(hvar, attr, None)
        if m is not None and base in m.mapping:
            m.mapping[name] = m.mapping[base]


def _inherit_kerning(font, new, like):
    """Give a new glyph the same kerning as the glyph it is built on."""
    if "GPOS" in font and getattr(font["GPOS"].table, "LookupList", None):
        for lk in font["GPOS"].table.LookupList.Lookup:
            for st in lk.SubTable:
                if hasattr(st, "ExtSubTable"):
                    st = st.ExtSubTable
                if not isinstance(st, ot.PairPos):
                    continue
                if st.Format == 2:
                    if like in st.Coverage.glyphs:
                        st.Coverage.glyphs.append(new)
                        c1 = st.ClassDef1.classDefs.get(like, 0)
                        if c1:
                            st.ClassDef1.classDefs[new] = c1
                    c2 = st.ClassDef2.classDefs.get(like, 0)
                    if c2:
                        st.ClassDef2.classDefs[new] = c2
                elif st.Format == 1:
                    for ps in st.PairSet:
                        extra = []
                        for rec in ps.PairValueRecord:
                            if rec.SecondGlyph == like:
                                r = ot.PairValueRecord()
                                r.SecondGlyph = new
                                r.Value1 = rec.Value1
                                r.Value2 = rec.Value2
                                extra.append(r)
                        ps.PairValueRecord.extend(extra)
                        ps.PairValueCount = len(ps.PairValueRecord)
                    if like in st.Coverage.glyphs:
                        src = st.PairSet[st.Coverage.glyphs.index(like)]
                        ps = ot.PairSet()
                        ps.PairValueRecord = list(src.PairValueRecord)
                        ps.PairValueCount = len(ps.PairValueRecord)
                        st.Coverage.glyphs.append(new)
                        st.PairSet.append(ps)
                        st.PairSetCount = len(st.PairSet)
    if "kern" in font:
        for sub in font["kern"].kernTables:
            table = getattr(sub, "kernTable", None)
            if not isinstance(table, dict):
                continue
            extra = {}
            for (l, r), v in table.items():
                if l == like:
                    extra[(new, r)] = v
                if r == like:
                    extra[(l, new)] = v
            table.update(extra)


def _add_single_subst_lookup(t, mapping):
    st = ot.SingleSubst()
    st.mapping = dict(mapping)
    lk = ot.Lookup()
    lk.LookupType = 1
    lk.LookupFlag = 0
    lk.SubTable = [st]
    lk.SubTableCount = 1
    t.LookupList.Lookup.append(lk)
    t.LookupList.LookupCount = len(t.LookupList.Lookup)
    return len(t.LookupList.Lookup) - 1


def _add_feature(t, tag, lookups):
    fr = ot.FeatureRecord()
    fr.FeatureTag = tag
    fr.Feature = ot.Feature()
    fr.Feature.FeatureParams = None
    fr.Feature.LookupListIndex = list(lookups)
    fr.Feature.LookupCount = len(lookups)
    t.FeatureList.FeatureRecord.append(fr)
    t.FeatureList.FeatureCount = len(t.FeatureList.FeatureRecord)
    return len(t.FeatureList.FeatureRecord) - 1


def ensure_mkd(env, log, loc_map):
    """Add an MKD language system under the Cyrillic script, if the font has none."""
    t = _gsub(env.font)
    tag = env.cfg["language"]["openTypeTag"]
    script = _cyrl_script(t, env.cfg["language"].get("script", "cyrl")) if t is not None else None
    if script is None:
        if loc_map:
            log["skipped"].append({"step": "add MKD language system",
                                   "why": "the font has no Cyrillic script in GSUB; the forms are default through cmap anyway"})
        return
    if any(lr.LangSysTag == tag for lr in script.LangSysRecord):
        log["actions"].append({"tier": 1, "type": "keep-langsys", "language": tag.strip(),
                               "note": "the font already has an MKD language system; left as designed"})
        return
    if not loc_map:
        return
    if script.DefaultLangSys is not None:
        base = list(script.DefaultLangSys.FeatureIndex)
        req = script.DefaultLangSys.ReqFeatureIndex
    else:
        donor = script.LangSysRecord[0].LangSys
        base = [i for i in donor.FeatureIndex if t.FeatureList.FeatureRecord[i].FeatureTag != "locl"]
        req = 0xFFFF
    li = _add_single_subst_lookup(t, loc_map)
    fi = _add_feature(t, "locl", [li])
    ls = ot.LangSys()
    ls.LookupOrder = None
    ls.ReqFeatureIndex = req
    ls.FeatureIndex = sorted(set(base + [fi]))
    ls.FeatureCount = len(ls.FeatureIndex)
    lsr = ot.LangSysRecord()
    lsr.LangSysTag = tag
    lsr.LangSys = ls
    script.LangSysRecord.append(lsr)
    script.LangSysRecord.sort(key=lambda r: r.LangSysTag)
    script.LangSysCount = len(script.LangSysRecord)
    log["actions"].append({"tier": 1, "type": "add-langsys", "script": "cyrl", "language": tag.strip(),
                           "locl": dict(loc_map),
                           "note": "MKD = the script's default features plus a locl lookup for the same forms"})


def _subtables(lookup):
    return [st.ExtSubTable if hasattr(st, "ExtSubTable") else st for st in lookup.SubTable]


def remove_from_mkd(env, log):
    """Italic only: take a letter out of the font's own MKD locl rules where they swap it to the wrong form.

    The MKD language system gets its own copy of the locl lookups concerned, so SRB and any other
    language that shares them keep their rules.
    """
    t = _gsub(env.font)
    if not env.is_italic or t is None:
        return
    forms, _ = analyse_forms(env, read_gsub(env))
    chars = [c for c, e in forms.items() if e.get("mkdRule") == "remove"]
    if not chars:
        return
    script = _cyrl_script(t, env.cfg["language"].get("script", "cyrl"))
    tag = env.cfg["language"]["openTypeTag"]
    rec = next((lr for lr in script.LangSysRecord if lr.LangSysTag == tag), None) if script is not None else None
    if rec is None:
        return
    glyphs = {env.cmap[ord(c)]: c for c in chars if ord(c) in env.cmap}
    new_fi, removed = [], []
    for fi in rec.LangSys.FeatureIndex:
        fr = t.FeatureList.FeatureRecord[fi]
        if fr.FeatureTag != "locl":
            new_fi.append(fi)
            continue
        lookups, touched = [], False
        for li in fr.Feature.LookupListIndex:
            lk = t.LookupList.Lookup[li]
            if not any(isinstance(st, ot.SingleSubst) and g in st.mapping for st in _subtables(lk) for g in glyphs):
                lookups.append(li)
                continue
            clone = copy.deepcopy(lk)
            for st in _subtables(clone):
                if isinstance(st, ot.SingleSubst):
                    for g, c in glyphs.items():
                        was = st.mapping.pop(g, None)
                        if was:
                            removed.append({"char": c, "from": g, "was": was})
            t.LookupList.Lookup.append(clone)
            t.LookupList.LookupCount = len(t.LookupList.Lookup)
            lookups.append(len(t.LookupList.Lookup) - 1)
            touched = True
        new_fi.append(_add_feature(t, "locl", lookups) if touched else fi)
    if not removed:
        return
    rec.LangSys.FeatureIndex = sorted(set(new_fi))
    rec.LangSys.FeatureCount = len(rec.LangSys.FeatureIndex)
    for r in removed:
        log["actions"].append({"tier": 1, "type": "locl-remove", "char": r["char"], "codepoint": _u(ord(r["char"])),
                               "language": tag.strip(), "from": r["from"], "was": r["was"],
                               "note": "the default glyph is the Macedonian form; the font's MKD rule that replaced "
                                       "it is removed (rules for other languages are untouched)"})
    log["tiersApplied"].append(1)


def _ps(s):
    return re.sub(r"[^A-Za-z0-9]", "", s)


def rename_font(env, log, options, experimental):
    font = env.font
    name = font["name"]
    plan = name_plan(font, env.cfg, options, experimental)
    old_family, new_family = plan["oldFamily"], plan["newFamily"]
    old_ps, new_ps = _ps(old_family), _ps(new_family)
    changed = {}
    for rec in name.names:
        try:
            s = rec.toUnicode()
        except Exception:
            continue
        nid, s2 = rec.nameID, None
        if nid in (1, 3, 4, 16, 18, 21):
            if old_family in s:
                s2 = s.replace(old_family, new_family)
            elif nid in (1, 16):
                s2 = new_family
            elif nid == 4:
                s2 = new_family + " " + (name.getBestSubFamilyName() or "")
            elif nid == 3:
                s2 = s + ";" + new_ps
        elif nid in (6, 20, 25):
            if old_ps and old_ps in s:
                s2 = s.replace(old_ps, new_ps)
            else:
                s2 = new_ps + ("-" + s.split("-", 1)[1] if "-" in s else "")
        elif nid == 5:
            rcn = log.get("reconstructed") or []
            s2 = s + "; " + TOOL + (" RECONSTRUCTED(%s)" % ",".join("%04X" % ord(c) for c in rcn) if rcn else "") \
                + (" EXPERIMENTAL" if experimental else "")
        if s2 is not None and s2 != s:
            rec.string = s2
            changed.setdefault(str(nid), s2)
    if "CFF " in font:
        cff = font["CFF "].cff
        top = cff.topDictIndex[0]
        cff.fontNames[0] = name.getDebugName(6) or new_ps
        for attr, val in (("FullName", name.getDebugName(4)), ("FamilyName", new_family)):
            if hasattr(top, attr) and val:
                setattr(top, attr, val)
    lic = licence_info(font)
    conflict = plan["reservedNameConflict"]
    log["actions"].append({"type": "rename", "from": old_family, "to": new_family, "nameRecords": changed,
                           "source": plan["familyNameSource"],
                           "kept": "copyright (0), trademark (7), manufacturer (8), designer (9), licence (13, 14) untouched"})
    log["licence"] = dict(lic, newFamily=new_family, familyNameSource=plan["familyNameSource"],
                          rejectedFamilyNames=plan["rejectedFamilyNames"], reservedNameConflict=conflict)
    for r in plan["rejectedFamilyNames"]:
        log["warnings"].append(
            "The family name '%s' was not used: it contains the Reserved Font Name %s, which the OFL does not allow "
            "a modified font to carry. The output is named '%s'%s."
            % (r["name"], ", ".join("'%s'" % x for x in r["reservedFontNames"]), new_family,
               " (a generated placeholder: pass options.familyName with a name of your own)"
               if plan["familyNameSource"] == "generated-fallback" else ""))
    if conflict:
        log["warnings"].append(
            "The new family name '%s' still contains the Reserved Font Name %s. Under the OFL this output must not "
            "be published under that name: pass options.familyName with a completely different name."
            % (new_family, ", ".join("'%s'" % r for r in conflict)))
    elif not lic["isOFL"]:
        log["warnings"].append(
            "This font does not declare the SIL Open Font License. A modified copy may only be used within the "
            "terms of its own licence; do not redistribute it.")
    return new_family


# --------------------------------------------------------------------------
# RECONSTRUCTION (tier 4)
#
# For italics whose designer drew no Macedonian forms. The rules were set by
# measuring 14 typefaces that do have them (test/calibrate.py):
#   - the body of barred ge / pe / te is the font's own dotless i / i / sha;
#   - the bar has the weight and height of the font's lowercase macron;
#   - on ge the bar is the macron as placed on i-macron; on pe and te it
#     starts and ends about three quarters of a stem inside the outer stems;
#   - the ends are cut at the slant of the font's own macron.
# The bar is DRAWN (a four-point outline), not a stretched accent, and in a
# variable font it is measured at every master so it follows the axes.
# --------------------------------------------------------------------------

def _box(contours):
    xs = [p[0] for c in contours for p in c]
    ys = [p[1] for c in contours for p in c]
    return (min(xs), min(ys), max(xs), max(ys))


def _top_contours(env, glyph, y):
    """Contours of the glyph that lie wholly above height y, lowest first."""
    cs = [c for c in env.contours(glyph) if min(p[1] for p in c) >= y]
    return sorted(cs, key=lambda c: min(p[1] for p in c))


def _stems(env, glyph, expected):
    """Upright strokes of the letter near its top. Thin entry strokes are ignored."""
    for frac in (0.8, 0.65, 0.5):
        y = frac * env.xh
        sp = env.spans(glyph, y)
        if not sp:
            continue
        widest = max(b - a for a, b in sp)
        st = [(a, b) for a, b in sp if (b - a) >= 0.5 * widest]
        if len(st) >= expected:
            return y, st
    return None, []


def _bar_reference(env, candidates):
    """Weight, height and end slant of a bar, read from the first candidate glyph that carries one above x-height."""
    upm, xh = env.upm, env.xh
    for glyph, why in candidates:
        if not glyph:
            continue
        tops = _top_contours(env, glyph, 0.95 * xh)
        if not tops:
            continue
        c = tops[0]
        x0, y0, x1, y1 = _box([c])
        # thickness through the middle of the bar, so a sheared or rounded bar is not overstated
        cx = (x0 + x1) / 2.0
        ys = []
        for (ax, ay), (bx, by) in zip(c, c[1:] + c[:1]):
            if (ax <= cx < bx) or (bx <= cx < ax):
                ys.append(ay + (cx - ax) * (by - ay) / (bx - ax))
        th = (max(ys) - min(ys)) if len(ys) >= 2 else (y1 - y0)
        if not (0.012 * upm <= th <= 0.2 * upm) or (x1 - x0) < 1.5 * th:
            continue
        gap = y0 - xh
        if not (0.05 * xh <= gap <= 0.5 * xh):
            continue
        pts = [p for i, p in enumerate(c) if i == 0 or p != c[i - 1]]
        if len(pts) > 1 and pts[0] == pts[-1]:
            pts = pts[:-1]
        plain = len(pts) == 4
        shear = env.slant
        left, right = x0 + th * env.slant / 2.0, x1 - th * env.slant / 2.0
        if plain:
            lows = sorted(p for p in pts if p[1] < y0 + 0.3 * th)
            highs = sorted(p for p in pts if p[1] > y1 - 0.3 * th)
            if len(lows) == 2 and len(highs) == 2:
                s = (highs[0][0] - lows[0][0]) / th
                if -0.15 <= s <= 0.7:
                    shear = s
                left = (lows[0][0] + highs[0][0]) / 2.0
                right = (lows[1][0] + highs[1][0]) / 2.0
        return {"glyph": glyph, "source": why, "th": th, "y0": y0, "shear": shear, "L": left, "R": right, "plain": plain}
    return None


def _acute_offset(env, mark=None):
    """Where the font puts its acute over a lowercase i: offset of the accent glyph, and its gap above x-height."""
    ia, di = env.cmap.get(0xED), env.cmap.get(0x131)
    if not mark:
        if ia and env.is_glyf and env.font["glyf"][ia].isComposite():
            comps = [c.glyphName for c in env.font["glyf"][ia].components]
            marks = [g for g in comps if g != di and env.bounds(g) and env.bounds(g)[1] > 0.5 * env.xh]
            mark = marks[0] if marks else None
        if not mark:
            mark = find_mark_glyph(env, "acute", False)[0]
    mb = env.bounds(mark) if mark else None
    if not mb:
        return None
    tops = _top_contours(env, ia, 0.95 * env.xh) if ia else []
    if tops:
        tb = _box(tops)
        dx, dy = tb[0] - mb[0], tb[1] - mb[1]
        if di:
            _, s_ia = _stems(env, ia, 1)
            _, s_di = _stems(env, di, 1)
            if s_ia and s_di:
                dx -= s_ia[0][0] - s_di[0][0]
        gap = tb[1] - env.xh
    else:
        # no i-acute to copy: centre the accent over the stem of the dotless i
        gap = max(mb[1] - env.xh, 0.12 * env.xh)
        dy = env.xh + gap - mb[1]
        dx = 0
        if di:
            ys, st = _stems(env, di, 1)
            if st:
                dx = (st[0][0] + st[0][1]) / 2.0 + (env.xh + gap - ys) * env.slant - (mb[0] + mb[2]) / 2.0
    return {"mark": mark, "dx": dx, "dy": dy, "gap": gap}


def _contrast(env):
    """Thin horizontal stroke divided by stem width, measured on en. About 0.8+ in sans faces, about 0.5 in serif faces."""
    g = env.cmap.get(0x43D)
    if not g:
        return None
    ys, st = _stems(env, g, 2)
    b = env.bounds(g)
    if not st or not b:
        return None
    cx = (st[0][1] + st[-1][0]) / 2.0
    hits = []
    for c in env.contours(g):
        for (ax, ay), (bx, by) in zip(c, c[1:] + c[:1]):
            if (ax <= cx < bx) or (bx <= cx < ax):
                hits.append(ay + (cx - ax) * (by - ay) / (bx - ax))
    hits.sort()
    if len(hits) < 2:
        return None
    bar = min(b2 - a2 for a2, b2 in zip(hits[0::2], hits[1::2]) if b2 - a2 > 0.004 * env.upm) if len(hits) >= 2 else None
    stem = sorted(b2 - a2 for a2, b2 in st)[len(st) // 2]
    return bar / stem if bar and stem else None


def measure_reconstruction(env, need, designed, mark=None):
    """All geometry for the letters in `need`, measured on this env (the default instance or one master).

    designed: {letter: glyph} for barred letters the font's own designer drew (after tier 1).
    """
    rc = env.cfg["reconstruct"]
    upm, xh = env.upm, env.xh
    cands = [(designed.get(c), "the font's own barred " + c) for c in "пгт" if designed.get(c)]
    macrons = [(0x12B, "the macron of the font's ī"), (0x16B, "the macron of the font's ū"),
               (0x101, "the macron of the font's ā"), (0x304, "the font's combining macron"), (0xAF, "the font's macron")]
    cands += [(env.cmap.get(cp), why) for cp, why in macrons]
    ref = _bar_reference(env, cands)
    out = {"letters": {}, "problems": {}}
    if not ref:
        for ch in need:
            if ch in rc["letters"]:
                out["problems"][ch] = "the font has no barred letter and no lowercase macron to match the bar to"
        ref = None
    else:
        out["ref"] = ref
    ymid = (ref["y0"] + ref["th"] / 2.0) if ref else 0
    for ch in need:
        spec = rc["letters"].get(ch)
        if not spec or not ref:
            continue
        base = env.cmap.get(ord(spec["base"]))
        if not base or not env.bounds(base):
            out["problems"][ch] = "the font has no %s to build on" % spec["base"]
            continue
        ys, st = _stems(env, base, spec["stems"])
        if not st:
            out["problems"][ch] = "could not find the %d stem(s) of %s" % (spec["stems"], spec["base"])
            continue
        proj = (ymid - ys) * env.slant
        widths = sorted(b - a for a, b in st)
        stem = widths[len(widths) // 2]
        how = None
        if spec["bar"] == "macron":
            im = env.cmap.get(0x12B)
            imref = _bar_reference(env, [(im, "i-macron")]) if im else None
            if imref:
                _, s_im = _stems(env, im, 1)
                shift = (s_im[0][0] - st[0][0]) if s_im else 0
                left, right = imref["L"] - shift, imref["R"] - shift
                how = "bar placed as the font places its macron on ī"
            else:
                mg = next((env.cmap.get(cp) for cp in (0x304, 0xAF) if env.cmap.get(cp) and env.bounds(env.cmap.get(cp))), None)
                mbx = env.bounds(mg) if mg else None
                width = (mbx[2] - mbx[0] - ref["th"] * abs(ref["shear"])) if mbx else rc["geWidthInStems"] * stem
                width = min(max(width, 2.2 * stem), 4.5 * stem)
                cx = (st[0][0] + st[0][1]) / 2.0 + proj
                left, right = cx - width / 2.0, cx + width / 2.0
                how = "bar as wide as the font's macron, centred on the stem"
        else:
            # in heavy weights three quarters of a stem would eat the bar, so the inset is capped as a share of the letter
            outer = st[-1][1] - st[0][0]
            inset = min(rc["insetInStems"] * stem, spec["maxInsetShare"] * outer)
            left, right = st[0][0] + proj + inset, st[-1][1] + proj - inset
            how = ("bar inset from the outer stems by %.2f of a stem (at most %.0f%% of the letter's width each side)"
                   % (rc["insetInStems"], 100 * spec["maxInsetShare"]))
        if right - left < 1.0 * stem:
            out["problems"][ch] = "the bar would be too short to read"
            continue
        out["letters"][ch] = {"base": base, "L": left, "R": right, "y0": ref["y0"], "th": ref["th"],
                              "shear": ref["shear"], "stem": stem, "adv": env.glyphSet[base].width, "how": how}
    # barred gje: the barred ge (reconstructed or designed) plus the font's own acute, raised above the bar
    if "ѓ" in need:
        ge = out["letters"].get("г")
        gd = designed.get("г")
        ac = _acute_offset(env, mark)
        bar_top = None
        bar_th = 0
        base = None
        shift = 0
        if ge:
            bar_top, base, bar_th = ge["y0"] + ge["th"], ge["base"], ge["th"]
        elif gd:
            tops = _top_contours(env, gd, 0.95 * xh)
            if tops:
                bb = _box([tops[0]])
                bar_top, base, bar_th = bb[3], gd, bb[3] - bb[1]
                di = env.cmap.get(0x131)
                _, s_g = _stems(env, gd, 1)
                _, s_i = _stems(env, di, 1) if di else (None, [])
                shift = (s_g[0][0] - s_i[0][0]) if (s_g and s_i) else 0
        if bar_top is None or not ac:
            out["problems"]["ѓ"] = "needs a barred г and an acute accent in the font"
        else:
            rise = (bar_top - xh) - rc["acuteGapReduction"] * ac["gap"]
            # clear of the bar at every weight: never closer than a share of the bar's own thickness
            min_gap = gje_gap_floor(env, bar_th)
            own = gje_clearance(env, designed["ѓ.own"]) if designed.get("ѓ.own") else None
            if own and own["gap"] > min_gap:
                min_gap = own["gap"]
            if (xh + ac["gap"] + rise) - bar_top < min_gap:
                rise = bar_top + min_gap - xh - ac["gap"]
            out["letters"]["ѓ"] = {"base": base, "mark": ac["mark"], "dx": ac["dx"] + shift + rise * env.slant,
                                   "dy": ac["dy"] + rise, "adv": env.glyphSet[base].width,
                                   "barred": "reconstructed" if ge else "designed",
                                   "how": "the barred г plus the font's own acute, raised above the bar"}
    return out


def _strokes_through_bowl(env, glyph):
    """Horizontal strokes a vertical line through the bowl crosses: 3 in a single-storey g (bowl top, bowl
    bottom, tail), 4 or more in a double-storey g."""
    b = env.bounds(glyph)
    best = 0
    for f in (0.35, 0.45, 0.55):
        x = b[0] + f * (b[2] - b[0])
        hits = 0
        for c in env.contours(glyph):
            for (ax, ay), (bx, by) in zip(c, c[1:] + c[:1]):
                if (ax <= x < bx) or (bx <= x < ax):
                    hits += 1
        best = max(best, hits // 2)
    return best


def _de_source(env):
    """The font's own single-storey g that a g-like de can be made from: Latin g, else the script g (U+0261)."""
    o = env.bounds(env.cmap.get(0x43E)) if env.cmap.get(0x43E) else None
    tried = []
    for cp, label in ((0x67, "Latin g"), (0x261, "script g (U+0261)")):
        g = env.cmap.get(cp)
        b = env.bounds(g) if g else None
        if not b:
            continue
        if _strokes_through_bowl(env, g) != 3:
            tried.append("its %s is double-storey" % label)
        elif o and not (0.95 <= b[3] / float(o[3]) <= 1.05):
            tried.append("its %s does not sit at the x-height of the Cyrillic letters" % label)
        elif "g-like" not in shape_label(env, "д", g):
            tried.append("its %s has no clear tail below the line" % label)
        else:
            return {"glyph": g, "label": label}, None
    return None, ("the font has no single-storey g to build it from (%s)" % "; ".join(tried)) if tried         else "the font has no Latin g to build it from"


def _clip_items(poly, y, keep_above):
    """Which points of a closed polyline survive a horizontal cut, as a recipe that can be replayed on the same
    outline at another master: ("p", i) is point i, ("x", i) is where the segment from i to i+1 meets the cut."""
    items = []
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        ina = (a[1] >= y) if keep_above else (a[1] <= y)
        inb = (b[1] >= y) if keep_above else (b[1] <= y)
        if ina:
            items.append(("p", i))
        if ina != inb:
            items.append(("x", i))
    return items


def _clip_apply(poly, y, items):
    out = []
    n = len(poly)
    for kind, i in items:
        a = poly[i]
        if kind == "p":
            out.append(a)
        else:
            b = poly[(i + 1) % n]
            d = b[1] - a[1]
            t = 0.5 if abs(d) < 1e-6 else min(1.0, max(0.0, (y - a[1]) / d))
            out.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
    return out


def _de_composed(env, recipe=None):
    """A g-like de for a font whose only g is double-storey: the bowl and stem of the font's own q, cut just
    below the baseline, with the tail of its own j (without the dot) continuing the stem. This is how an italic
    single-storey g is constructed. Returns (plan, None) or (None, why). With a recipe (from the default
    master) the same cut is replayed at another master, so the outlines stay compatible."""
    q = env.cmap.get(0x71)
    j = env.cmap.get(0x237) or env.cmap.get(0x6A)
    if not q or not j or not env.bounds(q) or not env.bounds(j):
        return None, "it has no q and j to compose one from"
    xh = env.xh
    qc, jc = env.contours(q), env.contours(j)
    y_q, y_j = -0.02 * xh, 0.05 * xh       # q is kept above y_q, j below y_j; between them both are plain stems
    ya = (y_q + y_j) / 2.0
    sq, sj = env.spans(q, ya), env.spans(j, ya)
    if not sq or not sj:
        return None, "its q and j could not be measured"
    dx = sq[-1][1] - sj[-1][1]             # the right edges of the two stems meet
    wq, wj = sq[-1][1] - sq[-1][0], sj[-1][1] - sj[-1][0]
    if recipe is None:
        o = env.bounds(env.cmap.get(0x43E)) if env.cmap.get(0x43E) else None
        r = env.bounds(env.cmap.get(0x440)) if env.cmap.get(0x440) else None
        qb, jb = env.bounds(q), env.bounds(j)
        if not (0.85 <= wq / float(wj) <= 1.18):
            return None, "the stems of its q and j do not match"
        if o and not (0.93 <= qb[3] / float(o[3]) <= 1.07):
            return None, "its q does not sit at the x-height of the Cyrillic letters"
        if jb[1] > (0.6 * r[1] if r else -0.25 * xh) or jb[0] > sj[-1][0] - 0.5 * wj:
            return None, "its j has no tail that turns left below the line"
        recipe = []
        for k, c in enumerate(qc):
            it = _clip_items(c, y_q, True)
            if len(it) > 2:
                recipe.append(("q", k, it))
        for k, c in enumerate(jc):
            if min(p[1] for p in c) >= 0.9 * xh:
                continue                   # the dot
            it = _clip_items(c, y_j, False)
            if len(it) > 2:
                recipe.append(("j", k, it))
    polys = []
    for src, k, items in recipe:
        cs = qc if src == "q" else jc
        if k >= len(cs) or max(i for _, i in items) >= len(cs[k]):
            return None, "its q and j differ between masters"
        pts = _clip_apply(cs[k], y_q if src == "q" else y_j, items)
        if src == "j":
            pts = [(x + dx, y) for x, y in pts]
        polys.append([(int(round(x)), int(round(y))) for x, y in pts])
    return {"base": q, "tail": j, "polys": polys, "recipe": recipe, "adv": env.glyphSet[q].width}, None


def plan_reconstruction(env, forms):
    """Which letters the reconstruction tier would build in this font, and from what. No changes are made."""
    rc = env.cfg.get("reconstruct")
    res = {"letters": {}, "problems": {}, "notes": []}
    if not rc or not env.is_italic or not env.cursive:
        return res
    if not env.is_glyf:
        res["problems"]["*"] = "reconstruction is implemented for TrueType (glyf) outlines only"
        return res
    designed, need = {}, []
    for ch in rc["letters"]:
        e = forms.get(ch) or {}
        if not e.get("default"):
            continue
        if e.get("target"):
            designed[ch] = e["target"]["glyph"]
        elif e.get("defaultIsLocalized") or "barred" in e["default"]["shape"]:
            designed[ch] = e["default"]["glyph"]
        else:
            need.append(ch)
    gje = forms.get("ѓ") or {}
    if env.cfg["forms"]["italic"].get("ѓ") == "barred" and gje.get("default") and ("г" in need or "г" in designed):
        g = (gje.get("target") or gje["default"])["glyph"]
        if not gje_shape(env, g).startswith("barred"):
            need.append("ѓ")
            own = [f["glyph"] for f in (gje["default"], (gje.get("localized") or {}).get("MKD"))
                   if f and len(_top_contours(env, f["glyph"], 0.95 * env.xh)) >= 2]
            if own:
                designed["ѓ.own"] = own[-1]    # the font's own barred ѓ: the rebuilt accent is never closer than it was
    res["_designed"], res["_need"] = designed, need
    m = measure_reconstruction(env, need, designed) if need else {"letters": {}, "problems": {}}
    res["problems"].update(m["problems"])
    ref = m.get("ref")
    for ch, p in m["letters"].items():
        entry = {"base": p["base"], "method": p["how"]}
        if ch != "ѓ":
            entry.update({"barThickness": round(p["th"] / env.upm, 4), "barGapAboveXHeight": round((p["y0"] - env.xh) / env.upm, 4),
                          "barWidth": round((p["R"] - p["L"]) / env.upm, 4), "matchedTo": ref["source"] if ref else None})
        else:
            entry.update({"accent": p["mark"], "barredGe": p["barred"]})
        res["letters"][ch] = entry
    if ref and ref["th"] < 0.03 * env.upm and any(c in m["letters"] for c in "гпт"):
        res["notes"].append("the bar is a hairline (%.3f em), like the font's own macron: right for a high-contrast display "
                            "face, but it thins out in small text" % (ref["th"] / env.upm))
    if ref and not ref["plain"] and any(c in m["letters"] for c in "гпт"):
        res["notes"].append("the font's macron is not a plain bar (it is curved or tapered); the drawn bar matches its "
                            "weight and height but is a plain bar")
    # Serbian-type be from the font's own Greek delta: only in low-contrast (sans) faces, where designers do the same
    be = forms.get("б") or {}
    delta = env.cmap.get(0x3B4)
    if rc.get("beFromDelta") and be.get("default") and not be.get("target") and not be.get("defaultIsLocalized") \
            and env.cfg["forms"]["italic"].get("б") in ("preferred", "localized"):
        why = None
        bb = env.bounds(be["default"]["glyph"])
        db = env.bounds(delta) if delta else None
        k = _contrast(env)
        if not db:
            why = "the font has no Greek delta to build it from"
        elif k is None or k < rc["beMinContrastRatio"]:
            why = "serif or high-contrast face: designers draw a separate letter there, so the standard б is kept"
        elif not (0.85 <= db[3] / bb[3] <= 1.15):
            why = "the font's delta does not match the height of б"
        if why:
            res["beNote"] = why
        else:
            res["letters"]["б"] = {"base": delta, "method": "Serbian-type б from the font's own Greek delta "
                                                            "(what sans designers do: measured in 5 typefaces)"}
    # g-like de from the font's own single-storey g: what 9 of 14 designers do (the outline is their Latin g)
    de = forms.get("д") or {}
    if rc.get("deFromLatinG") and de.get("default") and de.get("status") == "not-fixable" and de.get("wanted") == "g-like":
        src, why = _de_source(env)
        if src:
            res["letters"]["д"] = {"base": src["glyph"], "method": "g-like д from the font's own %s (what most "
                                                                   "designers do: the outline is their Latin g)" % src["label"]}
        else:
            comp, why2 = _de_composed(env) if rc.get("deFromQAndJ") else (None, None)
            if comp:
                res["letters"]["д"] = {"base": comp["base"], "tail": comp["tail"], "composed": True,
                                       "method": "g-like д composed from the font's own q (bowl and stem) and "
                                                 "the tail of its own j; the font's only g is double-storey"}
            else:
                res["deNote"] = why + ("; and " + why2 if why2 else "")
    return res


def _master_locations(font, glyphs):
    """Normalized locations of the masters these glyphs vary between; the default comes first."""
    locs = [{}]
    if "gvar" not in font:
        return locs
    glyf, gvar = font["glyf"], font["gvar"]
    seen, todo = set(), [g for g in glyphs if g]
    while todo:
        g = todo.pop()
        if g in seen or g not in glyf.glyphs:
            continue
        seen.add(g)
        if glyf[g].isComposite():
            todo.extend(c.glyphName for c in glyf[g].components)
        for tv in gvar.variations.get(g, []):
            loc = {a: v[1] for a, v in tv.axes.items() if v[1] != 0}
            if loc and loc not in locs:
                locs.append(loc)
    return locs


def _tuples_from_masters(font, locs, values):
    """values[i] = flat list of numbers measured at locs[i]. Returns gvar tuples as (axes, flat deltas)."""
    from fontTools.varLib.models import VariationModel
    model = VariationModel(locs, axisOrder=[a.axisTag for a in font["fvar"].axes])
    n = len(values[0])
    cols = [model.getDeltas([v[i] for v in values]) for i in range(n)]
    out = []
    for k, sup in enumerate(model.supports):
        if not sup:
            continue
        d = [int(round(cols[i][k])) for i in range(n)]
        if any(d):
            out.append((dict(sup), d))
    return out


def _set_gvar(font, name, locs, values):
    """values[i] = list of (x, y) points (outline points or component offsets, then 4 phantom points) at locs[i]."""
    from fontTools.ttLib.tables.TupleVariation import TupleVariation
    flat = [[c for pt in v for c in pt] for v in values]
    font["gvar"].variations[name] = [TupleVariation(axes, list(zip(d[0::2], d[1::2])))
                                     for axes, d in _tuples_from_masters(font, locs, flat)]


def _bar_points(p):
    d = p["shear"] * p["th"] / 2.0
    y0, y1 = p["y0"], p["y0"] + p["th"]
    return [(p["L"] - d, y0), (p["L"] + d, y1), (p["R"] + d, y1), (p["R"] - d, y0)]


def _finish_glyph(env, log, name, adv, like=None, hvar_like=None):
    font = env.font
    glyf = font["glyf"]
    font.setGlyphOrder(list(glyf.glyphOrder))
    g = glyf[name]
    g.recalcBounds(glyf)
    font["hmtx"].metrics[name] = (int(round(adv)), getattr(g, "xMin", 0) or 0)
    if "vmtx" in font:
        font["vmtx"].metrics[name] = font["vmtx"].metrics[like] if like else (env.upm, 0)
    for tag in ("hdmx", "LTSH"):
        if tag in font:
            del font[tag]
            log["actions"].append({"type": "drop-table", "table": tag,
                                   "why": "per-glyph device metric cache; cannot be extended for new glyphs"})
    if like and "GDEF" in font and getattr(font["GDEF"].table, "GlyphClassDef", None):
        font["GDEF"].table.GlyphClassDef.classDefs[name] = 1
    if hvar_like and "HVAR" in font:
        _add_hvar(font, name, hvar_like)


def reconstruct(env, log, options, loc_map, only=None):
    """Tier 4: draw the missing Macedonian italic forms so that they match the font.

    only=("ѓ",) is the part every fix runs: a barred ѓ composed from a barred г the font already has.
    """
    if not env.is_italic or not env.cursive:
        return
    font = env.font
    gs = read_gsub(env)
    forms, _ = analyse_forms(env, gs, options.get("sourceFeature"))
    plan = plan_reconstruction(env, forms)
    if only:
        # the default fix: only a ѓ that sits on a barred г the font already has
        todo = [c for c in plan["letters"] if c in only and plan["letters"][c].get("barredGe") == "designed"]
    else:
        for ch, why in plan["problems"].items():
            log["skipped"].append({"tier": 4, "char": ch, "why": why})
        if plan.get("beNote"):
            log["skipped"].append({"tier": 4, "char": "б", "why": plan["beNote"]})
        if plan.get("deNote"):
            log["skipped"].append({"tier": 4, "char": "д", "why": plan["deNote"]})
        todo = list(plan["letters"])
    if not todo:
        return
    if not env.__dict__.get("_all_loaded"):
        _load_all(font)
        env._all_loaded = True
    rc = env.cfg["reconstruct"]
    designed = plan["_designed"]
    need = [c for c in plan["_need"] if c in todo]
    bars = {}
    is_var = "gvar" in font and "fvar" in font
    watch = [env.cmap.get(ord(rc["letters"][c]["base"])) for c in need if c in rc["letters"]]
    watch += [env.cmap.get(cp) for cp in (0x12B, 0x16B, 0xED, 0x131, 0x78, 0x3B4)] + list(designed.values())
    if plan["letters"].get("д", {}).get("composed") and "д" in todo:
        watch += [plan["letters"]["д"]["base"], plan["letters"]["д"]["tail"]]
    locs = _master_locations(font, watch) if is_var else [{}]
    base_m = measure_reconstruction(env, need, designed)
    mark = base_m["letters"].get("ѓ", {}).get("mark")
    masters = [base_m] + [measure_reconstruction(env.at(loc), need, designed, mark) for loc in locs[1:]]
    glyf = font["glyf"]
    done = []
    for ch in need:
        per = [m["letters"].get(ch) for m in masters]
        if not all(per):
            log["skipped"].append({"tier": 4, "char": ch, "why": "could not be measured at every master of the variable font"})
            continue
        p0 = per[0]
        cp = ord(ch)
        old = env.cmap[cp]
        name = _unique_name(env, "uni%04X.mk" % cp)
        comps = [(p0["base"], 0, 0, True)]
        offsets = [[(0, 0)] for _ in per]
        if ch == "ѓ" and p0["barred"] == "reconstructed":
            if "г" not in bars:
                log["skipped"].append({"tier": 4, "char": ch, "why": "the barred г it is built on could not be made"})
                continue
            comps.append((bars["г"], 0, 0, False))
            for o in offsets:
                o.append((0, 0))
        elif ch != "ѓ":
            # the drawn bar: its own four-point glyph, used as a component so the base keeps its hinting and variation
            src = per
            bar = _unique_name(env, "mkbar.uni%04X" % cp)
            pts = [[(int(round(x)), int(round(y))) for x, y in _bar_points(p)] for p in src]
            from fontTools.pens.ttGlyphPen import TTGlyphPen
            pen = TTGlyphPen(None)
            pen.moveTo(pts[0][0])
            for q in pts[0][1:]:
                pen.lineTo(q)
            pen.closePath()
            glyf[bar] = pen.glyph()
            _finish_glyph(env, log, bar, 0, hvar_like=p0["base"])
            if is_var:
                _set_gvar(font, bar, locs, [v + [(0, 0)] * 4 for v in pts])
            bars[ch] = bar
            comps.append((bar, 0, 0, False))
            for o in offsets:
                o.append((0, 0))
        if ch == "ѓ":
            comps.append((p0["mark"], int(round(p0["dx"])), int(round(p0["dy"])), False))
            for o, p in zip(offsets, per):
                o.append((int(round(p["dx"])), int(round(p["dy"]))))
        g = G.Glyph()
        g.numberOfContours = -1
        g.components = []
        for gname, dx, dy, metrics in comps:
            c = G.GlyphComponent()
            c.glyphName, c.x, c.y = gname, dx, dy
            c.flags = G.ROUND_XY_TO_GRID | (G.USE_MY_METRICS if metrics else 0)
            g.components.append(c)
        glyf[name] = g
        _finish_glyph(env, log, name, p0["adv"], like=p0["base"], hvar_like=p0["base"])
        if is_var:
            _set_gvar(font, name, locs, [o + [(0, 0), (int(round(p["adv"])), 0), (0, 0), (0, 0)] for o, p in zip(offsets, per)])
        _inherit_kerning(font, name, p0["base"])
        set_cmap(env, cp, name)
        loc_map[old] = name
        entry = {"tier": 4, "type": "reconstruct", "char": ch, "codepoint": _u(cp), "from": old, "glyph": name,
                 "components": [c[0] for c in comps], "method": p0["how"],
                 "metrics": "advance and kerning of " + p0["base"]}
        if ch != "ѓ":
            ref = base_m["ref"]
            entry["bar"] = {"thickness": round(p0["th"] / env.upm, 4), "gapAboveXHeight": round((p0["y0"] - env.xh) / env.upm, 4),
                            "width": round((p0["R"] - p0["L"]) / env.upm, 4), "endSlant": round(p0["shear"], 3),
                            "matchedTo": ref["source"]}
        if is_var:
            entry["variation"] = "measured at %d master(s); the bar follows the font's axes" % len(locs)
        log["actions"].append(entry)
        done.append(ch)
    for alias in ("б", "д"):
        if alias not in todo:
            continue
        b = plan["letters"][alias]
        cp = ord(alias)
        old = env.cmap[cp]
        if b.get("composed"):
            # д from the q and the j: a simple glyph made of the two cut outlines, which overlap in the stem
            c0, why = _de_composed(env)
            per = [c0] + [_de_composed(env.at(loc), c0["recipe"])[0] for loc in locs[1:]] if c0 else [None]
            if not all(per) or any([len(p) for p in m["polys"]] != [len(p) for p in c0["polys"]] for m in per):
                log["skipped"].append({"tier": 4, "char": alias, "why": why or "could not be built at every master of the variable font"})
                continue
            name = _unique_name(env, "uni%04X.mk" % cp)
            flat = [pt for p in c0["polys"] for pt in p]
            g = G.Glyph()
            g.numberOfContours = len(c0["polys"])
            g.coordinates = G.GlyphCoordinates(flat)
            g.flags = bytearray([1] * len(flat))
            g.flags[0] |= 0x40             # OVERLAP_SIMPLE: the two parts overlap on purpose
            ends, n = [], 0
            for p in c0["polys"]:
                n += len(p)
                ends.append(n - 1)
            g.endPtsOfContours = ends
            from fontTools.ttLib.tables import ttProgram
            g.program = ttProgram.Program()
            g.program.fromBytecode(b"")
            glyf[name] = g
            _finish_glyph(env, log, name, c0["adv"], like=old, hvar_like=b["base"])
            if is_var:
                _set_gvar(font, name, locs, [[pt for p in m["polys"] for pt in p]
                                             + [(0, 0), (int(round(m["adv"])), 0), (0, 0), (0, 0)] for m in per])
            _inherit_kerning(font, name, b["base"])
            set_cmap(env, cp, name)
            loc_map[old] = name
            log["actions"].append({"tier": 4, "type": "reconstruct", "char": alias, "codepoint": _u(cp), "from": old,
                                   "glyph": name, "parts": [b["base"], b["tail"]], "method": b["method"],
                                   "points": len(flat),
                                   "metrics": "advance and kerning of the q it is made from",
                                   "note": "outline of straight segments (the curves of q and j flattened), without hinting"})
            done.append(alias)
            continue
        name = _unique_name(env, "uni%04X.mk" % cp)
        g = G.Glyph()
        g.numberOfContours = -1
        c = G.GlyphComponent()
        c.glyphName, c.x, c.y = b["base"], 0, 0
        c.flags = G.ROUND_XY_TO_GRID | G.USE_MY_METRICS
        g.components = [c]
        glyf[name] = g
        advs = [env.glyphSet[b["base"]].width] + [env.at(loc).glyphSet[b["base"]].width for loc in locs[1:]]
        _finish_glyph(env, log, name, advs[0], like=old, hvar_like=b["base"])
        if is_var:
            _set_gvar(font, name, locs, [[(0, 0), (0, 0), (int(round(a)), 0), (0, 0), (0, 0)] for a in advs])
        # б keeps the old б's kerning (its left side is unchanged); д is the g outline, so it takes g's kerning
        _inherit_kerning(font, name, old if alias == "б" else b["base"])
        set_cmap(env, cp, name)
        loc_map[old] = name
        log["actions"].append({"tier": 4, "type": "reconstruct", "char": alias, "codepoint": _u(cp), "from": old,
                               "glyph": name, "components": [b["base"]], "method": b["method"],
                               "metrics": "advance of the delta, kerning of the old б" if alias == "б"
                               else "advance and kerning of the g it is made from"})
        done.append(alias)
    env.glyphSet = font.getGlyphSet()
    env._contours = {}
    if "ѓ" in done and "OS/2" in font:
        # the accent now stands above the bar: say so if it rises past the font's own line height
        gname = env.cmap[0x453]
        top = max((env.at(loc) if loc else env).bounds(gname)[3] for loc in locs)
        win = font["OS/2"].usWinAscent
        if top > win:
            log["warnings"].append("ѓ: the accent reaches %d units, above the font's Windows ascent (%d). Some Windows "
                                   "applications may clip its tip; the font's vertical metrics were left unchanged." % (round(top), win))
    if done:
        log["tiersApplied"].append(4)
        log["reconstructed"] = log.get("reconstructed", []) + done
        for note in plan["notes"]:
            log["warnings"].append("Reconstruction: " + note)
        if done == ["ѓ"] and only:
            log["warnings"].append("ѓ was composed by this tool from the font's own barred г and its own acute; the "
                                   "font's designer did not draw it that way. Check the accent at text and display sizes.")
        else:
            log["warnings"].append("Reconstructed letters (%s) were drawn by this tool to match the font, not by its designer. "
                                   "Look at them at text and display sizes before publishing." % " ".join(done))


# --------------------------------------------------------------------------
# FIX tiers
# --------------------------------------------------------------------------

def tier2(env, log):
    plan = plan_coverage(env)["plan"]
    done = 0
    for ch, p in plan.items():
        cp = ord(ch)
        m = p["method"]
        if m in ("alias", "map-existing-glyph", "alias-latin-accented"):
            set_cmap(env, cp, p["glyph"])
            log["actions"].append({"tier": 2, "type": "cmap-add", "char": ch, "codepoint": _u(cp),
                                   "glyph": p["glyph"], "method": m})
            done += 1
        elif m == "composite":
            name = _unique_name(env, "uni%04X" % cp)
            add_composite(env, log, name, p["base"], p["mark"], p["dx"], p["dy"], p["xScale"])
            set_cmap(env, cp, name)
            log["actions"].append({"tier": 2, "type": "add-glyph", "char": ch, "codepoint": _u(cp), "glyph": name,
                                   "components": [p["base"], p["mark"]], "markOffset": [p["dx"], p["dy"]],
                                   "placement": p["placement"],
                                   "metrics": "advance and kerning inherited from " + p["base"]})
            done += 1
        else:
            log["skipped"].append({"tier": 2, "char": ch, "codepoint": _u(cp), "why": p.get("reason", "no method")})
    if done:
        log["tiersApplied"].append(2)


def traditional_defaults(env, log, loc_map):
    """Upright or italic: where the default letters are Bulgarian forms, make the font's traditional forms the default."""
    trad = plan_traditional(env, read_gsub(env))
    if not trad:
        return
    by_style = env.cfg["forms"]["italic"] if env.is_italic else {}
    for ch in sorted(trad["letters"]):
        cp = ord(ch)
        old, new = env.cmap[cp], trad["letters"][ch]
        if by_style.get(ch) == "by-style" and not de_is_wanted(env, shape_label(env, ch, new)):
            continue  # italic д: the traditional (round) form is not the Macedonian one
        set_cmap(env, cp, new)
        loc_map[old] = new
        log["actions"].append({"tier": 1, "type": "cmap-remap", "char": ch, "codepoint": _u(cp), "from": old, "to": new,
                               "source": trad["source"] + " (traditional form; the default was the Bulgarian form)"})
    log["tiersApplied"].append(1)
    env.glyphSet = env.font.getGlyphSet()
    env._contours = {}
    te = env.cmap.get(0x442)
    env.cursive = bool(te) and len(env.spans(te, 0.5 * env.xh)) >= 3


def tier1(env, log, options, loc_map):
    if not env.is_italic:
        log["skipped"].append({"tier": 1, "step": "letter forms",
                               "why": "upright font: Macedonian uses the standard upright forms"})
        return
    gs = read_gsub(env)
    forms, _ = analyse_forms(env, gs, options.get("sourceFeature"))
    done = 0
    for ch, e in forms.items():
        mkd_variant = (e.get("localized") or {}).get("MKD")
        if e["status"] == "info" and mkd_variant and ch not in env.cfg["locl"].get("neverLocalize", []):
            log["warnings"].append(
                "%s: the font's own MKD rules swap it to %s for text tagged as Macedonian, but the config policy is "
                "'keep', so untagged text keeps the default glyph. Tagged and untagged text will differ for this "
                "letter. Set forms.italic.%s to 'font-mkd-only' to make the font's Macedonian form the default."
                % (ch, mkd_variant["glyph"], ch))
        if not e["target"]:
            continue
        cp = ord(ch)
        old = env.cmap[cp]
        new = e["target"]["glyph"]
        set_cmap(env, cp, new)
        loc_map[old] = new
        log["actions"].append({"tier": 1, "type": "cmap-remap", "char": ch, "codepoint": _u(cp), "from": old,
                               "to": new, "source": e["target"]["source"]})
        done += 1
    if done:
        log["tiersApplied"].append(1)


def tier3(env, log, loc_map):
    if not env.is_italic:
        return
    gs = read_gsub(env)
    forms, _ = analyse_forms(env, gs)
    done = 0
    for ch, e in forms.items():
        p = e.get("experimental")
        if not p:
            if e["status"] == "not-fixable":
                log["skipped"].append({"tier": 3, "char": ch, "why": e.get("note", "")})
            continue
        cp = ord(ch)
        old = env.cmap[cp]
        name = _unique_name(env, "uni%04X.loclMKD" % cp)
        add_composite(env, log, name, p["base"], p["mark"], p["dx"], p["dy"], p["xScale"])
        set_cmap(env, cp, name)
        loc_map[old] = name
        log["actions"].append({"tier": 3, "experimental": True, "type": "add-glyph+cmap-remap", "char": ch,
                               "codepoint": _u(cp), "from": old, "glyph": name,
                               "components": [p["base"], p["mark"]], "markOffset": [p["dx"], p["dy"]],
                               "markXScale": p["xScale"], "placement": p["placement"]})
        done += 1
    if done:
        log["tiersApplied"].append(3)
        log["experimental"] = True
        log["warnings"].append("EXPERIMENTAL: some letters were composed mechanically from other glyphs plus a bar. "
                               "They are not designed forms. Review them by eye before any use.")


def _open(data, options):
    return TTFont(io.BytesIO(data), fontNumber=int(options.get("fontNumber", 0)), lazy=False)


def fix_font(data, cfg, options):
    options = options or {}
    font = _open(data, options)
    before = check_font(font, cfg, options)
    font = _open(data, options)  # fresh copy: the check must not leave caches behind
    env = Env(font, cfg)
    log = {"tool": TOOL, "configVersion": cfg.get("configVersion"), "input": identity(env), "tiersApplied": [],
           "experimental": False, "actions": [], "skipped": [], "warnings": []}
    tiers = set(options.get("tiers", [1, 2]))
    if options.get("experimental"):
        tiers.add(3)
    loc_map = {}
    if 2 in tiers:
        tier2(env, log)
    if options.get("reconstruct"):
        tiers.add(4)
    if 1 in tiers:
        traditional_defaults(env, log, loc_map)
        tier1(env, log, options, loc_map)
    if 4 in tiers:
        reconstruct(env, log, options, loc_map)
    elif 1 in tiers:
        reconstruct(env, log, options, loc_map, only=("ѓ",))
    if 3 in tiers:
        tier3(env, log, loc_map)
    if 1 in tiers:
        remove_from_mkd(env, log)
    if 1 in tiers or 3 in tiers or 4 in tiers:
        ensure_mkd(env, log, loc_map)
    if "DSIG" in font:
        del font["DSIG"]
        log["actions"].append({"type": "drop-table", "table": "DSIG",
                               "why": "the digital signature is no longer valid for a modified font"})
    rename_font(env, log, options, log["experimental"])
    font.flavor = None
    buf = io.BytesIO()
    font.save(buf)
    out = buf.getvalue()
    after_font = TTFont(io.BytesIO(out), lazy=False)
    after = check_font(after_font, cfg, options)
    log["output"] = identity(Env(after_font, cfg))
    log["changedAnything"] = any(a["type"] not in ("rename", "drop-table", "keep-langsys") for a in log["actions"])
    log["verdictsBefore"] = before["verdicts"]
    log["verdictsAfter"] = after["verdicts"]
    log["library"] = after["library"]
    log["tiersApplied"] = sorted(set(log["tiersApplied"]))
    return out, log


# --------------------------------------------------------------------------
# JSON entry points
# --------------------------------------------------------------------------

def _bytes(data):
    if hasattr(data, "to_bytes"):      # Pyodide JsProxy of a Uint8Array
        return data.to_bytes()
    if hasattr(data, "to_py"):
        return bytes(data.to_py())
    return bytes(data)


def _merge(base, over):
    """Deep-merge a partial config (options.config) over the base config."""
    if not isinstance(over, dict):
        return over
    out = dict(base) if isinstance(base, dict) else {}
    for k, v in over.items():
        out[k] = _merge(out.get(k), v) if isinstance(v, dict) else v
    return out


def _config(config_json, options):
    return _merge(json.loads(config_json), options.get("config") or {})


def check_json(data, config_json, options_json="{}"):
    options = json.loads(options_json or "{}")
    font = _open(_bytes(data), options)
    return json.dumps(check_font(font, _config(config_json, options), options), ensure_ascii=False)


def fix_json(data, config_json, options_json="{}"):
    options = json.loads(options_json or "{}")
    out, log = fix_font(_bytes(data), _config(config_json, options), options)
    return out, json.dumps(log, ensure_ascii=False)


def strip_chars(data, chars, options_json="{}"):
    """TEST FIXTURES ONLY: return a copy of the font with these characters removed from cmap."""
    font = _open(_bytes(data), json.loads(options_json or "{}"))
    for t in font["cmap"].tables:
        for ch in chars:
            t.cmap.pop(ord(ch), None)
    if "DSIG" in font:
        del font["DSIG"]
    buf = io.BytesIO()
    font.save(buf)
    return buf.getvalue()


def strip_langsys(data, tags, options_json="{}"):
    """TEST FIXTURES ONLY: return a copy of the font without these Cyrillic language systems (e.g. 'MKD,SRB')."""
    font = _open(_bytes(data), json.loads(options_json or "{}"))
    drop = {t.strip().ljust(4) for t in tags.split(",")}
    script = _cyrl_script(font["GSUB"].table)
    script.LangSysRecord = [lr for lr in script.LangSysRecord if lr.LangSysTag not in drop]
    script.LangSysCount = len(script.LangSysRecord)
    if "DSIG" in font:
        del font["DSIG"]
    buf = io.BytesIO()
    font.save(buf)
    return buf.getvalue()


def strip_locl_chars(data, chars, options_json="{}"):
    """TEST FIXTURES ONLY: return a copy of the font whose Cyrillic locl rules no longer change these letters."""
    font = _open(_bytes(data), json.loads(options_json or "{}"))
    cmap = font.getBestCmap()
    glyphs = {cmap[ord(c)] for c in chars if ord(c) in cmap}
    t = font["GSUB"].table
    script = _cyrl_script(t)
    for ls in [script.DefaultLangSys] + [lr.LangSys for lr in script.LangSysRecord]:
        if ls is None:
            continue
        for fi in _langsys_features(ls):
            fr = t.FeatureList.FeatureRecord[fi]
            if fr.FeatureTag != "locl":
                continue
            for li in fr.Feature.LookupListIndex:
                for st in t.LookupList.Lookup[li].SubTable:
                    if hasattr(st, "ExtSubTable"):
                        st = st.ExtSubTable
                    if isinstance(st, ot.SingleSubst):
                        for g in glyphs:
                            st.mapping.pop(g, None)
    if "DSIG" in font:
        del font["DSIG"]
    buf = io.BytesIO()
    font.save(buf)
    return buf.getvalue()


def glyph_order_json(data, options_json="{}"):
    font = _open(_bytes(data), json.loads(options_json or "{}"))
    return json.dumps(font.getGlyphOrder())
