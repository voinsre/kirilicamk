// Matching for every search field on the site (header search, font library, motion library).
// Plain substring matching on lower-cased text, with one convenience for Macedonian keyboards:
// a query typed in Cyrillic also matches Latin names ("ното" finds Noto, "робото" finds Roboto).

const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", ѓ: "gj", е: "e", ж: "zh", з: "z", ѕ: "dz", и: "i", ј: "j", к: "k", л: "l", љ: "lj",
  м: "m", н: "n", њ: "nj", о: "o", п: "p", р: "r", с: "s", т: "t", ќ: "kj", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", џ: "dzh", ш: "sh",
};

export const fold = (s: string) => s.toLowerCase().normalize("NFC").trim();
export const latin = (s: string) => [...fold(s)].map((ch) => TRANSLIT[ch] ?? ch).join("");

/** The words of a query, each with its Latin spelling when it was typed in Cyrillic. */
export function tokens(query: string): Array<[string, string]> {
  return fold(query).split(/\s+/).filter(Boolean).map((t) => [t, latin(t)]);
}

/**
 * How well `title` (what the result is called) and `extra` (anything else worth matching) answer
 * the query. 0 means no match: every word of the query has to be found somewhere.
 */
export function score(query: string, title: string, extra = ""): number {
  const words = tokens(query);
  if (!words.length) return 0;
  const t = fold(title), x = fold(extra);
  let total = 0;
  for (const [w, l] of words) {
    let best = 0;
    for (const q of w === l ? [w] : [w, l]) {
      if (t.startsWith(q)) best = Math.max(best, 4);
      else if (t.split(/[\s-]+/).some((part) => part.startsWith(q))) best = Math.max(best, 3);
      else if (t.includes(q)) best = Math.max(best, 2);
      else if (x.includes(q)) best = Math.max(best, 1);
    }
    if (!best) return 0;
    total += best;
  }
  return total;
}
