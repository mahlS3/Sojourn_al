"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** Two or three tabs in a raised pill, like Bucket list | Past trips. Built on shadcn/ui Tabs (Radix). */
export function SegmentedTabs<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as K)}>
      <TabsList aria-label={label}>
        {options.map((o) => (
          <TabsTrigger key={o.key} value={o.key}>
            {o.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
