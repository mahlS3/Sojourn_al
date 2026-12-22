"use client";

import { raised } from "./kit/surface";
import { useLiveQuery } from "dexie-react-hooks";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { db, patch, remove, save, uuid } from "../db";
import { budgetSummary, formatMoney } from "../money";
import { fetchRate } from "../services";
import { todayIn } from "../time";
import { COST_CATEGORIES, type CostCategory, type Trip } from "../types";
import { btnGhost, input, label } from "./bits";
import { CurrencySelect } from "./Pickers";

const card = `${raised} space-y-3 p-4`;
const CAT_LABEL: Record<CostCategory, string> = {
  stay: "Stays",
  food: "Food",
  transport: "Getting around",
  activities: "Things to do",
  shopping: "Shopping",
  other: "Other",
};

const num = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));

/** The Budget tab: the whole budget, each kind of spending, rates typed by hand, and what was spent. */
export default function BudgetView({ trip }: { trip: Trip }) {
  const data = useLiveQuery(async () => {
    const costs = (await db().costs.where("tripId").equals(trip.id).toArray()).filter((c) => !c.deleted);
    const items = (await db().items.where("tripId").equals(trip.id).toArray()).filter((i) => !i.deleted);
    return { costs, items };
  }, [trip.id]);
  if (!data) return null;
  const types = new Map(data.items.map((i) => [i.id, i.type as string]));
  const sum = budgetSummary(trip, data.costs, types);
  const m = (n: number) => formatMoney(n, trip.currency);
  const lineFor = (c: CostCategory) => sum.lines.find((l) => l.category === c);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="hidden font-serif text-3xl lg:block">Budget</h1>
        <p className="text-sm text-muted">Bookings and prices you add to plans count as planned. Everything is in {trip.currency}.</p>
      </div>

      <section className={card}>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Figure title="Budget" value={sum.budget != null ? m(sum.budget) : "Not set"} />
          <Figure title="Planned" value={m(sum.planned)} />
          <Figure title={trip.trackSpending ? "Spent" : "Left"} value={trip.trackSpending ? m(sum.spent) : sum.left != null ? m(sum.left) : "–"} />
        </div>
        {sum.budget != null && <Bar budget={sum.budget} planned={sum.planned} spent={trip.trackSpending ? sum.spent : 0} />}
        {trip.trackSpending && sum.left != null && (
          <p className="text-sm">{sum.left >= 0 ? `${m(sum.left)} left after what's planned or spent.` : `${m(-sum.left)} over the budget.`}</p>
        )}
        <div>
          <label className={label} htmlFor="bud">Whole trip budget ({trip.currency})</label>
          <input
            id="bud"
            key={`bud-${trip.budget ?? ""}`}
            inputMode="decimal"
            className={input}
            defaultValue={trip.budget ?? ""}
            placeholder="Like 1500"
            onBlur={(e) => {
              const v = num(e.target.value);
              if (v === null || v >= 0) patch("trips", trip.id, { budget: v });
            }}
          />
        </div>
      </section>

      <section className={card}>
        <p className="font-medium">By kind of spending</p>
        <p className="text-sm text-muted">Set a budget for any of these if you like. Leave the rest empty.</p>
        <ul className="space-y-3">
          {COST_CATEGORIES.map((c) => {
            const l = lineFor(c);
            const b = trip.categoryBudgets?.[c];
            return (
              <li key={c} className="grid grid-cols-[1fr_7rem] items-center gap-2">
                <div>
                  <p className="text-sm font-medium">{CAT_LABEL[c]}</p>
                  <p className="text-xs text-muted">
                    {l && (l.planned || l.spent) ? [l.planned ? `${m(l.planned)} planned` : null, l.spent ? `${m(l.spent)} spent` : null].filter(Boolean).join(", ") : "Nothing yet"}
                    {b != null && l && Math.max(l.planned, l.spent) > b ? ` · ${m(Math.max(l.planned, l.spent) - b)} over` : ""}
                  </p>
                </div>
                <input
                  key={`${c}-${b ?? ""}`}
                  inputMode="decimal"
                  className={input}
                  defaultValue={b ?? ""}
                  placeholder="Budget"
                  aria-label={`Budget for ${CAT_LABEL[c]}`}
                  onBlur={(e) => {
                    const v = num(e.target.value);
                    if (v !== null && !(v >= 0)) return;
                    const next = { ...(trip.categoryBudgets ?? {}) };
                    if (v === null) delete next[c];
                    else next[c] = v;
                    patch("trips", trip.id, { categoryBudgets: next });
                  }}
                />
              </li>
            );
          })}
        </ul>
      </section>

      <Rates trip={trip} missing={sum.missingRates} />

      <Spending trip={trip} costs={data.costs.filter((c) => c.actualAmount != null)} />
    </div>
  );
}

function Figure({ title, value }: { title: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] uppercase tracking-wide text-muted">{title}</p>
      <p className="font-serif text-base leading-tight tabular-nums [overflow-wrap:anywhere]">{value}</p>
    </div>
  );
}

function Bar({ budget, planned, spent }: { budget: number; planned: number; spent: number }) {
  const max = Math.max(budget, planned, spent, 1);
  const pct = (n: number) => `${Math.min(100, (n / max) * 100)}%`;
  return (
    <div className="relative h-3 overflow-hidden rounded-full bg-cream" role="img" aria-label={`Planned ${Math.round((planned / budget) * 100)} percent of the budget`}>
      <div className="absolute inset-y-0 left-0 bg-ink/25" style={{ width: pct(planned) }} />
      {spent > 0 && <div className="absolute inset-y-0 left-0 bg-ink" style={{ width: pct(spent) }} />}
      <div className="absolute inset-y-0 w-0.5 bg-accent" style={{ left: `calc(${pct(budget)} - 1px)` }} />
    </div>
  );
}

/** Rates typed by hand, for currencies the free rate service doesn't cover (like ETB) or for no signal. */
function Rates({ trip, missing }: { trip: Trip; missing: string[] }) {
  const typed = Object.entries(trip.rates ?? {});
  const [cur, setCur] = useState(missing[0] ?? (trip.currency === "USD" ? "EUR" : "USD"));
  const [val, setVal] = useState("");
  if (!typed.length && !missing.length && !trip.trackSpending) return null;
  const setRate = (code: string, rate: number | null) => {
    const next = { ...(trip.rates ?? {}) };
    if (rate == null) delete next[code];
    else next[code] = rate;
    return patch("trips", trip.id, { rates: next });
  };
  return (
    <section className={card}>
      <p className="font-medium">Exchange rates</p>
      {missing.length > 0 && (
        <p className="text-sm text-accent">
          {missing.join(", ")} {missing.length > 1 ? "aren't" : "isn't"} counted yet. Type a rate and {missing.length > 1 ? "they" : "it"} will be.
        </p>
      )}
      <p className="text-sm text-muted">A rate you type here is used whenever there&apos;s no rate from the day you added the cost.</p>
      {typed.length > 0 && (
        <ul className="divide-y divide-ink/10 text-sm">
          {typed.map(([code, rate]) => (
            <li key={code} className="flex items-center gap-2 py-1.5">
              <span className="flex-1">
                1 {code} = {rate} {trip.currency}
              </span>
              <button className="rounded-full p-1 text-muted hover:bg-cream" aria-label={`Remove the ${code} rate`} onClick={() => setRate(code, null)}>
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="grid grid-cols-[6rem_1fr_auto] items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = num(val);
          if (!v || !(v > 0) || cur === trip.currency) return;
          setRate(cur, v);
          setVal("");
        }}
      >
        <CurrencySelect value={cur} onChange={setCur} label="Currency" />
        <input className={input} inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} placeholder={`1 ${cur} = ? ${trip.currency}`} aria-label={`Value of 1 ${cur} in ${trip.currency}`} />
        <button className={btnGhost} type="submit">
          Save
        </button>
      </form>
    </section>
  );
}

function Spending({ trip, costs }: { trip: Trip; costs: { id: string; actualAmount: number | null; currency: string; category?: CostCategory | null; note: string; createdAt: number }[] }) {
  const [amount, setAmount] = useState("");
  const [cur, setCur] = useState(trip.currency);
  const [cat, setCat] = useState<CostCategory>("food");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  async function addSpend(e: React.FormEvent) {
    e.preventDefault();
    const n = num(amount);
    if (!n || !(n > 0)) return;
    let rate: number | null = 1;
    if (cur !== trip.currency) {
      rate = (await fetchRate(cur, trip.currency).catch(() => null))?.rate ?? null;
      const typed = trip.rates?.[cur];
      setMsg(rate || typed ? "" : `Saved. There's no rate for ${cur} yet, so type one above to count it.`);
    }
    await save("costs", {
      id: uuid(),
      tripId: trip.id,
      dayId: null,
      itemId: null,
      payerId: "me",
      plannedAmount: null,
      actualAmount: n,
      currency: cur,
      note: note.trim(),
      rateToTrip: rate,
      spentOn: trip.startDate ? todayIn(trip.timeZone) : null,
      category: cat,
    });
    setAmount("");
    setNote("");
  }

  return (
    <section className={card}>
      <label className="flex items-center gap-2 font-medium">
        <input type="checkbox" checked={!!trip.trackSpending} onChange={(e) => patch("trips", trip.id, { trackSpending: e.target.checked })} />
        Track what I actually spend
      </label>
      {trip.trackSpending && (
        <>
          <form onSubmit={addSpend} className="grid grid-cols-[1fr_6rem] gap-2">
            <input className={input} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" aria-label="Amount spent" />
            <CurrencySelect value={cur} onChange={setCur} label="Currency" />
            <select className={input} value={cat} onChange={(e) => setCat(e.target.value as CostCategory)} aria-label="Kind of spending">
              {COST_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CAT_LABEL[c]}
                </option>
              ))}
            </select>
            <button className={btnGhost} type="submit">
              Add
            </button>
            <input className={`${input} col-span-2`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What for (optional)" aria-label="What for" />
          </form>
          {msg && <p className="text-sm text-muted">{msg}</p>}
          <ul className="divide-y divide-ink/10 text-sm">
            {[...costs]
              .sort((a, b) => b.createdAt - a.createdAt)
              .map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-1.5">
                  <span className="flex-1">
                    {formatMoney(c.actualAmount!, c.currency)} · {CAT_LABEL[c.category ?? "other"]}
                    {c.note && <span className="text-muted"> · {c.note}</span>}
                  </span>
                  <button className="rounded-full p-1 text-muted hover:bg-cream" aria-label="Remove this spending" onClick={() => remove("costs", c.id)}>
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
          </ul>
          <p className="text-xs text-muted">Other currencies use the European Central Bank rate on the day you add them, or the rate you typed.</p>
        </>
      )}
    </section>
  );
}
