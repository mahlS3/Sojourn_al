import { cn } from "@/lib/utils";

// shadcn/ui Skeleton (new-york-v4 source; the shadcn registry can't be reached from the build box).
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" className={cn("animate-pulse rounded-md bg-ink/10 motion-reduce:animate-none", className)} {...props} />;
}

export { Skeleton };
