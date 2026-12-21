"use client";

import { gsap } from "gsap";
import { useLayoutEffect, useRef } from "react";

// Free Unsplash photos (Unsplash License), loaded from Unsplash's image server.
export const PHOTOS = [
  { id: "photo-1621011563377-38ae7ac65701", alt: "A lone figure on a beach at sunset", by: "Sanket Deorukhkar" },
  { id: "photo-1761465064020-dbb7cf562748", alt: "A market set up along train tracks", by: "Jean Carlo Emer" },
  { id: "photo-1603477849227-705c424d1d80", alt: "A palm tree on a white sand beach", by: "Ittemaldiviano" },
  { id: "photo-1488646953014-85cb44e25828", alt: "A camera, a book and a bag laid out for a trip", by: "Annie Spratt" },
  { id: "photo-1759310347910-091a3f3c26e6", alt: "A winding road through a green forest toward a mountain", by: "Mathias Reding" },
  { id: "photo-1603270504031-4344a08b28b6", alt: "A waterfall seen through a train window", by: "Abby Rurenko" },
];
export const src = (id: string) => `https://images.unsplash.com/${id}?w=480&q=70&auto=format&fit=crop`;

/**
 * The welcome photos: they start as a loose stack in the middle, then settle into a collage.
 * Animation adapted from Codrops' Image Stack Intro (MIT, github.com/codrops/ImageStackGrid).
 */
export default function WelcomeStack() {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = [...el.querySelectorAll<HTMLElement>("[data-photo]")];
    const mid = el.getBoundingClientRect();
    const ctx = gsap.context(() => {
      items.forEach((item, i) => {
        const r = item.getBoundingClientRect();
        gsap.set(item, {
          x: mid.left + mid.width / 2 - (r.left + r.width / 2),
          y: mid.top + mid.height / 2 - (r.top + r.height / 2),
          rotation: gsap.utils.random(-10, 10),
          scale: 0.75,
          zIndex: items.length - i,
          opacity: 0,
        });
      });
      gsap
        .timeline()
        .to(items, { opacity: 1, duration: 0.3, stagger: 0.08 })
        .to(items, { x: 0, y: 0, rotation: (i) => (i % 2 ? 2 : -2), scale: 1, duration: 1.2, ease: "expo.out", stagger: 0.06 }, "+=0.3");
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <figure className="w-full">
      <div ref={box} className="grid grid-cols-3 gap-2">
        {PHOTOS.map((p) => (
          <div key={p.id} data-photo className="aspect-[3/4] overflow-hidden rounded-xl bg-white/5 shadow-2xl shadow-black/50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src(p.id)} alt={p.alt} className="h-full w-full object-cover" loading="eager" />
          </div>
        ))}
      </div>
      <figcaption className="mt-3 text-[11px] text-cream/40">
        Photos on{" "}
        <a className="underline" href="https://unsplash.com" target="_blank" rel="noopener noreferrer">
          Unsplash
        </a>{" "}
        by {PHOTOS.map((p) => p.by).join(", ")}
      </figcaption>
    </figure>
  );
}
