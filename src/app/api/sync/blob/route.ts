import { ensureBackupSchema, GROUP_TRIPS_SQL } from "@/lib/backup-schema";
import { pool } from "@/lib/pg";
import { json, userIdFrom } from "@/lib/session";
import { getObject, objectPath, putObject, storageReady } from "@/lib/storage";


const SIZES = new Set(["thumb", "preview"]);
const MAX_BYTES = 4 * 1024 * 1024; // under Vercel's request limit

async function check(req: Request, write: boolean) {
  const userId = await userIdFrom(req);
  if (!userId) return { error: json({ error: "signed_out" }, 401) };
  if (!storageReady()) return { error: json({ error: "storage_off" }, 503) };
  const q = new URL(req.url).searchParams;
  const mediaId = q.get("mediaId") ?? "";
  const size = q.get("size") ?? "";
  if (!mediaId || !SIZES.has(size)) return { error: json({ error: "bad_request" }, 400) };
  // Only photos this account has backed up, or (to read) a fellow planner's shared photo; never ones kept on the device only.
  await ensureBackupSchema();
  const r = await pool.query<{ user_id: string }>(
    `SELECT user_id FROM sj_records
     WHERE tbl = 'media' AND id = $2 AND NOT deleted AND COALESCE((data->>'deviceOnly')::boolean, false) = false
       AND (user_id = $1 OR ($3 AND trip_id IN (${GROUP_TRIPS_SQL}) AND COALESCE((data->>'private')::boolean, false) = false))
     ORDER BY (user_id = $1) DESC LIMIT 20`,
    [userId, mediaId, !write],
  );
  if (!r.rowCount) return { error: json({ error: "unknown_photo" }, 404) };
  // A fellow planner may have changed the photo's details, so its file can sit under whoever added it.
  const paths = write ? [objectPath(userId, mediaId, size)] : r.rows.map((x) => objectPath(x.user_id, mediaId, size));
  return { path: paths[0], paths };
}

export async function PUT(req: Request) {
  const c = await check(req, true);
  if (c.error) return c.error;
  const buf = await req.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > MAX_BYTES) return json({ error: "too_big" }, 413);
  const type = req.headers.get("content-type") ?? "image/jpeg";
  if (!type.startsWith("image/")) return json({ error: "not_an_image" }, 415);
  await putObject(c.path!, buf, type);
  return json({ ok: true });
}

export async function GET(req: Request) {
  const c = await check(req, false);
  if (c.error) return c.error;
  let res: Awaited<ReturnType<typeof getObject>> = null;
  for (const p of c.paths!) if ((res = await getObject(p))) break;
  if (!res) return json({ error: "not_found" }, 404);
  return new Response(res.body, {
    headers: { "content-type": res.headers.get("content-type") ?? "image/jpeg", "cache-control": "private, max-age=86400" },
  });
}
