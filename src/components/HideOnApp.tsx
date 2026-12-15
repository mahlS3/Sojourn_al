"use client";
import { usePathname } from "next/navigation";

/** The journal app at /app has its own header, so the site's header stays out of it. */
export default function HideOnApp({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "";
  return path === "/app" || path.startsWith("/app/") ? null : <>{children}</>;
}
