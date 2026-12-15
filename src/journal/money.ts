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

export function spendSummary(trip: Pick<Trip, "currency" | "budget">, costs: Cost[]): SpendSummary {
  let spent = 0;
  let unconverted = 0;
  const byCategory: Record<string, number> = {};
  for (const c of costs) {
    if (c.deleted || c.actualAmount == null) continue;
    const rate = c.currency === trip.currency ? 1 : c.rateToTrip;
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
