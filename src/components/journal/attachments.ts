"use client";

import { deleteBlobs, getBlob, putBlob } from "@/lib/journal/store";
import { uid } from "@/lib/journal/time";
import type { Attachment } from "@/lib/journal/types";

/** Files kept only on this device (booking PDFs, a passport copy). */
export async function storeAttachments(files: FileList | File[]): Promise<Attachment[]> {
  const out: Attachment[] = [];
  for (const f of Array.from(files)) {
    const a: Attachment = { id: uid(), name: f.name, mime: f.type || "application/octet-stream", size: f.size };
    await putBlob(`att:${a.id}`, f);
    out.push(a);
  }
  return out;
}

export async function openAttachment(a: Attachment) {
  const blob = await getBlob(`att:${a.id}`);
  if (!blob) return alert("That file isn't on this device any more.");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  if (!/^(image\/|application\/pdf)/.test(a.mime)) link.download = a.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function removeAttachmentBytes(a: Attachment) {
  return deleteBlobs([`att:${a.id}`]);
}
