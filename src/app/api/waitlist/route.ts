import { z } from "zod";
import { db } from "@/lib/db";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  interest: z.enum(["editor", "capture", "planner", "styles"]).optional(),
  consent: z.literal(true),
  website: z.string().max(0).optional(), // honeypot
});

// Tiny in-memory throttle: 5 attempts / 10 min / IP (per server instance).
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (limited(ip)) return Response.json({ error: "Easy there — try again in a bit." }, { status: 429 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Please enter a valid email and tick the box." }, { status: 400 });
  }
  const { email, interest } = parsed.data;
  // Same answer whether new or existing, so we never reveal who is on the list.
  db.prepare("INSERT OR IGNORE INTO waitlist (email, interest) VALUES (?, ?)").run(email, interest ?? null);
  return Response.json({ ok: true });
}
