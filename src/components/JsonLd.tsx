import { jsonLd } from "@/lib/site";

/** Structured data that helps Google show Sojournal as a site, a brand and its free downloads. */
export default function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />;
}
