"use client";

import { Switch } from "radix-ui";

/** A labelled on/off switch (Radix Switch, shadcn sizing), olive when on. */
export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[var(--sj-outline)] bg-white px-4 py-3 shadow-[0_6px_18px_-12px_rgba(23,43,70,0.35)]">
      <span className="min-w-0">
        <span className="block font-medium text-[var(--sj-trips-fg)]">{label}</span>
        {hint && <span className="block text-sm text-[var(--sj-trips-fg-soft)]">{hint}</span>}
      </span>
      <Switch.Root
        checked={checked}
        onCheckedChange={onChange}
        className="hit relative inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-[#D9D6CF] transition-colors data-[state=checked]:bg-[var(--sj-olive)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sj-olive)]"
      >
        <Switch.Thumb className="block h-6 w-6 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px] motion-reduce:transition-none" />
      </Switch.Root>
    </label>
  );
}
