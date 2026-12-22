"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** Two or three tabs in a raised pill, like Bucket list | Past trips. Built on shadcn/ui Tabs (Radix). */
export function SegmentedTabs<K extends string>({
  label,
  tone = "light",
  options,
  value,
  onChange,
}: {
  label: string;
  /** "olive" puts the chosen tab in the olive accent (Trips on linen). */
  tone?: "light" | "olive";
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as K)}>
      <TabsList aria-label={label} className={tone === "olive" ? "border-white/60 bg-white/60 backdrop-blur-md" : undefined}>
        {options.map((o) => (
          <TabsTrigger key={o.key} value={o.key} className={tone === "olive" ? "data-[state=active]:bg-[var(--sj-olive)] data-[state=active]:text-[var(--sj-olive-fg)]" : undefined}>
            {o.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
