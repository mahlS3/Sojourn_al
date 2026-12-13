import type { Metadata } from "next";
import { Fraunces, Caveat, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display" });
const hand = Caveat({ subsets: ["latin"], variable: "--font-hand" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Sojournal — scrapbook your journeys, your way",
  description: "Sojournal is a travel scrapbook for every taste: vintage, emo, anime, party, minimalist and more. Free templates inside.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${hand.variable} ${sans.variable}`}>
      <body className="grain antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
