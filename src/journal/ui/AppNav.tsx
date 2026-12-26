"use client";

import {
  FilesIcon,
  HouseIcon,
  AirplaneTiltIcon,
  UserCircleIcon,
  UsersThreeIcon,
} from "./kit/icons";
import {
  motion,
  MotionConfig,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { BAR_INSET, BAR_SHAPE, barPath } from "./kit/curved-bar";
import {
  BottomNavigation,
  BottomNavigationHighlight,
  BottomNavigationHighlightItem,
  BottomNavigationItem,
  BottomNavigationLabel,
} from "@animate-ui/react/primitives/bottom-navigation";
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
  return useSyncExternalStore(
    subscribeCalm,
    () => localStorage.getItem(CALM_KEY) === "1",
    () => false,
  );
}
export function setCalmMotion(on: boolean) {
  if (on) localStorage.setItem(CALM_KEY, "1");
  else localStorage.removeItem(CALM_KEY);
  window.dispatchEvent(new Event("sj-calm"));
}
export function AppMotion({ children }: { children: ReactNode }) {
  const calm = useCalmMotion();
  return (
    <MotionConfig reducedMotion={calm ? "always" : "user"}>
      {children}
    </MotionConfig>
  );
}

// ---- Bottom bar: four destinations, always labelled. The selected tab rises into a circle.
// Mahlet, 26 Dec (frame 12): Home, Trips, Documents, Companions. Journal left the bar; each trip's
// journal is a band on its trip page.

export type TabKey = "home" | "trips" | "documents" | "companions";

const TABS: {
  key: TabKey;
  label: string;
  icon: typeof HouseIcon;
  path: string;
}[] = [
  { key: "home", label: "Home", icon: HouseIcon, path: "" },
  { key: "trips", label: "Trips", icon: AirplaneTiltIcon, path: "trips" },
  { key: "documents", label: "Documents", icon: FilesIcon, path: "docs" },
  {
    key: "companions",
    label: "Companions",
    icon: UsersThreeIcon,
    path: "companions",
  },
];

export function tabForRoute(top: string): TabKey | null {
  if (top === "" || top === "home") return "home";
  if (
    top === "trips" ||
    top === "t" ||
    top === "trail" ||
    top === "places" ||
    top === "import" ||
    top === "journal"
  )
    return "trips";
  if (top === "docs") return "documents";
  if (top === "companions") return "companions";
  return null;
}

export default function AppNav({ active }: { active: TabKey | null }) {
  // After Pilvento: a dark bar along the bottom edge with one smooth bump centred on the selected
  // tab (kit/curved-bar). The selected tab sits in a coloured circle inside the bump, its name under it.
  // Pilvento hides the other names; the UX guide asks for labels, so they stay, quieter.
  const ref = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const index = Math.max(
    0,
    TABS.findIndex((t) => t.key === active),
  );
  const targetX = size.w
    ? BAR_INSET + ((size.w - 2 * BAR_INSET) / TABS.length) * (index + 0.5)
    : 0;
  const calm = useCalmMotion();
  const reduce = useReducedMotion();
  const still = calm || !!reduce;
  const cx = useSpring(targetX, { stiffness: 420, damping: 34 });
  useEffect(() => {
    if (still) cx.jump(targetX);
    else cx.set(targetX);
  }, [targetX, still, cx]);
  const B = BAR_SHAPE.bump;
  const d = useTransform(cx, (x) =>
    size.w
      ? barPath(x, { width: size.w, height: size.h + B, ...BAR_SHAPE })
      : "",
  );
  const spring = { type: "spring" as const, stiffness: 420, damping: 34 };

  return (
    // Animate UI's BottomNavigation (Motion): tap scale, reduce-motion handling, and its Highlight
    // that moves the selected circle from tab to tab. The bar's bump under the circle is our own
    // SVG curve (kit/curved-bar), since no library draws that shape.
    <BottomNavigation
      ref={ref}
      aria-label="Main"
      value={active ?? undefined}
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md"
    >
      {size.w > 0 && (
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 drop-shadow-[0_-6px_14px_rgba(0,0,0,0.28)]"
          width={size.w}
          height={size.h + B}
          viewBox={`0 0 ${size.w} ${size.h + B}`}
          style={{ top: -B }}
        >
          <motion.path d={d} fill="var(--sj-bar)" />
        </svg>
      )}
      <BottomNavigationHighlight
        className="inset-0 rounded-full shadow-[0_6px_14px_-6px_rgba(0,0,0,0.6)]"
        style={{ background: "var(--sj-bar-active)" }}
      >
        <ul
          className="relative grid grid-cols-4 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          style={{ paddingInline: BAR_INSET }}
        >
          {TABS.map((t) => {
            const on = active === t.key;
            const Icon = t.icon;
            return (
              <li key={t.key} className="relative">
                <BottomNavigationItem asChild value={t.key}>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      go(t.path);
                    }}
                    className="relative flex min-h-[64px] w-full flex-col items-center justify-end pb-1.5"
                  >
                    <motion.span
                      className="relative"
                      animate={{ y: on ? -12 : 0 }}
                      transition={still ? { duration: 0 } : spring}
                    >
                      <BottomNavigationHighlightItem value={t.key}>
                        <span
                          className="relative grid h-12 w-12 place-items-center"
                          style={{
                            color: on
                              ? "var(--sj-bar-active-fg)"
                              : "var(--sj-bar-fg)",
                          }}
                        >
                          <Icon
                            size={on ? 24 : 22}
                            weight={on ? "regular" : "light"}
                            aria-hidden
                          />
                        </span>
                      </BottomNavigationHighlightItem>
                    </motion.span>
                    <span
                      className={
                        on ? "-mt-2 leading-tight" : "-mt-1.5 leading-tight"
                      }
                    >
                      <BottomNavigationLabel
                        show="always"
                        className={
                          on ? "text-[13px] font-medium" : "text-[10.5px]"
                        }
                        style={{
                          color: on
                            ? "var(--sj-bar-label)"
                            : "var(--sj-bar-fg)",
                        }}
                      >
                        {t.label}
                      </BottomNavigationLabel>
                    </span>
                  </button>
                </BottomNavigationItem>
              </li>
            );
          })}
        </ul>
      </BottomNavigationHighlight>
    </BottomNavigation>
  );
}

// ---- Profile photo, top right of every main screen. Opens profile and settings.

export function ProfileButton() {
  const session = authClient.useSession();
  const user = session.data?.user;
  const initial = (user?.name || user?.email || "")
    .trim()
    .slice(0, 1)
    .toUpperCase();
  return (
    <button
      onClick={() => go("settings")}
      aria-label="Settings"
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
