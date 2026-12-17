/**
 * A starting packing list from the trip's length, the weather and what's saved
 * on the plan. The traveller edits it; nothing here is sent anywhere.
 */
import type { ItemType, PackItem } from "./types";

export type PackingInput = {
  nights: number;
  weather?: { maxC: number | null; minC: number | null; rainyDays: number | null } | null;
  kinds: ItemType[];
  notes?: string[]; // titles of saved ideas, read for hints like "beach" or "hike"
};

const has = (notes: string[], re: RegExp) => notes.some((n) => re.test(n));

export function buildPackingList(input: PackingInput, makeId: () => string): PackItem[] {
  const n = Math.max(1, Math.min(input.nights, 14));
  const notes = (input.notes ?? []).map((s) => s.toLowerCase());
  const out: [string, string?][] = [
    ["Passport or ID"],
    ["Phone charger and plug adapter"],
    ["Bank card and some cash"],
    ["Toiletries"],
    [`Underwear and socks (${Math.min(n + 1, 8)})`, n + 1 > 8 ? "Plan one wash for a longer trip" : undefined],
    [`Tops (${Math.min(Math.ceil(n * 0.8), 6)})`],
    [`Trousers, shorts or skirts (${Math.min(Math.ceil(n / 3), 3)})`],
    ["Comfortable walking shoes"],
    ["Medicines you take"],
  ];
  const w = input.weather;
  if (w?.maxC != null && w.maxC >= 25) out.push(["Sun cream and sunglasses", `Highs around ${Math.round(w.maxC)}°C`], ["Hat"]);
  if (w?.minC != null && w.minC <= 10) out.push(["Warm jacket", `Lows around ${Math.round(w.minC)}°C`], ["Jumper"]);
  if (w?.rainyDays != null && w.rainyDays >= 2) out.push(["Rain jacket or umbrella", `${w.rainyDays} rainy days likely`]);
  if (has(notes, /beach|swim|snorkel|island|pool|cenote/)) out.push(["Swimwear", "You saved a beach or swim"], ["Quick-dry towel"]);
  if (has(notes, /hike|trek|trail|mountain|volcano/)) out.push(["Hiking shoes", "You saved a hike"], ["Day backpack"]);
  if (has(notes, /temple|mosque|church|cathedral|monastery/)) out.push(["Something that covers shoulders and knees", "You saved a temple or church"]);
  if (has(notes, /dinner|rooftop|fine dining|omakase|opera|theatre|club/)) out.push(["One smart outfit", "You saved a smart evening"]);
  if (input.kinds.includes("transport")) out.push(["Travel pillow and earplugs"]);
  return out.map(([label, why]) => ({ id: makeId(), label, done: false, ...(why ? { why } : {}) }));
}
