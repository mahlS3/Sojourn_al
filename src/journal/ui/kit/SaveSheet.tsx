"use client";

import { useState } from "react";
import { BottomSheet } from "./BottomSheet";
import { QuickSave, SavedNote, type SavedTo } from "./QuickSave";

/**
 * The Save drawer (Mahlet, 23 Dec; 26 Dec mockup, frame 5): the quicker save in a sheet that slides
 * up: link card, trip, category, one button. Opened from a trip's Saved page (trip already known),
 * from Trips, and from "Share to Sojournal" with the link filled in.
 */
export function SaveSheet({
  open,
  onClose,
  tripId,
  initialText,
}: {
  open: boolean;
  onClose: () => void;
  tripId?: string;
  initialText?: string;
}) {
  const [saved, setSaved] = useState<SavedTo | null>(null);
  const close = () => {
    setSaved(null);
    onClose();
  };
  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && close()}
      linen
      kicker={saved ? "All set" : "Save"}
      title={saved ? "Saved" : "Save a link"}
    >
      {saved ? (
        <div className="space-y-4">
          <SavedNote saved={saved} />
          <button
            className="flex min-h-12 w-full items-center justify-center rounded-full border-2 text-[15px] font-semibold"
            style={{ borderColor: "var(--sj-olive)", color: "var(--sj-olive)" }}
            onClick={() => setSaved(null)}
          >
            Save another
          </button>
        </div>
      ) : (
        <QuickSave
          key={initialText ?? ""}
          initialText={initialText}
          fixedTrip={tripId}
          inSheet
          onSaved={setSaved}
        />
      )}
    </BottomSheet>
  );
}
