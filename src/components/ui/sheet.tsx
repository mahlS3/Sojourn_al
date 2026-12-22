"use client";

import * as React from "react";
import * as SheetPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

// shadcn/ui Sheet (new-york) on Radix Dialog: focus trap, Escape and screen-reader labels built in.
// Used for the long-press preview and menus. Slides up from the bottom on phones.
function Sheet(props: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;

function SheetContent({ className, children, title, description, ...props }: React.ComponentProps<typeof SheetPrimitive.Content> & { title: string; description?: string }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/35 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
      <SheetPrimitive.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-paper p-5 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-2xl",
          "data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom motion-reduce:animate-none",
          className,
        )}
        {...props}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-ink/15" aria-hidden />
        <div className="mb-4 flex items-start justify-between gap-3">
          <SheetPrimitive.Title className="font-serif text-2xl leading-tight">{title}</SheetPrimitive.Title>
          <SheetPrimitive.Close className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-ink/5" aria-label="Close">
            <X size={20} />
          </SheetPrimitive.Close>
        </div>
        {description ? <SheetPrimitive.Description className="sr-only">{description}</SheetPrimitive.Description> : <SheetPrimitive.Description className="sr-only">{title}</SheetPrimitive.Description>}
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

export { Sheet, SheetTrigger, SheetClose, SheetContent };
