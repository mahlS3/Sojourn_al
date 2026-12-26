"use client";

import * as React from "react";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import { BottomSheet } from "./BottomSheet";

export type PickerOption<T extends string> = {
  value: T;
  label: string;
  /** One quiet line under the label. */
  hint?: string;
  icon?: React.ReactNode;
};

/**
 * A list of choices in the kit's BottomSheet (Animate UI drawer: drag to close, focus trap,
 * Escape, reduce-motion), in place of the browser's own select (26 Dec mockup, frame 9).
 * Rows are 52px tall; the picked one carries an olive check.
 */
export function PickerSheet<T extends string>({
  open,
  onOpenChange,
  title,
  options,
  value,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  options: PickerOption<T>[];
  value: T | null;
  onPick: (value: T) => void;
}) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title} linen>
      <ul role="listbox" aria-label={title} className="-mx-1 space-y-1">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <li key={o.value}>
              <button
                role="option"
                aria-selected={on}
                onClick={() => {
                  onPick(o.value);
                  onOpenChange(false);
                }}
                className="flex min-h-13 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition active:scale-[0.99]"
                style={
                  on
                    ? { background: "white", boxShadow: "0 4px 12px -10px rgba(0,0,0,.4)", border: "1px solid #E3DED4" }
                    : { border: "1px solid transparent" }
                }
              >
                {o.icon && <span className="grid h-8 w-8 shrink-0 place-items-center">{o.icon}</span>}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px]" style={{ fontWeight: on ? 600 : 400 }}>
                    {o.label}
                  </span>
                  {o.hint && (
                    <span className="block truncate text-xs" style={{ color: "var(--sj-trips-fg-soft)" }}>
                      {o.hint}
                    </span>
                  )}
                </span>
                {on && <CheckIcon size={18} weight="bold" color="var(--sj-olive)" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
    </BottomSheet>
  );
}

/**
 * A styled picker field: white rounded box with a small label, the current choice and a caret.
 * Tapping it opens a PickerSheet. Works for any short list (status, day, category).
 */
export function PickerField<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder = "Pick one",
  sheetTitle,
  className = "",
}: {
  label: string;
  value: T | null;
  options: PickerOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  /** Title of the sheet; defaults to the label. */
  sheetTitle?: string;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="listbox"
        aria-label={`${label}: ${current?.label ?? placeholder}. Tap to change.`}
        className={`relative flex min-h-13 w-full min-w-0 items-center gap-2 rounded-[14px] bg-white px-3 py-1.5 text-left shadow-[0_4px_12px_-10px_rgba(0,0,0,0.4)] transition active:scale-[0.99] ${className}`}
        style={{ border: "1px solid #E3DED4", color: "var(--sj-trips-fg)" }}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] leading-tight" style={{ color: "var(--sj-trips-fg-soft)" }}>
            {label}
          </span>
          <span className="block truncate text-[15px] font-semibold leading-snug">
            {current?.label ?? <span className="font-normal" style={{ color: "var(--sj-trips-fg-soft)" }}>{placeholder}</span>}
          </span>
        </span>
        <CaretDownIcon size={14} weight="bold" aria-hidden style={{ color: "var(--sj-trips-fg-soft)" }} />
      </button>
      <PickerSheet
        open={open}
        onOpenChange={setOpen}
        title={sheetTitle ?? label}
        options={options}
        value={value}
        onPick={onChange}
      />
    </>
  );
}
