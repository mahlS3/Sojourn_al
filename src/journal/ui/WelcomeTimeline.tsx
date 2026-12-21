"use client";

import { BookmarkSimple, BookOpenText, CalendarBlank, Ticket, Wallet, WifiSlash } from "@phosphor-icons/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef } from "react";
import { PHOTOS, src } from "./WelcomeStack";

// Most useful first, the nicer extras further down. Photos are the welcome's Unsplash set.
const POINTS = [
  { Icon: CalendarBlank, h: "Plan it day by day", p: "Stops in order, with the walk between them.", photo: 4 },
  { Icon: Ticket, h: "Bookings and documents together", p: "Flights, stays and tickets, kept with the trip.", photo: 3 },
  { Icon: Wallet, h: "A budget that counts itself", p: "See what's left for today at a glance.", photo: 1 },
  { Icon: WifiSlash, h: "Works with no signal", p: "Everything opens offline, on the road.", photo: 5 },
  { Icon: BookmarkSimple, h: "Save places from anywhere", p: "Paste a link from Instagram or TikTok.", photo: 2 },
  { Icon: BookOpenText, h: "It becomes your journal", p: "Photos and three words a day, kept for good.", photo: 0 },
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
    <ol ref={box} className="relative mt-4 space-y-8 pl-12">
      <span aria-hidden className="absolute left-[19px] top-2 bottom-2 w-px bg-ink/10" />
      <span aria-hidden data-line className="absolute left-[19px] top-2 bottom-2 w-px origin-top bg-ink" />
      {POINTS.map(({ Icon, h, p, photo }) => (
        <li key={h} data-point className="relative flex items-center gap-4">
          <span className="absolute -left-12 grid h-10 w-10 place-items-center rounded-full border border-ink/15 bg-paper">
            <Icon size={20} weight="duotone" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{h}</p>
            <p className="text-sm text-muted">{p}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src(PHOTOS[photo].id)} alt="" className="h-16 w-14 shrink-0 rounded-lg object-cover shadow-sm" loading="lazy" />
        </li>
      ))}
    </ol>
  );
}
