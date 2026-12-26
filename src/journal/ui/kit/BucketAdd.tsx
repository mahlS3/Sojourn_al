"use client";

import { LinkSimpleIcon, MapPinIcon, PlusIcon, SparkleIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { addIdea, flagOf, listForPlace, parseAdd } from "../../bucket-add";
import { fetchPreview } from "../../capture";
import type { PlaceHit } from "../../services";
import type { LinkPreview } from "../../types";
import { exactPlace, usePlaceHits } from "./usePlaceHits";

const field = "w-full rounded-2xl border border-[var(--sj-outline)] bg-white px-4 py-3.5 text-[15px] text-[var(--sj-trips-fg)] shadow-[0_6px_18px_-12px_rgba(23,43,70,0.35)] outline-none placeholder:text-[var(--sj-trips-fg-soft)] focus:border-[var(--sj-olive)]";
const row = "flex w-full items-center gap-3 px-4 py-3 text-left text-[15px] hover:bg-[color-mix(in_oklab,var(--sj-olive)_6%,white)]";
const chipOn = "inline-flex items-center gap-1.5 rounded-full bg-[var(--sj-olive)] px-3 py-1.5 text-sm font-medium text-white";
const chipOff = "inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--sj-olive)] px-3 py-1.5 text-sm font-medium text-[var(--sj-olive)]";

const placeLabel = (h: PlaceHit) => [h.name, h.country && h.country !== h.name ? h.country : null].filter(Boolean).join(", ");

/**
 * The bucket list's one add box (Mahlet, 24 Dec): type a place, an idea, or paste a link.
 * Place suggestions show no flags; a picked place does. "Where?" tags an idea to a place.
 */
export function BucketAdd({ onAdded }: { onAdded: (msg: { text: string; tripId: string }) => void }) {
  const [text, setText] = useState("");
  const [where, setWhere] = useState<PlaceHit | null>(null);
  const [askWhere, setAskWhere] = useState(false);
  const [whereQ, setWhereQ] = useState("");
  const [preview, setPreview] = useState<{ url: string; p: LinkPreview | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const whereRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, []);

  const parsed = parseAdd(text);
  // What to look up: the words after "in" when there are some, the whole text otherwise, nothing for a link alone.
  const lookFor = askWhere ? whereQ : where ? null : parsed.where ?? (parsed.url ? null : parsed.what);
  const hits = usePlaceHits(lookFor);

  useEffect(() => {
    const url = parsed.url;
    if (!url || preview?.url === url) return;
    let live = true;
    void fetchPreview(url).then((p) => live && setPreview({ url, p: p && !p.failed ? p : null }));
    return () => {
      live = false;
    };
  }, [parsed.url, preview?.url]);

  function reset() {
    setText("");
    setWhere(null);
    setAskWhere(false);
    setWhereQ("");
    setPreview(null);
  }

  async function addPlace(picked: PlaceHit) {
    setBusy(true);
    const h = await exactPlace(picked);
    const { trip, made } = await listForPlace(h);
    setBusy(false);
    reset();
    onAdded({ text: made ? `${flagOf(h.countryCode)} ${h.name} added to your bucket list` : `${flagOf(h.countryCode)} ${h.name} is already on your list`, tripId: trip.id });
  }

  async function addIt(place: PlaceHit | null = where) {
    const what = parsed.where && place ? parsed.what : parsed.where && !place ? `${parsed.what} in ${parsed.where}` : parsed.what;
    if (!what && !parsed.url) return;
    setBusy(true);
    const { trip } = await addIdea({ what, url: parsed.url, where: place });
    setBusy(false);
    reset();
    onAdded({ text: place ? `Added to ${flagOf(place.countryCode)} ${place.name}` : "Added to Someday", tripId: trip.id });
  }

  const hasIdea = !!(parsed.what || parsed.url);
  const ideaText = parsed.where && !where ? parsed.what : parsed.what;

  return (
    <div ref={boxRef} className="relative z-30">
      <div className="relative">
        <input
          className={`${field} pr-11`}
          placeholder="Add a place, an idea or a link"
          aria-label="Add to your bucket list"
          value={text}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setText(e.target.value);
            setWhere(null);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key === "Enter" && hasIdea && !busy) {
              e.preventDefault();
              void addIt();
            }
          }}
        />
        {text && (
          <button aria-label="Clear" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[var(--sj-trips-fg-soft)]" onClick={reset}>
            <XIcon size={16} weight="bold" />
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {open && text.trim().length > 1 && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-x-0 top-full mt-2 max-h-[60dvh] overflow-y-auto rounded-2xl border border-[var(--sj-outline)] bg-white text-[var(--sj-trips-fg)] shadow-[0_18px_40px_-14px_rgba(23,43,70,0.45)]"
          >
            {preview?.url === parsed.url && parsed.url && (
              <div className="flex items-center gap-3 border-b border-[var(--sj-outline)] p-3">
                {preview.p?.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- remote post picture, any host
                  <img src={preview.p.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[color-mix(in_oklab,var(--sj-olive)_10%,white)]">
                    <LinkSimpleIcon size={22} color="var(--sj-olive)" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-serif text-lg leading-tight">{parsed.what || preview.p?.title || "Link"}</p>
                  <p className="truncate text-sm text-[var(--sj-trips-fg-soft)]">{preview.p?.siteName ?? new URL(parsed.url).hostname.replace(/^www\./, "")}</p>
                </div>
              </div>
            )}

            {/* A place on its own: pick it to start a bucket list for it. */}
            {!parsed.where && !parsed.url && !askWhere && hits.length > 0 && (
              <ul>
                {hits.map((h) => (
                  <li key={`${h.name}${h.lat}`}>
                    <button className={row} disabled={busy} onClick={() => addPlace(h)}>
                      <MapPinIcon size={18} color="var(--sj-olive)" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{placeLabel(h)}</span>
                      <span className="text-sm text-[var(--sj-trips-fg-soft)]">Add place</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {askWhere && (
              <div className="border-b border-[var(--sj-outline)] p-3">
                <input
                  ref={whereRef}
                  autoFocus
                  className="w-full rounded-full border border-[var(--sj-outline)] px-4 py-2 text-sm outline-none focus:border-[var(--sj-olive)]"
                  placeholder="Search a city or country"
                  aria-label="Where is it?"
                  value={whereQ}
                  onChange={(e) => setWhereQ(e.target.value)}
                />
              </div>
            )}
            {/* "… in Kyoto": pick which Kyoto. */}
            {(parsed.where || askWhere) && !where && hits.length > 0 && (
              <ul>
                {hits.map((h) => (
                  <li key={`${h.name}${h.lat}`}>
                    <button
                      className={row}
                      disabled={busy}
                      onClick={async () => {
                        setWhere(await exactPlace(h));
                        setAskWhere(false);
                      }}
                    >
                      <MapPinIcon size={18} color="var(--sj-olive)" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">
                        {ideaText ? <>{ideaText} <span className="text-[var(--sj-trips-fg-soft)]">in</span> </> : null}
                        {placeLabel(h)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}


            {hasIdea && (
              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--sj-outline)] p-3">
                {where ? (
                  <button className={chipOn} onClick={() => setWhere(null)} aria-label={`Remove ${where.name}`}>
                    <span aria-hidden>{flagOf(where.countryCode)}</span> {where.name} <XIcon size={12} weight="bold" />
                  </button>
                ) : (
                  !askWhere && (
                    <button className={chipOff} onClick={() => setAskWhere(true)}>
                      <MapPinIcon size={14} /> Where?
                    </button>
                  )
                )}
                <button
                  className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--sj-olive)] px-4 text-sm font-semibold text-white disabled:opacity-60"
                  disabled={busy}
                  onClick={() => addIt()}
                >
                  {where ? <PlusIcon size={16} weight="bold" /> : <SparkleIcon size={16} weight="duotone" />}
                  {busy ? "Adding…" : where ? `Add to ${where.name}` : "Add to Someday"}
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
