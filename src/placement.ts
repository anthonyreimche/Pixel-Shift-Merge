// Pixel Shift Merge, a Safelight extension (GPL-3.0-or-later).
// Puts the decoder ahead of Safelight's own for the formats pixel-shift files
// come in, once, and only where Safelight's decoder doesn't lead by choice: it
// answers null for every other file, which then goes on to the next decoder.
// So it also goes ahead of another extension's decoder that leads (Demosaic's,
// say), which then still reads every ordinary file.

import type { SafelightAPI } from "./safelight";

/** Format ids in Preferences ▸ File formats. */
export const LEAD_FORMATS = ["pef", "dng", "arq"] as const;
const CORE_DECODER = "libraw";
const PLACED = "placedDecoder";

/** `order` with `decoderId` first for each format that doesn't list it and
 *  whose order doesn't put Safelight's decoder first, or null when there is
 *  nothing to change. */
export function withDecoderFirst(order: Readonly<Record<string, string[]>>, decoderId: string): Record<string, string[]> | null {
  const next: Record<string, string[]> = { ...order };
  let changed = false;
  for (const format of LEAD_FORMATS) {
    const listed = order[format] ?? [];
    if (listed.includes(decoderId) || listed[0] === CORE_DECODER) continue;
    next[format] = listed.length === 0 ? [decoderId, CORE_DECODER] : [decoderId, ...listed];
    changed = true;
  }
  return changed ? next : null;
}

/** On the first start only: a person who moves the decoder back keeps it there. */
export function placeDecoderFirst(api: SafelightAPI, decoderId: string): void {
  if (api.settings.get(PLACED, false)) return;
  const next = withDecoderFirst(api.stores.useSettings.getState().decoderOrder ?? {}, decoderId);
  if (next) api.appSettings.update({ decoderOrder: next });
  api.settings.set(PLACED, true);
}
