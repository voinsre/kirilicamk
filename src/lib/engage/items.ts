// Which items can be liked, counted and commented on, and where their pages live.
// Fonts come from the catalog (src/data/fonts.json), motions from the preset list (src/lib/motions.ts).
import catalog from "@/data/fonts.json";
import { SITE } from "@/lib/meta";
import { motions as presets } from "@/lib/motions";

export type EngageKind = "font" | "motion";
export const isKind = (v: unknown): v is EngageKind => v === "font" || v === "motion";

const names: Record<EngageKind, Map<string, string>> = {
  font: new Map(catalog.fonts.map((f) => [f.slug, f.name])),
  motion: new Map(presets.map((m) => [m.id, m.name.en])),
};

export const validItem = (kind: EngageKind, id: unknown): id is string => typeof id === "string" && names[kind].has(id);

/** Every id of a kind, so the stats response can carry a row of zeros for untouched items. */
export const knownIds = (kind: EngageKind): string[] => [...names[kind].keys()];

export const itemName = (kind: EngageKind, id: string): string => names[kind].get(id) ?? id;

/** Absolute URL of the page an item's comments appear on. */
export const itemUrl = (kind: EngageKind, id: string, lang: "mk" | "en" = "mk"): string =>
  `${SITE}/${lang}/${kind === "font" ? "fonts" : "motion"}/${id}`;
