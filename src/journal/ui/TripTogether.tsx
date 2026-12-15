"use client";

import { Copy, Link2, Share2, UserMinus, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { patch } from "../db";
import { buildSnapshot } from "../share-link";
import { syncNow } from "../sync";
import { DEFAULT_SHARE, type ShareOptions, type Trip } from "../types";
import { btnGhost, btnPrimary } from "./bits";
import { go, useOnline } from "./hooks";

const card = "space-y-3 rounded-2xl border border-ink/10 bg-card/70 p-4";

async function call(path: string, init?: RequestInit) {
  const res = await fetch(path, { credentials: "same-origin", ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error ?? `error ${res.status}`);
  return body;
}

function CopyOrShare({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-2">
      <p className="break-all rounded-xl bg-cream/70 px-3 py-2 font-mono text-xs">{url}</p>
      <div className="flex gap-2">
        <button
          className={btnGhost}
          onClick={async () => {
            await navigator.clipboard?.writeText(url).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          <Copy size={15} /> {copied ? "Copied" : "Copy"}
        </button>
        {typeof navigator !== "undefined" && "share" in navigator && (
          <button className={btnGhost} onClick={() => navigator.share({ title, url }).catch(() => {})}>
            <Share2 size={15} /> Send
          </button>
        )}
      </div>
    </div>
  );
}

/** Overview: a read-only link anyone can open, and inviting people to plan the trip together. */
export default function TripTogether({ trip }: { trip: Trip }) {
  const session = authClient.useSession();
  const online = useOnline();
  if (session.isPending) return null;
  if (!session.data?.user)
    return (
      <section className={card}>
        <p className="font-medium">Share this trip</p>
        <p className="text-sm text-muted">Send a read-only link, or invite people to plan it with you. Both need an account, so the trip is backed up first.</p>
        <button className={btnGhost} onClick={() => go("settings")}>
          Sign in or create an account
        </button>
      </section>
    );
  if (!online)
    return (
      <section className={card}>
        <p className="font-medium">Share this trip</p>
        <p className="text-sm text-muted">Sharing needs a signal. Everything else here works offline.</p>
      </section>
    );
  return (
    <>
      <ShareLink trip={trip} />
      <PlanTogether trip={trip} />
    </>
  );
}

function ShareLink({ trip }: { trip: Trip }) {
  const opts: ShareOptions = trip.shareOptions ?? DEFAULT_SHARE;
  const [state, setState] = useState<{ token: string | null; updatedAt?: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let live = true;
    call(`/api/share?tripId=${encodeURIComponent(trip.id)}`)
      .then((b) => live && setState(b))
      .catch(() => live && setState({ token: null }));
    return () => {
      live = false;
    };
  }, [trip.id]);

  async function publish(next = opts) {
    setBusy(true);
    setErr("");
    try {
      await syncNow(); // photos go up first, so the page can show them
      const snapshot = await buildSnapshot(trip, next);
      setState(await call("/api/share", { method: "POST", body: JSON.stringify({ tripId: trip.id, snapshot }) }));
    } catch {
      setErr("That didn't work. Check the signal and try again.");
    } finally {
      setBusy(false);
    }
  }

  const setOpt = async (k: keyof ShareOptions, v: boolean) => {
    const next = { ...opts, [k]: v };
    await patch("trips", trip.id, { shareOptions: next });
    if (state?.token) await publish(next);
  };

  if (!state) return null;
  const url = state.token ? `${location.origin}/s/${state.token}` : null;
  return (
    <section className={card}>
      <p className="flex items-center gap-2 font-medium">
        <Link2 size={17} /> Share a read-only link
      </p>
      <p className="text-sm text-muted">
        Anyone with the link can see the plan, without an account. Bookings, documents, money and the pinned note are never on it, and nor is
        anything you mark &ldquo;Only me&rdquo;.
      </p>
      <fieldset className="space-y-1.5 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={opts.photos} onChange={(e) => setOpt("photos", e.target.checked)} disabled={busy} /> Show photos
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={opts.dayWords} onChange={(e) => setOpt("dayWords", e.target.checked)} disabled={busy} /> Show each day&apos;s three words
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={opts.stopNotes} onChange={(e) => setOpt("stopNotes", e.target.checked)} disabled={busy} /> Show my notes on each stop
        </label>
      </fieldset>
      {url ? (
        <>
          <CopyOrShare url={url} title={trip.title} />
          <p className="text-xs text-muted">
            The page shows the trip as it was when you last updated it
            {state.updatedAt ? `, ${new Date(state.updatedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}.
          </p>
          <div className="flex flex-wrap gap-2">
            <button className={btnPrimary} disabled={busy} onClick={() => publish()}>
              {busy ? "Updating…" : "Update the page"}
            </button>
            <button
              className={btnGhost}
              disabled={busy}
              onClick={async () => {
                if (!confirm("Turn the link off? Anyone who opens it will see that it's gone.")) return;
                await call(`/api/share?tripId=${encodeURIComponent(trip.id)}`, { method: "DELETE" }).catch(() => {});
                setState({ token: null });
              }}
            >
              Turn the link off
            </button>
          </div>
        </>
      ) : (
        <button className={btnPrimary} disabled={busy} onClick={() => publish()}>
          {busy ? "Making the link…" : "Make a link"}
        </button>
      )}
      {err && <p className="text-sm text-accent">{err}</p>}
    </section>
  );
}

type Person = { id: string | null; name: string; isOwner: boolean; isMe: boolean };
type Group = { owner: boolean; member: boolean; backedUp: boolean; people: Person[]; invite: string | null };

function PlanTogether({ trip }: { trip: Trip }) {
  const [g, setG] = useState<Group | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(
    () =>
      call(`/api/group?tripId=${encodeURIComponent(trip.id)}`)
        .then(setG)
        .catch(() => setG({ owner: false, member: false, backedUp: false, people: [], invite: null })),
    [trip.id],
  );
  useEffect(() => {
    void load();
  }, [load]);
  if (!g) return null;

  async function act(body: Record<string, unknown>) {
    setBusy(true);
    setErr("");
    try {
      await call("/api/group", { method: "POST", body: JSON.stringify({ tripId: trip.id, ...body }) });
      await load();
    } catch (e) {
      setErr(e instanceof Error && e.message === "not_backed_up" ? "The trip hasn't backed up yet. Try again in a moment." : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const together = g.people.length > 1;
  const inviteUrl = g.invite ? `${location.origin}/app#join/${g.invite}` : null;
  return (
    <section className={card}>
      <p className="flex items-center gap-2 font-medium">
        <Users size={17} /> Plan together
      </p>
      {!g.owner && !g.member ? (
        <>
          <p className="text-sm text-muted">Invite friends to add ideas, move stops and log costs with you. Everyone needs an account.</p>
          <button
            className={btnPrimary}
            disabled={busy}
            onClick={async () => {
              await syncNow();
              await act({ action: "invite" });
            }}
          >
            {busy ? "One moment…" : "Invite people"}
          </button>
        </>
      ) : (
        <>
          {together && (
            <ul className="divide-y divide-ink/10 text-sm">
              {g.people.map((p) => (
                <li key={p.id ?? "owner"} className="flex items-center gap-2 py-1.5">
                  <span className="flex-1">
                    {p.name}
                    {p.isMe && " (you)"}
                    {p.isOwner && <span className="text-muted"> · started the trip</span>}
                  </span>
                  {!p.isOwner && (g.owner || p.isMe) && (
                    <button
                      className="rounded-full p-1 text-muted hover:bg-cream"
                      aria-label={p.isMe ? "Leave this trip" : `Remove ${p.name}`}
                      onClick={() => confirm(p.isMe ? "Leave this trip? You keep what's already on your phone." : `Remove ${p.name}? They keep what's already on their phone.`) && act({ action: "remove", memberId: p.id })}
                    >
                      <UserMinus size={15} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {g.owner &&
            (inviteUrl ? (
              <>
                <p className="text-sm text-muted">Send this to people you want to plan with. Anyone with it can join after signing in, so stop it once everyone&apos;s in.</p>
                <CopyOrShare url={inviteUrl} title={`Plan ${trip.title} with me`} />
                <button className={btnGhost} disabled={busy} onClick={() => act({ action: "stopInvite" })}>
                  Stop the invite link
                </button>
              </>
            ) : (
              <button className={btnGhost} disabled={busy} onClick={() => act({ action: "invite" })}>
                Make a new invite link
              </button>
            ))}
          <p className="text-xs text-muted">Everyone sees the plan, bookings, costs and the pinned note. Documents stay on each phone, and anything marked &ldquo;Only me&rdquo; stays with whoever marked it.</p>
        </>
      )}
      {err && <p className="text-sm text-accent">{err}</p>}
    </section>
  );
}
