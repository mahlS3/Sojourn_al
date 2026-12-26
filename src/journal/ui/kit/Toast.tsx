"use client";

import { CheckCircleIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * A short "Saved" note at the bottom of the screen (mockup 26 Dec, frame 11). Any screen calls
 * showToast(); the one ToastHost in the app shows it for a few seconds. Small enough that a toast
 * library isn't worth adding: Motion does the slide, and it's a polite live region for screen readers.
 */
export type ToastMsg = { title: string; line?: string };

const EVENT = "sj-toast";

export function showToast(msg: ToastMsg) {
  window.dispatchEvent(new CustomEvent<ToastMsg>(EVENT, { detail: msg }));
}

export function ToastHost() {
  const [msg, setMsg] = useState<(ToastMsg & { at: number }) | null>(null);
  useEffect(() => {
    const on = (e: Event) => setMsg({ ...(e as CustomEvent<ToastMsg>).detail, at: Date.now() });
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 4500);
    return () => clearTimeout(t);
  }, [msg]);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[96px] z-[70] mx-auto flex max-w-md justify-center px-6">
      <AnimatePresence>
        {msg && (
          <motion.div
            key={msg.at}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="pointer-events-auto flex w-full items-center gap-2.5 rounded-[14px] bg-[#1C1C1A] px-3 py-2.5 text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)]"
            onClick={() => setMsg(null)}
          >
            <CheckCircleIcon size={20} weight="fill" className="shrink-0 text-[#9BC48A]" aria-hidden />
            <span className="min-w-0">
              <b className="block text-[13px] font-semibold">{msg.title}</b>
              {msg.line && <small className="block text-[11.5px] opacity-80">{msg.line}</small>}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
