import Image from "next/image";
import Link from "../../top-navigation-link";
import type { BlogArticle } from "@/lib/blog";

export function ArticleCard({ article }: { article: BlogArticle }) {
  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-[#dce6f0] bg-white/95 shadow-[0_6px_24px_-18px_rgba(0,35,75,0.18)] transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-[#b7cce0] hover:shadow-[0_18px_40px_-24px_rgba(0,35,75,0.28)] motion-reduce:transform-none motion-reduce:transition-none">
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#edf2f7] bg-[#f4f8fc]">
        <Image
          src={article.image}
          alt={article.imageAlt}
          fill
          sizes="(min-width: 1200px) 360px, (min-width: 768px) 46vw, 100vw"
          className={`${
            article.imageFit === "cover" ? "object-cover" : "object-contain p-5"
          } transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none`}
        />
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#245e91]">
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
        </div>

        <h3 className="mt-3 text-lg font-semibold leading-7 tracking-[-0.02em] text-[#00234b] transition-colors group-hover:text-[#1d5592] sm:text-[1.1875rem]">
          <Link
            href={`/blog/${article.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-[#1d5592]"
          >
            {article.title}
          </Link>
        </h3>

        <p className="mt-3 text-sm leading-7 text-[#526477]">
          {article.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#edf2f7] pt-4 text-sm">
          {article.author ? (
            <span className="text-xs font-medium text-[#526477]">
              {article.author}
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 font-semibold text-[#00234b] transition-colors group-hover:text-[#245e91]">
              <span>Read Article</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4 text-[#245e91] transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none"
              >
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </span>
          )}
          {article.author && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#00234b] transition-colors group-hover:text-[#245e91]">
              <span>Read Article</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4 text-[#245e91] transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none"
              >
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
