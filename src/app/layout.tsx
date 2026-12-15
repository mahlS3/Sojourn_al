import type { Metadata } from "next";
import {
  Bangers,
  Bungee,
  Caveat,
  Fraunces,
  Instrument_Serif,
  Inter,
  Permanent_Marker,
  Special_Elite,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Suspense } from "react";
import HideOnApp from "@/components/HideOnApp";
import SiteHeader from "@/components/SiteHeader";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });
// The sojourn(al) wordmark.
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});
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
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: travel journal & free printable scrapbook pages`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    title: `${SITE_NAME}: ${SITE_TAGLINE.toLowerCase()}`,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, "max-image-preview": "large" },
  // Google Search Console's verification code for sojournal-six.vercel.app (public by design).
  // GOOGLE_SITE_VERIFICATION in Vercel overrides it, e.g. for a custom domain.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || "9DPbk4e_De_CfrYDIH_AfW4FFlwAr1oc1HIM87I3sGc" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fonts = [inter, fraunces, instrumentSerif, caveat, specialElite, permanentMarker, bangers, bungee]
    .map((f) => f.variable)
    .join(" ");
  return (
    <html lang="en" className={`${fonts} h-full antialiased`}>
      <body className="grain min-h-full overflow-x-clip font-sans">
        <Suspense fallback={null}>
          <HideOnApp>
            <SiteHeader />
          </HideOnApp>
        </Suspense>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
