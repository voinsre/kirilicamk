// Home page teaser for the motion library: three presets, playing as they come into view, and the
// link to all of them. The presets and their fonts come from the registry and the catalog.

import type { Dict } from "@/lib/i18n";
import { BASE_CSS, getMotion, motions, presetCss } from "@/lib/motions";
import { fontFor } from "@/lib/motions-fonts";
import MotionTeaser from "./motion/MotionTeaser";

const PICKS = ["bar-drop", "weight-wave", "write-on"];

export default function MotionPreset({ t }: { t: Dict["motion"] }) {
  const items = PICKS.map((id) => getMotion(id)).filter((m) => !!m).map((m) => ({ id: m.id, font: fontFor(m) }));
  const css = [BASE_CSS, ...items.map((x) => presetCss(getMotion(x.id)!, x.font, false))].join("\n\n");
  return (
    <>
      <style>{css}</style>
      <MotionTeaser items={items} total={motions.length} label={t.rail} />
    </>
  );
}
