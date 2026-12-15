/** Currency rates for optional spending tracking: Frankfurter (European Central Bank rates, free, no key). */
import { cached, getJson } from "@/lib/cache";
import { json } from "@/lib/session";

const CODE = /^[A-Z]{3}$/;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const from = (sp.get("from") ?? "").toUpperCase();
  const to = (sp.get("to") ?? "").toUpperCase();
  const date = sp.get("date") ?? "latest";
  if (!CODE.test(from) || !CODE.test(to) || !(date === "latest" || /^\d{4}-\d{2}-\d{2}$/.test(date))) {
    return json({ error: "bad_request" }, 400);
  }
  if (from === to) return json({ rate: 1, date, source: "same currency" });
  try {
    const out = await cached(`fx:${from}:${to}:${date}`, date === "latest" ? 6 * 3600_000 : 30 * 86400_000, async () => {
      const data = (await getJson(`https://api.frankfurter.dev/v1/${date}?base=${from}&symbols=${to}`)) as {
        date?: string;
        rates?: Record<string, number>;
      };
      const rate = data.rates?.[to];
      if (typeof rate !== "number") throw new Error("no rate");
      return { rate, date: data.date ?? date };
    });
    return json({ ...out, source: "European Central Bank via Frankfurter" });
  } catch {
    return json({ error: "unavailable" }, 502);
  }
}
