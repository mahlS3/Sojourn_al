// Fallback for a share that arrives before the service worker is running.
// The service worker normally answers this POST itself and keeps the files.
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const text = [form?.get("title"), form?.get("text"), form?.get("url")].filter((v) => typeof v === "string" && v).join("\n");
  const target = new URL("/app", request.url);
  target.hash = text ? `/share?text=${encodeURIComponent(text)}` : "/share";
  return Response.redirect(target, 303);
}
