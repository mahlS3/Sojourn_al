/**
 * Private photo storage in Supabase Storage, reached only from this server with the
 * service key. Files sit at {userId}/{mediaId}/{size}; the browser never gets a storage key.
 */
const BUCKET = "sojournal-media";

function conf() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), headers: { authorization: `Bearer ${key}`, apikey: key } };
}

export const storageReady = () => conf() !== null;

let bucketChecked: Promise<void> | null = null;
function ensureBucket() {
  const c = conf();
  if (!c) return Promise.reject(new Error("Photo storage isn't set up"));
  bucketChecked ??= (async () => {
    const res = await fetch(`${c.url}/storage/v1/bucket/${BUCKET}`, { headers: c.headers });
    if (res.ok) return;
    const made = await fetch(`${c.url}/storage/v1/bucket`, {
      method: "POST",
      headers: { ...c.headers, "content-type": "application/json" },
      body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false, file_size_limit: 5 * 1024 * 1024 }),
    });
    if (!made.ok && made.status !== 409) throw new Error(`bucket: ${made.status} ${await made.text()}`);
  })().catch((e) => {
    bucketChecked = null;
    throw e;
  });
  return bucketChecked;
}

const safe = (s: string) => s.replace(/[^A-Za-z0-9_-]/g, "");
export const objectPath = (userId: string, mediaId: string, size: string) => `${safe(userId)}/${safe(mediaId)}/${safe(size)}`;

export async function putObject(path: string, body: ArrayBuffer, type: string) {
  await ensureBucket();
  const c = conf()!;
  const res = await fetch(`${c.url}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { ...c.headers, "content-type": type || "application/octet-stream", "x-upsert": "true" },
    body,
  });
  if (!res.ok) throw new Error(`upload: ${res.status} ${await res.text()}`);
}

export async function getObject(path: string): Promise<Response | null> {
  await ensureBucket();
  const c = conf()!;
  const res = await fetch(`${c.url}/storage/v1/object/authenticated/${BUCKET}/${path}`, { headers: c.headers });
  return res.ok ? res : null;
}

/** Deletes files (used when someone deletes their account). */
export async function deleteObjects(paths: string[]) {
  const c = conf();
  if (!c || !paths.length) return;
  for (let i = 0; i < paths.length; i += 500) {
    const res = await fetch(`${c.url}/storage/v1/object/${BUCKET}`, {
      method: "DELETE",
      headers: { ...c.headers, "content-type": "application/json" },
      body: JSON.stringify({ prefixes: paths.slice(i, i + 500) }),
    });
    if (!res.ok && res.status !== 404) throw new Error(`delete: ${res.status} ${await res.text()}`);
  }
}
