import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { DownloadSimpleIcon } from "@phosphor-icons/react/ssr";
import { getPost, posts, type Block } from "@/content/journal";
import { Inline } from "@/components/RichText";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import { SITE_NAME, SITE_URL } from "@/lib/site";


export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  const url = `/journal/${post.slug}`;
  return {
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      url,
      title: post.title,
      description: post.description,
      publishedTime: post.published,
      images: [{ url: post.cover, width: 1200, height: 630, alt: post.photoAlt }],
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description, images: [post.cover] },
  };
}

function BlockView({ b }: { b: Block }) {
  switch (b.type) {
    case "h2":
      return <h2 className="mt-12 font-serif text-3xl tracking-tight">{b.text}</h2>;
    case "p":
      return <p className="mt-5 text-lg leading-relaxed text-ink/85"><Inline text={b.text} /></p>;
    case "list": {
      const L = b.ordered ? "ol" : "ul";
      return (
        <L className={`mt-5 space-y-2 pl-6 text-lg leading-relaxed text-ink/85 ${b.ordered ? "list-decimal" : "list-disc"} marker:text-accent`}>
          {b.items.map((t) => <li key={t}><Inline text={t} /></li>)}
        </L>
      );
    }
    case "tip":
      return (
        <aside className="mt-8 -rotate-1 rounded-xl bg-cream/70 p-5 shadow-sm ring-1 ring-ink/10">
          <p className="font-hand text-xl text-accent">a note to self</p>
          <p className="mt-1 text-ink/85"><Inline text={b.text} /></p>
        </aside>
      );
    case "img":
      return (
        <figure className="mt-10">
          <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-xl bg-cream shadow-lg ring-1 ring-ink/10">
            <Image src={b.src} alt={b.alt} fill sizes="(max-width: 768px) 100vw, 680px" className="object-cover" />
          </div>
          {b.caption && <figcaption className="mt-3 text-center font-hand text-xl text-muted">{b.caption}</figcaption>}
        </figure>
      );
  }
}

export default async function PostPage({ params }: PageProps<"/journal/[slug]">) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const url = `${SITE_URL}/journal/${post.slug}`;
  const more = posts.filter((p) => p.slug !== post.slug).slice(0, 3);

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        headline: post.title,
        description: post.description,
        image: [`${SITE_URL}${post.cover}`, `${SITE_URL}${post.photo}`],
        datePublished: post.published,
        dateModified: post.published,
        keywords: post.keywords.join(", "),
        articleSection: post.category,
        mainEntityOfPage: url,
        author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        publisher: { "@id": `${SITE_URL}/#organization` },
        isPartOf: { "@id": `${SITE_URL}/journal#blog` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Journal", item: `${SITE_URL}/journal` },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <main className="pb-24 pt-24">
        <article className="mx-auto max-w-[680px] px-6">
          <nav aria-label="Breadcrumb" className="text-sm text-muted">
            <Link href="/" className="hover:text-ink">Sojournal</Link> <span aria-hidden>/</span>{" "}
            <Link href="/journal" className="hover:text-ink">Journal</Link>
          </nav>
          <p className="mt-6 font-hand text-2xl text-accent">{post.kicker}</p>
          <h1 className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl">{post.title}</h1>
          <p className="mt-4 text-sm text-muted">
            <time dateTime={post.published}>{format(new Date(post.published), "d MMMM yyyy")}</time> · {post.minutes} min read · {post.category}
          </p>
          <div className="relative mt-8 aspect-[4/3] w-full overflow-hidden rounded-2xl bg-cream shadow-xl ring-1 ring-ink/10">
            <Image src={post.photo} alt={post.photoAlt} fill priority sizes="(max-width: 768px) 100vw, 680px" className="object-cover" />
          </div>
          {post.body.map((b, i) => <BlockView key={i} b={b} />)}

          <div className="mt-14 rounded-2xl bg-navy p-7 text-cream">
            <p className="font-hand text-2xl text-[#F0A091]">free, forever</p>
            <p className="mt-1 font-serif text-2xl">Print a page and start yours</p>
            <p className="mt-2 text-cream/75">Day pages, trip reviews, sticker packs, and matcha, nightlife and nature sets. No sign-up.</p>
            <Link href="/templates" className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-cream transition hover:bg-[#642521]">
              <DownloadSimpleIcon weight="bold" className="size-5" aria-hidden /> Get the free templates
            </Link>
          </div>
        </article>

        <section aria-labelledby="more" className="mx-auto mt-20 max-w-5xl px-6">
          <h2 id="more" className="font-serif text-3xl tracking-tight">Keep reading</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {more.map((p) => (
              <Link key={p.slug} href={`/journal/${p.slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-cream ring-1 ring-ink/10">
                  <Image src={p.photo} alt={p.photoAlt} fill sizes="(max-width: 640px) 100vw, 320px" className="object-cover transition duration-500 group-hover:scale-105" />
                </div>
                <p className="mt-3 text-xs uppercase tracking-wider text-muted">{p.category}</p>
                <p className="mt-1 font-serif text-xl leading-snug group-hover:text-accent">{p.title}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
      <JsonLd data={structured} />
    </>
  );
}
