"use client";

import { BookOpen, House, Plane, UserRound, Users } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import { useSyncExternalStore, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";
import { go } from "./hooks";

// ---- Calm motion: the phone's reduce-motion setting is always respected ("user"),
// and this in-app switch turns motion down even when the phone setting is off.

const CALM_KEY = "sj-calm-motion";
function subscribeCalm(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("sj-calm", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("sj-calm", cb);
  };
}
export function useCalmMotion() {
  return useSyncExternalStore(subscribeCalm, () => localStorage.getItem(CALM_KEY) === "1", () => false);
}
export function setCalmMotion(on: boolean) {
  if (on) localStorage.setItem(CALM_KEY, "1");
  else localStorage.removeItem(CALM_KEY);
  window.dispatchEvent(new Event("sj-calm"));
}
export function AppMotion({ children }: { children: ReactNode }) {
  const calm = useCalmMotion();
  return <MotionConfig reducedMotion={calm ? "always" : "user"}>{children}</MotionConfig>;
}

// ---- Bottom bar: four destinations, always labelled. The selected tab rises into a circle.

export type TabKey = "home" | "trips" | "journal" | "companions";

const TABS: { key: TabKey; label: string; icon: typeof House; path: string }[] = [
  { key: "home", label: "Home", icon: House, path: "" },
  { key: "trips", label: "Trips", icon: Plane, path: "trips" },
  { key: "journal", label: "Journal", icon: BookOpen, path: "journal" },
  { key: "companions", label: "Companions", icon: Users, path: "companions" },
];

export function tabForRoute(top: string): TabKey | null {
  if (top === "" || top === "home") return "home";
  if (top === "trips" || top === "t" || top === "trail" || top === "places" || top === "import") return "trips";
  if (top === "journal") return "journal";
  if (top === "companions") return "companions";
  return null;
}

export default function AppNav({ active }: { active: TabKey | null }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <ul
        className="grid grid-cols-4 rounded-[1.75rem] px-1 pt-1 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)]"
        style={{ background: "var(--sj-bar)" }}
      >
        {TABS.map((t) => {
          const on = active === t.key;
          const Icon = t.icon;
          return (
            <li key={t.key}>
              <button
                onClick={() => go(t.path)}
                aria-current={on ? "page" : undefined}
                className="relative flex min-h-[60px] w-full flex-col items-center justify-end pb-2 text-[11px] font-medium"
                style={{ color: on ? "var(--sj-bar-active)" : "var(--sj-bar-fg)" }}
              >
                <span className="relative grid h-12 w-12 place-items-center">
                  {on && (
                    <motion.span
                      layoutId="sj-nav-circle"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 -top-5 h-12 w-12 rounded-full shadow-[0_8px_18px_-6px_rgba(0,0,0,0.55)]"
                      style={{ background: "var(--sj-bar-active)", border: "3px solid var(--sj-bar)" }}
                    />
                  )}
                  <motion.span
                    className="relative"
                    animate={{ y: on ? -20 : 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    style={{ color: on ? "var(--sj-bar-active-fg)" : "var(--sj-bar-fg)" }}
                  >
                    <Icon size={22} strokeWidth={on ? 2.3 : 1.8} />
                  </motion.span>
                </span>
                <span className="-mt-2">{t.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// ---- Profile photo, top right of every main screen. Opens profile and settings.

export function ProfileButton() {
  const session = authClient.useSession();
  const user = session.data?.user;
  const initial = (user?.name || user?.email || "").trim().slice(0, 1).toUpperCase();
  return (
    <button
      onClick={() => go("settings")}
      aria-label="Profile and settings"
      className="grid h-12 w-12 shrink-0 place-items-center rounded-full"
    >
      <span
        className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-card font-serif text-lg text-ink shadow-sm"
        style={{ border: "1px solid var(--sj-outline)" }}
      >
        {user?.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="h-full w-full object-cover" />
        ) : initial ? (
          initial
        ) : (
          <UserRound size={18} aria-hidden />
        )}
      </span>
    </button>
  );
}
