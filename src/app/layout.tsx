import type { Metadata } from "next";
import {
  Bangers,
  Bungee,
  Caveat,
  Fraunces,
  Inter,
  Permanent_Marker,
  Special_Elite,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });
// Style-gallery fonts: only used in small previews, so not preloaded.
const specialElite = Special_Elite({
  variable: "--font-special-elite",
  weight: "400",
  subsets: ["latin"],
  preload: false,
});
const permanentMarker = Permanent_Marker({
  variable: "--font-permanent-marker",
  weight: "400",
  subsets: ["latin"],
  preload: false,
});
const bangers = Bangers({
  variable: "--font-bangers",
  weight: "400",
  subsets: ["latin"],
  preload: false,
});
const bungee = Bungee({
  variable: "--font-bungee",
  weight: "400",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Sojournal · a travel journal for every taste",
  description:
    "Sojournal helps you keep the small moments of a trip, in the style that feels like you: vintage, minimalist, emo, anime, party and more.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fonts = [inter, fraunces, caveat, specialElite, permanentMarker, bangers, bungee]
    .map((f) => f.variable)
    .join(" ");
  return (
    <html lang="en" className={`${fonts} h-full antialiased`}>
      <body className="grain min-h-full overflow-x-clip font-sans">
        <SiteHeader />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
