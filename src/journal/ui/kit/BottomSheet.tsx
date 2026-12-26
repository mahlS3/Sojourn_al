"use client";

import * as React from "react";
import { XIcon } from "@phosphor-icons/react";
import { Drawer } from "@animate-ui/react/primitives/radix-ui/drawer";

/**
 * A bottom sheet for previews and menus. Animate UI's Drawer (Radix Dialog + Motion): slides up,
 * drag down to close, focus trap, Escape and screen-reader labels, reduce-motion handled.
 * Only the look is ours.
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  kicker,
  linen = false,
  nested = false,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** Small olive line over the title, as on the setup steps. */
  kicker?: string;
  /** Linen page with the setup steps' colours, for forms (Mahlet, 23 Dec). */
  linen?: boolean;
  /** Opened from inside another sheet: stacks on top of it (Animate UI's nested drawer). */
  nested?: boolean;
  children: React.ReactNode;
}) {
  const Root = nested ? Drawer.NestedRoot : Drawer.Root;
  return (
    <Root open={open} onOpenChange={onOpenChange} direction="bottom">
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-ink/35" />
        <Drawer.Content
          className={`fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-3xl shadow-2xl outline-none ${linen ? "" : "bg-paper"}`}
          style={
            linen
              ? { background: "var(--sj-trips-bg)", color: "var(--sj-trips-fg)" }
              : undefined
          }
        >
          <Drawer.Handle className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-ink/15" />
          <div className="overflow-y-auto p-5 pt-3 pb-[max(2rem,env(safe-area-inset-bottom))]">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                {kicker && (
                  <p
                    className="text-sm font-medium"
                    style={{ color: "var(--sj-trips-fg-soft)" }}
                  >
                    {kicker}
                  </p>
                )}
                <Drawer.Title
                  className={`font-serif leading-tight ${linen ? "mt-0.5 text-[1.75rem]" : "text-2xl"}`}
                >
                  {title}
                </Drawer.Title>
              </div>
              <Drawer.Close
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-ink/5"
                aria-label="Close"
              >
                <XIcon size={20} weight="light" />
              </Drawer.Close>
            </div>
            <Drawer.Description className="sr-only">
              {description ?? title}
            </Drawer.Description>
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Root>
  );
}
