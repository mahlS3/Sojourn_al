"use client";

import { BookmarkSimple, BookOpenText, CalendarBlank, Ticket, Wallet, WifiSlash } from "@phosphor-icons/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef } from "react";

// Most useful first, the nicer extras further down.
const POINTS = [
  { Icon: CalendarBlank, h: "Plan it day by day", p: "Stops in order, with the walk between them." },
  { Icon: Ticket, h: "Bookings and documents together", p: "Flights, stays and tickets, kept with the trip." },
  { Icon: Wallet, h: "A budget that counts itself", p: "See what's left for today at a glance." },
  { Icon: WifiSlash, h: "Works with no signal", p: "Everything opens offline, on the road." },
  { Icon: BookmarkSimple, h: "Save places from anywhere", p: "Paste a link from Instagram or TikTok." },
  { Icon: BookOpenText, h: "It becomes your journal", p: "Photos and three words a day, kept for good." },
];

/**
 * What Sojournal does, as a timeline whose line draws as you scroll.
 * Idea from Codrops' scroll-triggered path animations with GSAP (tympanus.net/codrops).
 */
export default function WelcomeTimeline() {
  const box = useRef<HTMLOListElement>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-line]",
        { scaleY: 0 },
        { scaleY: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 70%", end: "bottom 60%", scrub: 0.6 } },
      );
      gsap.utils.toArray<HTMLElement>("[data-point]").forEach((li) =>
        gsap.from(li, {
          opacity: 0,
          y: 24,
          duration: 0.8,
          ease: "expo.out",
          scrollTrigger: { trigger: li, start: "top 80%", toggleActions: "play none none reverse" },
        }),
      );
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <ol ref={box} className="relative mt-6 space-y-10 pl-20 text-left">
      <span aria-hidden className="absolute left-[27px] top-2 bottom-2 w-px bg-cream/15" />
      <span aria-hidden data-line className="absolute left-[27px] top-2 bottom-2 w-px origin-top bg-cream" />
      {POINTS.map(({ Icon, h, p }) => (
        <li key={h} data-point className="relative flex items-center gap-4">
          <span className="absolute -left-20 grid h-14 w-14 place-items-center rounded-full border border-cream/25 bg-navy-deep text-cream">
            <Icon size={28} weight="duotone" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-medium">{h}</p>
            <p className="text-sm text-cream/60">{p}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
