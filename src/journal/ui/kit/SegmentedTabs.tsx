"use client";

import {
  Root as Tabs,
  TabsList,
  TabsTrigger,
} from "@animate-ui/react/primitives/radix-ui/tabs";
import { cn } from "@/lib/utils";

/**
 * Two or three tabs in a raised pill, like Bucket list | Past trips.
 * Animate UI's Radix Tabs: the chosen pill slides between tabs (Motion), keyboard and
 * screen-reader handling from Radix, reduce-motion respected. Only the look is ours.
 */
export function SegmentedTabs<K extends string>({
  label,
  tone = "light",
  options,
  value,
  onChange,
}: {
  label: string;
  /** "olive" puts the chosen tab in the olive accent (Trips on linen); "dark" is olive on a dark page. */
  tone?: "light" | "olive" | "dark";
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  const olive = tone === "olive" || tone === "dark";
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as K)}>
      <TabsList
        aria-label={label}
        className={cn(
          "relative inline-grid w-full auto-cols-fr grid-flow-col gap-1 rounded-full border p-1 shadow-[0_6px_18px_-10px_rgba(23,43,70,0.35)]",
          tone === "dark"
            ? "border-white/15 bg-white/10 shadow-none"
            : olive
              ? "border-white/60 bg-white/60 backdrop-blur-md"
              : "border-[var(--sj-outline)] bg-card",
        )}
      >
        {options.map((o) => (
          <TabsTrigger
            key={o.key}
            value={o.key}
            className={cn(
              "relative min-h-12 rounded-full px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2",
              tone === "dark" ? "min-h-11 text-[#D6D6D6]" : "text-muted",
              olive
                ? "data-[state=active]:bg-[var(--sj-olive)] data-[state=active]:text-[var(--sj-olive-fg)]"
                : "data-[state=active]:bg-ink data-[state=active]:text-paper",
            )}
          >
            {o.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
