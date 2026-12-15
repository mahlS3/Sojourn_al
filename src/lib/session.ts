import { auth } from "./auth";

/** The signed-in user's id for an API request, or null. */
export async function userIdFrom(req: Request): Promise<string | null> {
  try {
    const s = await auth.api.getSession({ headers: req.headers });
    return s?.user?.id ?? null;
  } catch {
    return null;
  }
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
