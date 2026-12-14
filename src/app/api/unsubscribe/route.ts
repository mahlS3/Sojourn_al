import { unsubscribe } from "@/lib/unsubscribe";

/**
 * One-click unsubscribe (RFC 8058). Gmail and Apple Mail POST here when someone
 * presses the "Unsubscribe" button they show next to the sender's name.
 * A plain GET (a link scanner, a preview) never changes anything.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const ok = await unsubscribe(url.searchParams.get("e") ?? "", url.searchParams.get("t") ?? "");
  return new Response(ok ? "You're off the list." : "That link doesn't look right.", { status: ok ? 200 : 400 });
}

export function GET(request: Request) {
  const url = new URL(request.url);
  return Response.redirect(new URL(`/unsubscribe${url.search}`, url), 303);
}
