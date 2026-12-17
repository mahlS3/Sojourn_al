/**
 * Solo money for Phase 1.1: a rough budget for everyone, and optional tracking
 * of what was actually spent, converted to the trip's currency at the rate on
 * the day it was logged. Splitting costs comes in Phase 2.
 */
import type { Cost, Trip } from "./types";

export type SpendSummary = {
  currency: string;
  budget: number | null;
  spent: number;
  left: number | null;
  /** Costs logged in another currency with no rate yet; not in `spent`. */
  unconverted: number;
  byCategory: Record<string, number>;
};

export function spendSummary(trip: Pick<Trip, "currency" | "budget" | "rates">, costs: Cost[]): SpendSummary {
  let spent = 0;
  let unconverted = 0;
  const byCategory: Record<string, number> = {};
  for (const c of costs) {
    if (c.deleted || c.actualAmount == null) continue;
    const rate = rateFor(trip, c.currency, c.rateToTrip);
    if (rate == null) {
      unconverted++;
      continue;
    }
    const v = c.actualAmount * rate;
    spent += v;
    const k = c.category ?? "other";
    byCategory[k] = (byCategory[k] ?? 0) + v;
  }
  spent = Math.round(spent * 100) / 100;
  const budget = trip.budget ?? null;
  return { currency: trip.currency, budget, spent, left: budget == null ? null : Math.round((budget - spent) * 100) / 100, unconverted, byCategory };
}

export function formatMoney(amount: number, currency: string, locale?: string) {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: amount % 1 ? 2 : 0 }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** ISO 4217 codes the free rate service (European Central Bank data) covers. */
export const FX_CURRENCIES = [
  "AUD", "BGN", "BRL", "CAD", "CHF", "CNY", "CZK", "DKK", "EUR", "GBP", "HKD", "HUF", "IDR", "ILS", "INR", "ISK",
  "JPY", "KRW", "MXN", "MYR", "NOK", "NZD", "PHP", "PLN", "RON", "SEK", "SGD", "THB", "TRY", "USD", "ZAR",
];

/** The rate to turn one unit of `currency` into the trip's currency: the logged one, else one typed by hand. */
export function rateFor(trip: Pick<Trip, "currency" | "rates">, currency: string, logged?: number | null): number | null {
  if (currency === trip.currency) return 1;
  return logged ?? trip.rates?.[currency] ?? null;
}

export type CategoryLine = { category: string; budget: number | null; planned: number; spent: number };

export type BudgetSummary = {
  currency: string;
  budget: number | null;
  planned: number;
  spent: number;
  left: number | null;
  lines: CategoryLine[];
  /** Currencies with costs that can't be counted until there's a rate. */
  missingRates: string[];
};

const ITEM_CATEGORY: Record<string, string> = {
  stay: "stay",
  food: "food",
  transport: "transport",
  activity: "activities",
  place: "activities",
  booking: "other",
};

/**
 * The trip's budget: planned (item prices and bookings) and spent, by kind of
 * spending, all in the trip's currency. A cost in another currency counts once
 * there's a rate, logged at the time or typed by hand.
 */
export function budgetSummary(
  trip: Pick<Trip, "currency" | "budget" | "categoryBudgets" | "rates">,
  costs: Cost[],
  itemTypes: Map<string, string> = new Map(),
): BudgetSummary {
  const lines = new Map<string, CategoryLine>();
  const line = (k: string) => {
    let l = lines.get(k);
    if (!l) lines.set(k, (l = { category: k, budget: trip.categoryBudgets?.[k as keyof typeof trip.categoryBudgets] ?? null, planned: 0, spent: 0 }));
    return l;
  };
  for (const k of Object.keys(trip.categoryBudgets ?? {})) line(k);
  const missing = new Set<string>();
  let planned = 0;
  let spent = 0;
  for (const c of costs) {
    if (c.deleted) continue;
    const cat = c.category ?? (c.itemId ? ITEM_CATEGORY[itemTypes.get(c.itemId) ?? ""] : undefined) ?? "other";
    const rate = rateFor(trip, c.currency, c.rateToTrip);
    if (rate == null) {
      if (c.plannedAmount != null || c.actualAmount != null) missing.add(c.currency);
      continue;
    }
    if (c.plannedAmount != null) {
      line(cat).planned += c.plannedAmount * rate;
      planned += c.plannedAmount * rate;
    }
    if (c.actualAmount != null) {
      line(cat).spent += c.actualAmount * rate;
      spent += c.actualAmount * rate;
    }
  }
  const r = (n: number) => Math.round(n * 100) / 100;
  const budget = trip.budget ?? null;
  return {
    currency: trip.currency,
    budget,
    planned: r(planned),
    spent: r(spent),
    left: budget == null ? null : r(budget - Math.max(planned, spent)),
    lines: [...lines.values()].map((l) => ({ ...l, planned: r(l.planned), spent: r(l.spent) })),
    missingRates: [...missing].sort(),
  };
}
