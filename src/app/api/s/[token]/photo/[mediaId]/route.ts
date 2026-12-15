import { readShare } from "@/lib/shares";
import { getObject, objectPath, storageReady } from "@/lib/storage";

/** A photo on a shared trip page: only photos the snapshot lists, never anything else of the owner's. */
export async function GET(req: Request, ctx: { params: Promise<{ token: string; mediaId: string }> }) {
  const { token, mediaId } = await ctx.params;
  const size = new URL(req.url).searchParams.get("size") === "preview" ? "preview" : "thumb";
  if (!storageReady()) return new Response("Not found", { status: 404 });
  const share = await readShare(token);
  if (!share || !share.snapshot.photos?.some((p) => p.id === mediaId)) return new Response("Not found", { status: 404 });
  const res = await getObject(objectPath(share.userId, mediaId, size));
  if (!res) return new Response("Not found", { status: 404 });
  return new Response(res.body, {
    headers: {
      "content-type": res.headers.get("content-type") ?? "image/jpeg",
      "cache-control": "public, max-age=300",
      "x-robots-tag": "noindex",
    },
  });
}
