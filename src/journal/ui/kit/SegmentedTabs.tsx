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
  /** "dark" for the dark Trips screen: glassy pill, light text. */
  tone?: "light" | "dark";
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as K)}>
      <TabsList aria-label={label} className={tone === "dark" ? "border-white/25 bg-white/10 shadow-none backdrop-blur" : undefined}>
        {options.map((o) => (
          <TabsTrigger key={o.key} value={o.key} className={tone === "dark" ? "text-white/80 hover:bg-white/10 data-[state=active]:bg-white data-[state=active]:text-[#16171B]" : undefined}>
            {o.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
