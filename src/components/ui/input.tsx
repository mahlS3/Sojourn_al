import * as React from "react";
import { cn } from "@/lib/utils";

// shadcn/ui Input, in Sojournal's colours.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-full border border-ink/15 bg-white px-4 text-sm text-ink shadow-sm outline-none transition placeholder:text-muted/70",
        "focus-visible:border-accent focus-visible:ring-[3px] focus-visible:ring-accent/20",
        "aria-invalid:border-accent disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
