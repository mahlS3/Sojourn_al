import { ensureBackupSchema } from "@/lib/backup-schema";
import { pool } from "@/lib/pg";
import { json, userIdFrom } from "@/lib/session";
import { getObject, objectPath, putObject, storageReady } from "@/lib/storage";


const SIZES = new Set(["thumb", "preview"]);
const MAX_BYTES = 4 * 1024 * 1024; // under Vercel's request limit

async function check(req: Request) {
  const userId = await userIdFrom(req);
  if (!userId) return { error: json({ error: "signed_out" }, 401) };
  if (!storageReady()) return { error: json({ error: "storage_off" }, 503) };
  const q = new URL(req.url).searchParams;
  const mediaId = q.get("mediaId") ?? "";
  const size = q.get("size") ?? "";
  if (!mediaId || !SIZES.has(size)) return { error: json({ error: "bad_request" }, 400) };
  // Only photos this account has backed up, and never ones kept on the device only.
  await ensureBackupSchema();
  const r = await pool.query(
    `SELECT 1 FROM sj_records WHERE user_id = $1 AND tbl = 'media' AND id = $2 AND NOT deleted AND COALESCE((data->>'deviceOnly')::boolean, false) = false`,
    [userId, mediaId],
  );
  if (!r.rowCount) return { error: json({ error: "unknown_photo" }, 404) };
  return { path: objectPath(userId, mediaId, size) };
}

export async function PUT(req: Request) {
  const c = await check(req);
  if (c.error) return c.error;
  const buf = await req.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > MAX_BYTES) return json({ error: "too_big" }, 413);
  const type = req.headers.get("content-type") ?? "image/jpeg";
  if (!type.startsWith("image/")) return json({ error: "not_an_image" }, 415);
  await putObject(c.path!, buf, type);
  return json({ ok: true });
}

export async function GET(req: Request) {
  const c = await check(req);
  if (c.error) return c.error;
  const res = await getObject(c.path!);
  if (!res) return json({ error: "not_found" }, 404);
  return new Response(res.body, {
    headers: { "content-type": res.headers.get("content-type") ?? "image/jpeg", "cache-control": "private, max-age=86400" },
  });
}
