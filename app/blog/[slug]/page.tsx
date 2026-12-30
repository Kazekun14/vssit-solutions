import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "../../top-navigation-link";
import { allArticles } from "@/lib/blog";
import { publicArticles } from "@/lib/editorial";
import { ShareButtons } from "../_components/share-buttons";
import { RelatedArticles } from "../_components/related-articles";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return allArticles.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const posts = await publicArticles();
  const article = posts.find(post => post.slug === slug);
  if (!article) notFound();

  return {
    title: article.title,
    description: article.description,
    openGraph: {
      title: `${article.title} | VisualSec`,
      description: article.description,
      type: "article",
      images: [
        {
          url: article.image,
          alt: article.imageAlt,
        },
      ],
    },
  };
}

export default function BlogArticlePage({ params }: Props) {
  return (
    <main className="flex-1 px-5 py-10 sm:px-8 sm:py-14">
      <Suspense
        fallback={
          <div className="mx-auto max-w-[820px] space-y-6">
            <div className="h-6 w-32 animate-pulse rounded bg-[#e1eaf3]" />
            <div className="h-12 w-3/4 animate-pulse rounded bg-[#e1eaf3]" />
            <div className="aspect-[16/9] w-full animate-pulse rounded-2xl bg-[#e8eff6]" />
          </div>
        }
      >
        <BlogArticleContent params={params} />
      </Suspense>
    </main>
  );
}

async function BlogArticleContent({ params }: Props) {
  const { slug } = await params;
  const posts = await publicArticles();
  const article = posts.find(post => post.slug === slug);
  if (!article) notFound();

  const related = posts.filter(post => post.slug !== slug).sort((a,b) => Number(b.category === article.category) - Number(a.category === article.category)).slice(0,3);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.description,
    articleSection: article.category,
    image: article.image,
    publisher: {
      "@type": "Organization",
      name: "VisualSec",
    },
    ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
    ...(article.author
      ? { author: { "@type": "Person", name: article.author } }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />

      <div className="mx-auto max-w-[1120px]">
        <article className="mx-auto max-w-[820px]">
          <nav aria-label="Breadcrumb" className="mb-8">
            <Link
              href="/blog"
              className="inline-flex min-h-10 items-center gap-2 rounded-md text-sm font-semibold text-[#245e91] transition-colors hover:text-[#00234b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="M19 12H5m6-6-6 6 6 6" />
              </svg>
              <span>Back to Blog</span>
            </Link>
          </nav>

          <header>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#245e91]">
              <span>{article.displayCategory}</span>
              {article.publishedAt && (
                <>
                  <span aria-hidden="true" className="text-[#bdcfe1]">
                    &middot;
                  </span>
                  <time
                    dateTime={article.publishedAt}
                    className="font-medium normal-case tracking-normal text-[#526477]"
                  >
                    {article.publishedAt}
                  </time>
                </>
              )}
              {article.author && (
                <>
                  <span aria-hidden="true" className="text-[#bdcfe1]">
                    &middot;
                  </span>
                  <span className="font-medium normal-case tracking-normal text-[#526477]">
                    {article.author}
                  </span>
                </>
              )}
            </div>

            <h1 className="mt-4 text-[clamp(2rem,4vw,3.125rem)] font-semibold leading-[1.12] tracking-[-0.035em] text-[#00234b] [text-wrap:balance]">
              {article.title}
            </h1>
          </header>

          <figure className="mt-8 overflow-hidden rounded-2xl border border-[#dce6f0] bg-white shadow-[0_12px_36px_-24px_rgba(0,35,75,0.22)]">
            <div className="relative aspect-[16/9] w-full bg-[#f4f8fc]">
              <Image
                src={article.image}
                alt={article.imageAlt}
                fill
                priority
                sizes="(min-width: 900px) 820px, 100vw"
                className={
                  article.imageFit === "cover"
                    ? "object-cover"
                    : "object-contain p-6 sm:p-10"
                }
              />
            </div>
          </figure>

          <div className="mt-8 space-y-6 rounded-2xl border border-[#dce6f0] bg-white/95 p-6 text-base leading-8 text-[#36495c] shadow-sm sm:p-10 sm:text-[1.0625rem] sm:leading-9">
            {article.body.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}

            {article.relatedProductHref && article.relatedProductLabel && (
              <div className="border-t border-[#edf2f7] pt-6">
                <Link
                  href={article.relatedProductHref}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#00234b] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#154775] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592]"
                >
                  <span>{article.relatedProductLabel}</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4"
                  >
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </Link>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#dfe7ef] pt-6">
            <ShareButtons title={article.title} label="Share Article" />
            <Link
              href="/contact-us"
              className="text-sm font-semibold text-[#245e91] underline decoration-[#bdcfe1] underline-offset-4 hover:text-[#00234b]"
            >
              Talk to our team
            </Link>
          </div>
        </article>

        <RelatedArticles articles={related} />
      </div>
    </>
  );
}
