"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeftIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { db } from "../db";
import { addDocs, DOC_LABEL, docTitle, expiresLabel, MY_DOCS, openDoc, removeDoc, updateDoc } from "../docs";
import { DOC_KINDS, type DocKind } from "../types";
import { go } from "./hooks";
import { DocCard, DocIcon } from "./kit";
import { btnOlive } from "./kit/surface";

/** The person's own documents (passport, ID, insurance…), kept in their profile for every trip. Phone only. */
export default function MyDocumentsView() {
  const docs = useLiveQuery(async () => (await db().docs.where("tripId").equals(MY_DOCS).toArray()).sort((a, b) => a.createdAt - b.createdAt), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <main className="min-h-dvh bg-[var(--sj-trips-bg)] px-5 pb-32 pt-6 text-[var(--sj-trips-fg)]">
      <div className="mx-auto max-w-md space-y-4">
        <button onClick={() => go("settings")} className="flex min-h-12 items-center">
          <span className="flex items-center gap-1 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-[#2B3A26] shadow-[0_2px_8px_rgba(0,0,0,0.12)]">
            <ArrowLeftIcon size={13} weight="bold" aria-hidden /> Settings
          </span>
        </button>
        <div>
          <p className="text-sm text-[var(--sj-trips-fg-soft)]">Profile</p>
          <h1 className="font-serif text-4xl">My documents</h1>
          <p className="mt-1 text-sm text-[var(--sj-trips-fg-soft)]">For every trip. Phone only, so they open with no signal.</p>
        </div>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="application/pdf,image/*,.doc,.docx,.txt"
          className="hidden"
          onChange={async (e) => {
            const r = await addDocs(MY_DOCS, Array.from(e.target.files ?? []));
            setMsg(r.tooBig.length ? `Over 25 MB: ${r.tooBig.join(", ")}` : "");
            if (fileRef.current) fileRef.current.value = "";
          }}
        />
        {docs && docs.length > 0 && (
          <ul className="space-y-2.5">
            {docs.map((d) => (
              <DocCard
                key={d.id}
                icon={<DocIcon doc={d.kind} />}
                title={docTitle(d.name)}
                sub={expiresLabel(d.expires) ?? DOC_LABEL[d.kind]}
                onOpen={() => openDoc(d.id)}
                right={
                  <button type="button" className="rounded-full px-3 py-1.5 text-sm text-[var(--sj-olive)]" onClick={() => setEditing(editing === d.id ? null : d.id)}>
                    {editing === d.id ? "Done" : "Edit"}
                  </button>
                }
              >
                {editing === d.id && (
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--sj-outline)] pt-3">
                    <input
                      aria-label={`Name of ${d.name}`}
                      className="col-span-2 rounded-full border border-[var(--sj-outline)] bg-white px-3 py-2 text-sm"
                      defaultValue={d.name}
                      onBlur={(e) => e.target.value.trim() && updateDoc(d.id, { name: e.target.value.trim() })}
                    />
                    <select aria-label={`Kind of ${d.name}`} className="rounded-full border border-[var(--sj-outline)] bg-white px-3 py-2 text-sm" value={d.kind} onChange={(e) => updateDoc(d.id, { kind: e.target.value as DocKind })}>
                      {DOC_KINDS.map((k) => (
                        <option key={k} value={k}>{DOC_LABEL[k]}</option>
                      ))}
                    </select>
                    <label className="flex items-center gap-2 rounded-full border border-[var(--sj-outline)] bg-white px-3 py-1 text-sm">
                      <span className="text-[var(--sj-trips-fg-soft)]">Expires</span>
                      <input type="month" aria-label={`Expiry of ${d.name}`} className="min-w-0 flex-1 bg-transparent" value={d.expires ?? ""} onChange={(e) => updateDoc(d.id, { expires: e.target.value || null })} />
                    </label>
                    <button
                      type="button"
                      className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-sm text-[#9B2C2C]"
                      onClick={() => confirm(`Delete ${d.name} from this phone?`) && removeDoc(d.id)}
                    >
                      <TrashIcon size={16} /> Delete
                    </button>
                  </div>
                )}
              </DocCard>
            ))}
          </ul>
        )}
        {docs && docs.length === 0 && <p className="text-sm text-[var(--sj-trips-fg-soft)]">Add your passport, ID or insurance once. Every trip can show them.</p>}
        <button className={`${btnOlive} w-full`} onClick={() => fileRef.current?.click()}>
          <PlusIcon size={18} /> Add a document
        </button>
        {msg && <p className="text-sm text-[#9B2C2C]">{msg}</p>}
      </div>
    </main>
  );
}
