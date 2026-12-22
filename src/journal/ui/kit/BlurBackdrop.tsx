"use client";

import { AnimatePresence, motion } from "motion/react";
import { useBlobUrl } from "../hooks";

/**
 * A page backdrop made from the photo in focus, heavily blurred under a linen wash so any photo
 * stays soft and in Sojournal's palette, cross-fading slowly when the photo changes (Mahlet,
 * 22 Dec: the background switches as you swipe). With no photo it is plain linen. Under reduce
 * motion, Motion keeps this to a plain opacity fade.
 */
export function BlurBackdrop({ mediaId }: { mediaId: string | null }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 mx-auto max-w-md overflow-hidden lg:max-w-4xl" style={{ background: "var(--sj-trips-bg)" }}>
      <AnimatePresence initial={false}>
        {mediaId && <Layer key={mediaId} mediaId={mediaId} />}
      </AnimatePresence>
      {/* Linen wash: keeps text readable on any photo (ink about 6:1 even over a black photo). */}
      <div className="absolute inset-0" style={{ background: "color-mix(in srgb, var(--sj-trips-bg) 68%, transparent)" }} />
    </div>
  );
}

function Layer({ mediaId }: { mediaId: string }) {
  const url = useBlobUrl(mediaId, "preview");
  if (!url) return null;
  return (
    <motion.div
      className="absolute inset-0"
      initial={{ opacity: 0, scale: 1.18 }}
      animate={{ opacity: 1, scale: 1.12 }}
      exit={{ opacity: 0 }}
      transition={{ opacity: { duration: 0.9, ease: [0.4, 0, 0.2, 1] }, scale: { duration: 1.6, ease: [0.22, 1, 0.36, 1] } }}
      style={{ backgroundImage: `url(${url})`, backgroundSize: "cover", backgroundPosition: "center", filter: "blur(36px) saturate(1.1)" }}
    />
  );
}
