"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "../../top-navigation-link";
import {
  BLOG_CATEGORIES,
  type BlogArticle,
  type BlogFilterCategory,
  type NewsletterIssue,
} from "@/lib/blog";

interface BlogPageClientProps {
  articles: readonly BlogArticle[];
  newsletters: readonly NewsletterIssue[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "VS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function BlogPageClient({
  articles,
  newsletters,
}: BlogPageClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<BlogFilterCategory>("All Articles");

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategory !== "All Articles";

  const isNewslettersTab = selectedCategory === "Newsletters";

  const filteredNewsletters = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return newsletters;
    return newsletters.filter((issue) => {
      const haystack = [
        issue.issueNumber,
        issue.date,
        issue.title,
        issue.subtitle,
        ...issue.topics.map((t) => t.label),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [newsletters, searchQuery]);

  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return articles.filter((article) => {
      if (selectedCategory !== "All Articles") {
        if (selectedCategory === "Newsletters") {
          if (!article.newsletterIssue) return false;
        } else {
          const matchesCategory =
            article.category === selectedCategory ||
            article.displayCategory.toLowerCase() ===
              selectedCategory.toLowerCase();
          if (!matchesCategory) return false;
        }
      }

      if (!query) return true;

      const haystack = [
        article.title,
        article.description,
        article.category,
        article.displayCategory,
        article.author,
        article.authorPosition,
        article.authorCompany,
        article.newsletterIssue ?? "",
        ...article.keywords,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [articles, searchQuery, selectedCategory]);

  const showLeadStory =
    !hasActiveFilters && !isNewslettersTab && filteredArticles.length > 0;
  const leadArticle = showLeadStory ? filteredArticles[0] : null;
  const gridArticles = showLeadStory
    ? filteredArticles.slice(1)
    : filteredArticles;

  function resetFilters() {
    setSearchQuery("");
    setSelectedCategory("All Articles");
  }

  function renderNewsletterCard(issue: NewsletterIssue) {
    return (
      <article
        key={issue.id}
        className="grid grid-cols-1 overflow-hidden rounded-md border border-black/10 bg-white lg:grid-cols-12"
      >
        {/* Left: Editorial Newsletter Cover Preview */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-[#081b30] p-7 text-white sm:p-9 lg:col-span-5">
          {/* Subtle architectural grid lines */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 360"
            fill="none"
            className="pointer-events-none absolute -right-12 -top-12 size-[260px] opacity-25"
          >
            <circle cx="180" cy="180" r="140" stroke="#38bdf8" strokeWidth="1" />
            <circle cx="180" cy="180" r="95" stroke="#38bdf8" strokeWidth="1" />
            <path
              d="M70 110 L210 75 L290 165 L235 270 L110 245 Z"
              stroke="#38bdf8"
              strokeWidth="1.2"
            />
            <circle cx="70" cy="110" r="4" fill="#38bdf8" />
            <circle cx="210" cy="75" r="4" fill="#38bdf8" />
            <circle cx="290" cy="165" r="4" fill="#38bdf8" />
            <circle cx="235" cy="270" r="4" fill="#38bdf8" />
            <circle cx="110" cy="245" r="4" fill="#38bdf8" />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">
            <span>VisualSec Newsletter</span>
            <span>
              {issue.issueNumber} &middot; {issue.date}
            </span>
          </div>

          <div className="relative z-10 my-8">
            <h3 className="text-2xl font-bold leading-tight tracking-[-0.02em] text-white sm:text-[28px]">
              Building Networks.
              <br />
              Building Systems.
              <br />
              <span className="text-[#38bdf8]">Building People.</span>
            </h3>
            <p className="mt-3 text-xs font-medium text-slate-300">
              {issue.pages}-page PDF publication &middot; visualsec.solutions
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/15 pt-4 text-[11px] font-medium text-slate-300">
            {issue.topics.map((topic) => (
              <span key={topic.number}>
                <strong className="text-[#38bdf8]">{topic.number}</strong>{" "}
                {topic.label}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Issue Summary, PDF Actions & Individual Web Articles */}
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#526477]">
              <span className="rounded bg-[#EEF4FC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0064e0]">
                Newsletter PDF
              </span>
              <span>{issue.issueNumber}</span>
              <span aria-hidden="true" className="text-black/25">
                &middot;
              </span>
              <span>{issue.date}</span>
              <span aria-hidden="true" className="text-black/25">
                &middot;
              </span>
              <span>{issue.pages} pages</span>
            </div>

            <h3 className="mt-3 text-[22px] font-semibold leading-[30px] tracking-[-0.02em] text-[#333333] sm:text-[24px]">
              {issue.title}
            </h3>
            <p className="mt-2.5 text-sm leading-6 text-[#526477] sm:text-[15px] sm:leading-7">
              {issue.subtitle}
            </p>

            {/* In This Issue — Direct Links to Individual Web Articles */}
            <div className="mt-6 border-t border-black/[0.08] pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#526477]">
                Read individual stories from {issue.issueNumber}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {issue.topics.map((topic) => (
                  <Link
                    key={topic.slug}
                    href={`/blog/${topic.slug}`}
                    className="group flex items-center justify-between gap-2 rounded border border-black/10 bg-[#F7F9FC] px-3.5 py-2.5 text-xs font-semibold text-[#333333] transition-colors hover:border-[#0064e0]/45 hover:bg-white hover:text-[#0064e0]"
                  >
                    <span className="truncate">
                      <span className="mr-2 text-[#0064e0]">
                        {topic.number}
                      </span>
                      {topic.label}
                    </span>
                    <svg
                      className="size-3.5 shrink-0 text-[#526477] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0064e0]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12h14m-6-6 6 6-6 6" />
                    </svg>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Direct PDF View & Download Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-black/[0.08] pt-5">
            <a
              href={issue.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded bg-[#0064e0] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
            >
              <svg
                className="size-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              View Full PDF
            </a>
            <a
              href={issue.pdfUrl}
              download={issue.downloadFilename}
              className="inline-flex h-10 items-center gap-2 rounded border border-[#333333]/25 bg-white px-5 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]"
            >
              <svg
                className="size-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </svg>
              Download PDF
            </a>
          </div>
        </div>
      </article>
    );
  }

  return (
    <main className="flex-1 bg-white">
      {/* Zocdoc Tech Blog–Inspired #EEF4FC Editorial Hero */}
      <section
        aria-labelledby="blog-hero-heading"
        className="relative flex min-h-[300px] w-full items-center overflow-hidden bg-[#EEF4FC] py-16 sm:min-h-[340px] sm:py-20 lg:min-h-[380px] lg:py-24"
      >
        {/* Left Bold Flat Geometric Composition */}
        <svg
          aria-hidden="true"
          viewBox="0 0 480 380"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="pointer-events-none absolute -left-6 top-0 hidden h-full w-[320px] select-none md:block lg:left-0 lg:w-[440px] xl:w-[500px]"
        >
          {/* Large deep primary blue rounded form framing the left side cleanly */}
          <rect
            x="-42"
            y="26"
            width="210"
            height="240"
            rx="84"
            transform="rotate(-12 63 146)"
            fill="#0064e0"
          />
          {/* Large tilted sky-cyan rounded plus/cross */}
          <g transform="rotate(-24 295 142)">
            <rect
              x="251"
              y="18"
              width="88"
              height="248"
              rx="24"
              fill="#7dd3fc"
            />
            <rect
              x="171"
              y="98"
              width="248"
              height="88"
              rx="24"
              fill="#7dd3fc"
            />
          </g>
          {/* Large warm coral starburst peeking from bottom-left */}
          <g transform="translate(0, 6)">
            <rect
              x="26"
              y="224"
              width="178"
              height="178"
              rx="34"
              transform="rotate(18 115 313)"
              fill="#ff7a45"
            />
            <rect
              x="26"
              y="224"
              width="178"
              height="178"
              rx="34"
              transform="rotate(63 115 313)"
              fill="#ff7a45"
            />
          </g>
        </svg>

        {/* Right Bold Flat Geometric Composition + Clean Tilted VisualSec Logo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[340px] select-none md:block lg:w-[460px] xl:w-[520px]"
        >
          <svg
            viewBox="0 0 500 380"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full"
          >
            {/* Large mint-teal organic cloud cluster at bottom-left of right side */}
            <circle cx="96" cy="330" r="66" fill="#34c79b" />
            <circle cx="164" cy="296" r="78" fill="#34c79b" />
            <circle cx="232" cy="340" r="68" fill="#34c79b" />

            {/* Large golden-amber tilted rounded square at bottom-right corner */}
            <rect
              x="324"
              y="236"
              width="196"
              height="196"
              rx="32"
              transform="rotate(22 422 334)"
              fill="#fbbf24"
            />
          </svg>

          {/* Clean Tilted VisualSec Logo */}
          <div className="absolute right-10 top-[42%] flex w-[136px] -translate-y-1/2 rotate-[12deg] items-center justify-center lg:right-16 lg:w-[172px] xl:right-20 xl:w-[188px]">
            <Image
              src="/vssit-solutions-logo.svg"
              alt=""
              width={184}
              height={184}
              priority
              className="h-auto w-full object-contain drop-shadow-[0_6px_18px_rgba(0,35,75,0.12)]"
            />
          </div>
        </div>

        {/* Centered Heading, Subheading, Search Bar & Categories */}
        <div className="relative z-10 mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="mx-auto max-w-[780px] text-center">
            <h1
              id="blog-hero-heading"
              className="text-[28px] font-semibold leading-[36px] tracking-[-0.02em] text-[#333333] sm:text-[34px] sm:leading-[44px] lg:text-[38px] lg:leading-[48px] [text-wrap:balance]"
            >
              Insights, Engineering &amp; Company Updates
            </h1>
            <p className="mx-auto mt-2.5 max-w-[600px] text-sm font-medium leading-6 text-[#333333]/80 sm:text-base sm:leading-[26px]">
              Explore technical guides, product releases, network architecture
              notes, and stories reshaping ISP infrastructure across the
              Philippines.
            </p>

            {/* Zocdoc-Style White Segmented Search & Category Bar */}
            <div
              role="search"
              aria-label="Blog search and category filter"
              className="mt-7 rounded-md bg-white p-2 text-left shadow-[0_2px_12px_rgba(0,35,75,0.08)] sm:p-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-stretch">
                {/* Segment 1: Search */}
                <div className="relative flex flex-1 flex-col justify-center border-b border-black/10 px-3.5 py-2 sm:border-b-0 sm:border-r">
                  <label
                    htmlFor="blog-search-input"
                    className="block text-[11px] font-semibold leading-4 text-[#526477]"
                  >
                    Search
                  </label>
                  <div className="relative mt-0.5 flex h-6 items-center">
                    <input
                      id="blog-search-input"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Articles, topics, authors, or keywords"
                      className="h-6 w-full bg-transparent pr-7 text-sm font-medium leading-6 text-[#333333] placeholder:text-[#333333]/45 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear search"
                        className="absolute right-0 inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-[#333333]/60 hover:bg-black/5 hover:text-[#333333]"
                      >
                        <svg
                          className="size-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Segment 2: Category */}
                <div className="flex flex-col justify-center px-3.5 py-2 sm:w-[240px]">
                  <label
                    htmlFor="blog-category-select"
                    className="block text-[11px] font-semibold leading-4 text-[#526477]"
                  >
                    Category
                  </label>
                  <div className="relative mt-0.5 flex h-6 items-center">
                    <select
                      id="blog-category-select"
                      value={selectedCategory}
                      onChange={(e) =>
                        setSelectedCategory(
                          e.target.value as BlogFilterCategory
                        )
                      }
                      className="h-6 w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-medium leading-6 text-[#333333] focus:outline-none"
                    >
                      {BLOG_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                    <svg
                      className="pointer-events-none absolute right-0 size-4 text-[#526477]"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Synchronized Category Pills */}
            <div
              role="tablist"
              aria-label="Blog categories"
              className="mt-4 flex flex-wrap items-center justify-center gap-2"
            >
              {BLOG_CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(category)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] ${
                      active
                        ? "bg-[#0064e0] text-white"
                        : "border border-black/10 bg-white/90 text-[#333333] hover:border-[#0064e0]/40 hover:bg-white hover:text-[#0064e0]"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Crisp White Latest Stories Section (Zocdoc Tech Blog Inspired) */}
      <section
        aria-labelledby="latest-stories-heading"
        className="w-full bg-white py-12 md:py-16 lg:py-20"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          {/* Section Header */}
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3 border-b border-black/[0.08] pb-4">
            <div>
              <h2
                id="latest-stories-heading"
                className="text-xs font-bold uppercase tracking-[0.16em] text-[#333333] sm:text-sm"
              >
                {selectedCategory === "All Articles"
                  ? "Latest Stories"
                  : selectedCategory}
              </h2>
              <p className="mt-1 text-sm text-[#526477]">
                Technical deep dives, product announcements, and ISP engineering
                playbooks.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold text-[#526477]">
                {filteredArticles.length}{" "}
                {filteredArticles.length === 1 ? "article" : "articles"}
              </span>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cursor-pointer text-xs font-semibold text-[#0064e0] underline underline-offset-4 hover:text-[#0052b8]"
                >
                  Reset filters
                </button>
              ) : null}
            </div>
          </div>

          {isNewslettersTab ? (
            <div className="space-y-12">
              {filteredNewsletters.length > 0 ? (
                <div className="space-y-6">
                  {filteredNewsletters.map((issue) =>
                    renderNewsletterCard(issue)
                  )}
                </div>
              ) : null}

              {filteredArticles.length > 0 ? (
                <div>
                  <h3 className="mb-5 text-xs font-bold uppercase tracking-[0.16em] text-[#526477]">
                    Featured Web Articles from Issue 001
                  </h3>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredArticles.map((article) => (
                      <article
                        key={article.id}
                        className="group flex flex-col overflow-hidden rounded-md border border-black/10 bg-white transition-colors duration-150 hover:border-[#0064e0]/45"
                      >
                        <Link
                          href={`/blog/${article.slug}`}
                          className="flex flex-1 flex-col focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0064e0]"
                        >
                          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EEF4FC]">
                            <Image
                              src={article.image}
                              alt={article.imageAlt}
                              fill
                              sizes="(min-width: 1280px) 460px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                              className={
                                article.imageFit === "contain"
                                  ? "object-contain p-5 transition-transform duration-300 group-hover:scale-[1.03]"
                                  : "object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              }
                            />
                          </div>
                          <div className="flex flex-1 flex-col p-5 sm:p-6">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#526477]">
                              <span className="rounded bg-[#EEF4FC] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0064e0]">
                                {article.displayCategory}
                              </span>
                              <span>{article.publishedAt}</span>
                              {article.readTime ? (
                                <>
                                  <span
                                    aria-hidden="true"
                                    className="text-black/25"
                                  >
                                    &middot;
                                  </span>
                                  <span>{article.readTime}</span>
                                </>
                              ) : null}
                            </div>
                            <h3 className="mt-3 text-[17px] font-semibold leading-6 tracking-[-0.015em] text-[#333333] transition-colors group-hover:text-[#0064e0]">
                              {article.title}
                            </h3>
                            <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#526477]">
                              {article.description}
                            </p>
                            <div className="mt-auto pt-5">
                              <div className="flex items-center gap-3 border-t border-black/[0.07] pt-4">
                                <span
                                  aria-hidden="true"
                                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#EEF4FC] text-[11px] font-bold text-[#0064e0]"
                                >
                                  {getInitials(article.author)}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-[13px] font-semibold leading-4 text-[#333333]">
                                    By {article.author}
                                  </p>
                                  <p className="mt-0.5 truncate text-[11.5px] font-medium leading-4 text-[#526477]">
                                    {article.authorPosition} &middot;{" "}
                                    {article.authorCompany}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Link>
                      </article>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : filteredArticles.length > 0 ? (
            <div className="space-y-10">
              {/* Lead Featured Story (Zocdoc Tech Blog Editorial Hero Card) */}
              {leadArticle ? (
                <Link
                  href={`/blog/${leadArticle.slug}`}
                  className="group grid grid-cols-1 overflow-hidden rounded-md border border-black/10 bg-white transition-colors duration-150 hover:border-[#0064e0]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] lg:grid-cols-12"
                >
                  {/* Lead Story Image */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EEF4FC] lg:col-span-6 lg:aspect-auto lg:min-h-[340px]">
                    <Image
                      src={leadArticle.image}
                      alt={leadArticle.imageAlt}
                      fill
                      priority
                      sizes="(min-width: 1280px) 720px, (min-width: 1024px) 50vw, 100vw"
                      className={
                        leadArticle.imageFit === "contain"
                          ? "object-contain p-6 transition-transform duration-300 group-hover:scale-[1.03]"
                          : "object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      }
                    />
                  </div>

                  {/* Lead Story Body */}
                  <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:p-10">
                    <div>
                      {/* Category, Date & Read Time */}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#526477]">
                        <span className="rounded bg-[#EEF4FC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0064e0]">
                          {leadArticle.displayCategory}
                        </span>
                        {leadArticle.newsletterIssue ? (
                          <span className="rounded border border-black/10 bg-[#F7F9FC] px-2 py-0.5 text-[11px] font-semibold text-[#333333]">
                            {leadArticle.newsletterIssue}
                          </span>
                        ) : null}
                        <span>{leadArticle.publishedAt}</span>
                        {leadArticle.readTime ? (
                          <>
                            <span aria-hidden="true" className="text-black/25">
                              &middot;
                            </span>
                            <span>{leadArticle.readTime}</span>
                          </>
                        ) : null}
                      </div>

                      <h3 className="mt-4 text-[22px] font-semibold leading-[30px] tracking-[-0.02em] text-[#333333] transition-colors group-hover:text-[#0064e0] sm:text-[26px] sm:leading-[34px]">
                        {leadArticle.title}
                      </h3>

                      <p className="mt-3 text-sm leading-6 text-[#526477] sm:text-[15px] sm:leading-7">
                        {leadArticle.description}
                      </p>
                    </div>

                    {/* Author Name, Position & Company */}
                    <div className="mt-6 flex items-center gap-3.5 border-t border-black/[0.08] pt-5">
                      <span
                        aria-hidden="true"
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#EEF4FC] text-xs font-bold text-[#0064e0]"
                      >
                        {getInitials(leadArticle.author)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#333333]">
                          By {leadArticle.author}
                        </p>
                        <p className="truncate text-xs font-medium text-[#526477]">
                          {leadArticle.authorPosition} &middot;{" "}
                          {leadArticle.authorCompany}
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>
              ) : null}

              {/* Clean 3-Column Stories Grid */}
              {gridArticles.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {gridArticles.map((article) => (
                    <article
                      key={article.id}
                      className="group flex flex-col overflow-hidden rounded-md border border-black/10 bg-white transition-colors duration-150 hover:border-[#0064e0]/45"
                    >
                      <Link
                        href={`/blog/${article.slug}`}
                        className="flex flex-1 flex-col focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0064e0]"
                      >
                        {/* Article Image */}
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EEF4FC]">
                          <Image
                            src={article.image}
                            alt={article.imageAlt}
                            fill
                            sizes="(min-width: 1280px) 460px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                            className={
                              article.imageFit === "contain"
                                ? "object-contain p-5 transition-transform duration-300 group-hover:scale-[1.03]"
                                : "object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            }
                          />
                        </div>

                        {/* Article Content */}
                        <div className="flex flex-1 flex-col p-5 sm:p-6">
                          {/* Category & Date */}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#526477]">
                            <span className="rounded bg-[#EEF4FC] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0064e0]">
                              {article.displayCategory}
                            </span>
                            {article.newsletterIssue ? (
                              <span className="rounded border border-black/10 bg-[#F7F9FC] px-2 py-0.5 text-[11px] font-semibold text-[#333333]">
                                {article.newsletterIssue}
                              </span>
                            ) : null}
                            <span>{article.publishedAt}</span>
                            {article.readTime ? (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-black/25"
                                >
                                  &middot;
                                </span>
                                <span>{article.readTime}</span>
                              </>
                            ) : null}
                          </div>

                          {/* Title */}
                          <h3 className="mt-3 text-[17px] font-semibold leading-6 tracking-[-0.015em] text-[#333333] transition-colors group-hover:text-[#0064e0]">
                            {article.title}
                          </h3>

                          {/* Description */}
                          <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#526477]">
                            {article.description}
                          </p>

                          {/* Author Name, Position & Company */}
                          <div className="mt-auto pt-5">
                            <div className="flex items-center gap-3 border-t border-black/[0.07] pt-4">
                              <span
                                aria-hidden="true"
                                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#EEF4FC] text-[11px] font-bold text-[#0064e0]"
                              >
                                {getInitials(article.author)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold leading-4 text-[#333333]">
                                  By {article.author}
                                </p>
                                <p className="mt-0.5 truncate text-[11.5px] font-medium leading-4 text-[#526477]">
                                  {article.authorPosition} &middot;{" "}
                                  {article.authorCompany}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </article>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            /* Clean Empty State */
            <div className="rounded-md border border-black/10 bg-white px-6 py-14 text-center sm:px-10 sm:py-16">
              <div className="mx-auto max-w-[440px]">
                <div className="mx-auto flex size-12 items-center justify-center rounded border border-[#0064e0]/15 bg-[#EEF4FC] text-[#0064e0]">
                  <svg
                    className="size-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </div>
                <h3 className="mt-5 text-[19px] font-semibold leading-6 tracking-[-0.015em] text-[#333333]">
                  {searchQuery.trim()
                    ? `No articles found for "${searchQuery.trim()}"`
                    : "No matching articles yet"}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#526477]">
                  Try adjusting your search query or clearing your active
                  category filter.
                </p>
                {hasActiveFilters ? (
                  <div className="mt-6 flex justify-center">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex h-10 cursor-pointer items-center rounded bg-[#0064e0] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8]"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Dedicated Newsletter Editions Section (Shown on default All Articles view) */}
      {!hasActiveFilters && newsletters.length > 0 ? (
        <section
          aria-labelledby="newsletter-editions-heading"
          className="w-full bg-[#F7F9FC] py-14 md:py-16 lg:py-20"
        >
          <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3 border-b border-black/[0.08] pb-4">
              <div>
                <h2
                  id="newsletter-editions-heading"
                  className="text-xs font-bold uppercase tracking-[0.16em] text-[#333333] sm:text-sm"
                >
                  Newsletter Editions
                </h2>
                <p className="mt-1 text-sm text-[#526477]">
                  Read or download the complete VisualSec PDF publication, or jump
                  straight to individual stories.
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {newsletters.map((issue) => renderNewsletterCard(issue))}
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
