/**
 * Trip documents: tickets, visas, insurance, passport copies. They stay on this
 * phone (never backed up or shared), so they open with no signal and a passport
 * scan never leaves the device.
 */
import { db, uuid } from "./db";
import type { DocKind, DocRow } from "./types";

export const DOC_LABEL: Record<DocKind, string> = {
  ticket: "Ticket",
  booking: "Booking confirmation",
  visa: "Visa",
  passport: "Passport or ID",
  insurance: "Insurance",
  other: "Other",
};

export const MAX_DOC_BYTES = 25 * 1024 * 1024;

/** Guesses the kind from the file name, so most files need no picking. */
export function guessDocKind(name: string): DocKind {
  const n = name.toLowerCase();
  if (/passport|national.?id|\bid\b|id.?card/.test(n)) return "passport";
  if (/visa|evisa|e-visa/.test(n)) return "visa";
  if (/insur|policy/.test(n)) return "insurance";
  if (/ticket|boarding|e-?ticket|pass/.test(n)) return "ticket";
  if (/booking|confirm|reservation|itinerary|invoice|receipt/.test(n)) return "booking";
  return "other";
}

export async function addDocs(
  tripId: string,
  files: File[],
  opts: { itemId?: string | null; kind?: DocKind } = {},
): Promise<{ added: number; tooBig: string[] }> {
  let added = 0;
  const tooBig: string[] = [];
  for (const f of files) {
    if (f.size > MAX_DOC_BYTES) {
      tooBig.push(f.name);
      continue;
    }
    const row: DocRow = {
      id: uuid(),
      tripId,
      itemId: opts.itemId ?? null,
      name: f.name || "Document",
      kind: opts.kind ?? guessDocKind(f.name),
      mime: f.type || "application/octet-stream",
      size: f.size,
      blob: f,
      createdAt: Date.now(),
    };
    await db().docs.put(row);
    added++;
  }
  return { added, tooBig };
}

export async function updateDoc(id: string, changes: Partial<Pick<DocRow, "name" | "kind" | "itemId">>) {
  await db().docs.update(id, changes);
}

export async function removeDoc(id: string) {
  await db().docs.delete(id);
}

/** Opens a document in a new tab (PDFs and pictures show in the browser). */
export async function openDoc(id: string) {
  const d = await db().docs.get(id);
  if (!d) return;
  const url = URL.createObjectURL(d.blob);
  const w = window.open(url, "_blank");
  if (!w) {
    const a = document.createElement("a");
    a.href = url;
    a.download = d.name;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function sizeLabel(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
