"use client";
import { usePathname } from "next/navigation";

/** The journal app at /app and shared trip pages at /s/ have their own header, so the site's header stays out of them. */
export default function HideOnApp({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "";
  return path === "/app" || path.startsWith("/app/") || path.startsWith("/s/") ? null : <>{children}</>;
}
