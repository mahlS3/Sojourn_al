"use client";

import { PaperclipIcon, XIcon } from "@phosphor-icons/react";
import { bytes } from "@/lib/journal/store";
import type { Attachment } from "@/lib/journal/types";
import { openAttachment, removeAttachmentBytes, storeAttachments } from "./attachments";

export default function AttachmentList({
  items,
  onChange,
  hint = "Stays on this device.",
  accept,
}: {
  items: Attachment[];
  onChange: (next: Attachment[]) => void;
  hint?: string;
  accept?: string;
}) {
  return (
    <div>
      <ul className="space-y-1.5">
        {items.map((a) => (
          <li key={a.id} className="flex items-center gap-2 rounded-lg border border-ink/10 bg-white px-3 py-2 text-sm">
            <PaperclipIcon className="size-4 shrink-0 text-muted" />
            <button type="button" onClick={() => openAttachment(a)} className="min-w-0 flex-1 truncate text-left hover:text-accent">
              {a.name}
            </button>
            <span className="text-xs text-muted">{bytes(a.size)}</span>
            <button
              type="button"
              aria-label={`Remove ${a.name}`}
              onClick={() => {
                if (!confirm(`Remove ${a.name} from this device?`)) return;
                removeAttachmentBytes(a);
                onChange(items.filter((x) => x.id !== a.id));
              }}
              className="text-muted hover:text-accent"
            >
              <XIcon className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium hover:border-accent/50 hover:text-accent">
        <PaperclipIcon className="size-4" /> Attach a file
        <input
          type="file"
          multiple
          accept={accept}
          className="sr-only"
          onChange={async (e) => {
            const files = e.target.files;
            if (!files?.length) return;
            const added = await storeAttachments(files);
            onChange([...items, ...added]);
            e.target.value = "";
          }}
        />
      </label>
      <span className="ml-2 text-xs text-muted">{hint}</span>
    </div>
  );
}
