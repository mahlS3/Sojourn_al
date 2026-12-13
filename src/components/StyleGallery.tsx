"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

type Style = {
  id: string;
  name: string;
  blurb: string;
  page: string; // page background + text colour
  title: string; // title font + colour
  caption: string;
  heading: string;
  text: string;
  frame: string; // photo frame
  tag: string; // the little label
  tagText: string;
  photo: string;
  sticker: string;
  stickerClass: string;
  extra?: React.ReactNode;
};

const STYLES: Style[] = [
  {
    id: "vintage",
    heading: "Dear diary, Bangkok",
    text: "A heron, standing very still. I stood very still too.",
    name: "Vintage",
    blurb: "Kraft paper, typewriter notes and taped corners.",
    page: "bg-[#efe3cc] text-[#4a3b2a]",
    title: "font-type text-3xl",
    caption: "font-hand text-2xl",
    frame: "bg-white p-2 pb-8 shadow-md -rotate-2",
    tag: "bg-[#c9a66b]/40 font-type",
    tagText: "Bangkok · Dec",
    photo: "/images/story/heron-garden.jpg",
    sticker: "/images/stickers/blue-orchid.png",
    stickerClass: "right-4 bottom-4 w-24 rotate-6",
    extra: (
      <span className="absolute left-10 top-[5.5rem] h-5 w-16 -rotate-12 bg-[#e8d9b0]/80" />
    ),
  },
  {
    id: "minimal",
    heading: "Bangkok",
    text: "Morning light. Quiet river.",
    name: "Minimalist",
    blurb: "Lots of white, one line of text, nothing extra.",
    page: "bg-white text-neutral-900",
    title: "font-sans text-2xl font-light tracking-[0.2em] uppercase",
    caption: "font-sans text-sm text-neutral-500",
    frame: "",
    tag: "border border-neutral-300 font-sans text-[10px] tracking-widest uppercase",
    tagText: "13.12",
    photo: "/images/story/bangkok-sunrise.jpg",
    sticker: "/images/stickers/brass-9.png",
    stickerClass: "right-6 bottom-6 w-10 opacity-90",
  },
  {
    id: "emo",
    heading: "nobody noticed the heron",
    text: "everyone rushed past. i didn't. 3am and still thinking about the brass 9 on that door.",
    name: "Emo",
    blurb: "Black pages, marker scrawl, safety-pin energy.",
    page: "bg-[#121014] text-[#efe7f2]",
    title: "font-marker text-3xl text-[#e0457b]",
    caption: "font-marker text-lg text-[#b9aec0]",
    frame: "bg-[#2a2530] p-1.5 grayscale contrast-125 rotate-1 outline outline-2 outline-offset-4 outline-dashed outline-[#e0457b]/60",
    tag: "bg-[#e0457b] font-marker text-black",
    tagText: "3am thoughts",
    photo: "/images/story/bangkok-4.jpg",
    sticker: "/images/stickers/lipstick-coffee-lid.png",
    stickerClass: "right-3 bottom-5 w-28 -rotate-12",
  },
  {
    id: "anime",
    heading: "Bangkok, Day One!",
    text: "The heron, the brass 9, the coffee lid... a perfect first episode!",
    name: "Anime",
    blurb: "Manga panels, speed lines and big feelings.",
    page:
      "bg-white text-black [background-image:repeating-conic-gradient(from_0deg_at_50%_45%,rgba(0,0,0,0.06)_0deg_2deg,transparent_2deg_10deg)]",
    title: "font-comic text-4xl tracking-wide",
    caption: "font-comic text-xl tracking-wide",
    frame: "border-4 border-black bg-white -rotate-1",
    tag: "bg-[#ffd23f] border-2 border-black font-comic tracking-wide",
    tagText: "Episode 1",
    photo: "/images/story/bangkok-5.jpg",
    sticker: "/images/stickers/bronze-pig.png",
    stickerClass: "right-3 bottom-3 w-28",
    extra: (
      <span className="absolute right-6 top-20 rounded-[50%] border-2 border-black bg-white px-3 py-1 font-comic text-sm">
        Nyaa!
      </span>
    ),
  },
  {
    id: "party",
    heading: "Night market!!",
    text: "Noodles, neon, one more round of mango sticky rice. Who's still up?",
    name: "Party animal",
    blurb: "Neon, glitter and the night market at midnight.",
    page: "bg-gradient-to-br from-[#2b0a57] via-[#6a1b9a] to-[#ff2e88] text-white",
    title: "font-party text-3xl text-[#fff36b] drop-shadow-[0_0_12px_rgba(255,243,107,0.7)]",
    caption: "font-sans text-base font-semibold",
    frame: "rounded-xl p-1 bg-gradient-to-r from-[#00f0ff] to-[#fff36b] rotate-2 shadow-[0_0_30px_rgba(0,240,255,0.5)]",
    tag: "bg-white/20 backdrop-blur font-party text-[11px]",
    tagText: "Night market",
    photo: "/images/story/bangkok-1.jpg",
    sticker: "/images/stickers/brass-9.png",
    stickerClass: "right-5 bottom-5 w-14 -rotate-12 drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]",
  },
];

export default function StyleGallery() {
  const [active, setActive] = useState(STYLES[0].id);
  const style = STYLES.find((s) => s.id === active) ?? STYLES[0];

  return (
    <section id="styles" className="bg-cream/60">
    <div className="mx-auto max-w-6xl px-6 py-24">
      <p className="font-hand text-2xl text-accent">not just vintage</p>
      <h2 className="mt-1 font-serif text-4xl tracking-tight sm:text-5xl">
        One trip, your style
      </h2>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Most scrapbooks look the same: flowers, torn paper, sepia. Sojournal is for every taste.
        Pick a style and see the same Bangkok page turn into something else.
      </p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[280px_1fr]">
        <div role="tablist" aria-label="Journal styles" className="flex gap-2 overflow-x-auto lg:flex-col">
          {STYLES.map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={s.id === active}
              onClick={() => setActive(s.id)}
              className={`shrink-0 rounded-xl border px-4 py-3 text-left transition ${
                s.id === active
                  ? "border-navy bg-navy text-paper shadow-lg"
                  : "border-ink/15 bg-white/70 hover:border-accent/50"
              }`}
            >
              <span className="block font-medium">{s.name}</span>
              <span
                className={`hidden text-sm lg:block ${s.id === active ? "text-paper/70" : "text-muted"}`}
              >
                {s.blurb}
              </span>
            </button>
          ))}
        </div>

        <div className="relative min-h-[460px]" role="tabpanel" aria-label={`${style.name} preview`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={style.id}
              initial={{ opacity: 0, rotateX: -8, y: 16 }}
              animate={{ opacity: 1, rotateX: 0, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
              className={`relative mx-auto h-[460px] max-w-xl overflow-hidden rounded-2xl p-8 shadow-2xl ${style.page}`}
            >
              <div className="flex items-start justify-between gap-4">
                <h3 className={style.title}>{style.heading}</h3>
                <span className={`shrink-0 rounded px-2 py-1 text-xs ${style.tag}`}>
                  {style.tagText}
                </span>
              </div>
              {style.extra}
              <motion.div
                initial={{ clipPath: "inset(0 100% 0 0)" }}
                animate={{ clipPath: "inset(0 0% 0 0)" }}
                transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
                className={`mt-6 w-[62%] ${style.frame}`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <Image
                    src={style.photo}
                    alt="A photo from the Bangkok trip"
                    fill
                    sizes="(max-width: 768px) 60vw, 360px"
                    className="object-cover"
                  />
                </div>
              </motion.div>
              <p className={`mt-6 max-w-[60%] ${style.caption}`}>
                {style.text}
              </p>
              <motion.div
                initial={{ scale: 0, rotate: -40, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ delay: 0.3, type: "spring", stiffness: 260, damping: 14 }}
                className={`absolute ${style.stickerClass}`}
              >
                <Image
                  src={style.sticker}
                  alt=""
                  width={240}
                  height={240}
                  className="h-auto w-full"
                />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
    </section>
  );
}
