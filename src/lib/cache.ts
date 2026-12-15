/** A tiny in-memory cache per server instance, so repeat lookups don't hit free services again. */
const store = new Map<string, { at: number; value: unknown }>();
const MAX = 500;

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await load();
  if (store.size >= MAX) store.delete(store.keys().next().value!);
  store.set(key, { at: Date.now(), value });
  return value;
}

export const UA = "Sojournal/0.1 (travel journal app)";

export async function getJson(url: string, timeoutMs = 7000): Promise<unknown> {
  const res = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  return res.json();
}
