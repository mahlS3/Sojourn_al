"use client";

import { BookOpenIcon, HouseIcon, AirplaneTiltIcon, UserCircleIcon, UsersThreeIcon } from "./kit/icons";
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

const TABS: { key: TabKey; label: string; icon: typeof HouseIcon; path: string }[] = [
  { key: "home", label: "Home", icon: HouseIcon, path: "" },
  { key: "trips", label: "Trips", icon: AirplaneTiltIcon, path: "trips" },
  { key: "journal", label: "Journal", icon: BookOpenIcon, path: "journal" },
  { key: "companions", label: "Companions", icon: UsersThreeIcon, path: "companions" },
];

export function tabForRoute(top: string): TabKey | null {
  if (top === "" || top === "home") return "home";
  if (top === "trips" || top === "t" || top === "trail" || top === "places" || top === "import") return "trips";
  if (top === "journal") return "journal";
  if (top === "companions") return "companions";
  return null;
}

export default function AppNav({ active }: { active: TabKey | null }) {
  // After Pilvento: a dark bar along the bottom edge whose top bulges up around the selected tab.
  // The selected tab sits in a coloured circle inside that bump with its name under it.
  // Pilvento hides the other names; the UX guide asks for labels, so they stay, quieter.
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md">
      <ul
        className="grid grid-cols-4 rounded-t-[1.5rem] pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-14px_rgba(0,0,0,0.5)]"
        style={{ background: "var(--sj-bar)" }}
      >
        {TABS.map((t) => {
          const on = active === t.key;
          const Icon = t.icon;
          const spring = { type: "spring" as const, stiffness: 420, damping: 34 };
          return (
            <li key={t.key} className="relative">
              {on && (
                // The bump: a wide soft hill in the bar colour that rises above the bar's top edge.
                <motion.span
                  layoutId="sj-nav-bump"
                  transition={spring}
                  aria-hidden
                  className="pointer-events-none absolute left-1/2 top-0 h-10 w-28 -translate-x-1/2 -translate-y-[38%]"
                  style={{ background: "var(--sj-bar)", borderRadius: "50% 50% 0 0 / 100% 100% 0 0" }}
                />
              )}
              <button
                onClick={() => go(t.path)}
                aria-current={on ? "page" : undefined}
                className="relative flex min-h-[64px] w-full flex-col items-center justify-end pb-1.5"
              >
                <span className="relative grid h-12 w-12 place-items-center">
                  {on && (
                    <motion.span
                      layoutId="sj-nav-circle"
                      transition={spring}
                      className="absolute left-0 top-[-14px] h-12 w-12 rounded-full shadow-[0_6px_14px_-6px_rgba(0,0,0,0.6)]"
                      style={{ background: "var(--sj-bar-active)" }}
                    />
                  )}
                  <motion.span
                    className="relative"
                    animate={{ y: on ? -14 : 0 }}
                    transition={spring}
                    style={{ color: on ? "var(--sj-bar-active-fg)" : "var(--sj-bar-fg)" }}
                  >
                    <Icon size={on ? 22 : 20} strokeWidth={on ? 2.2 : 1.7} />
                  </motion.span>
                </span>
                <span
                  className={on ? "-mt-2.5 text-[13px] font-medium" : "-mt-1.5 text-[10.5px]"}
                  style={{ color: on ? "var(--sj-bar-label)" : "var(--sj-bar-fg)" }}
                >
                  {t.label}
                </span>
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
          <UserCircleIcon size={22} weight="light" aria-hidden />
        )}
      </span>
    </button>
  );
}
