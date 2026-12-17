"use client";

import { useState } from "react";
import Link from "../top-navigation-link";

export type FAQItem = {
  id: string;
  category: string;
  question: string;
  answer: string;
  href?: string;
  label?: string;
};

export function FAQsBrowser({
  items,
  categories,
}: {
  items: readonly FAQItem[];
  categories: readonly string[];
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    const matchesCategory =
      selectedCategory === "All" || item.category === selectedCategory;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return `${item.question} ${item.answer} ${item.category}`
      .toLowerCase()
      .includes(normalizedQuery);
  });

  const isFiltered = selectedCategory !== "All" || normalizedQuery.length > 0;

  function resetFilters() {
    setQuery("");
    setSelectedCategory("All");
  }

  return (
    <div>
      {/* Clean #EEF4FC Editorial Hero with Segmented Search & Category Bar */}
      <header
        aria-labelledby="faqs-hero-heading"
        className="relative w-full overflow-hidden bg-[#EEF4FC] pb-12 pt-12 md:pb-14 md:pt-16"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Heading, Subheading & Search Bar */}
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
                Support Center &middot; FAQs
              </p>
              <h1
                id="faqs-hero-heading"
                className="mt-3 text-[28px] font-semibold leading-[36px] tracking-[-0.02em] text-[#333333] sm:text-[36px] sm:leading-[46px] lg:text-[42px] lg:leading-[52px] [text-wrap:balance]"
              >
                Frequently asked questions
              </h1>
              <p className="mt-3.5 max-w-[580px] text-sm font-medium leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
                Search by keyword or browse by topic to find quick answers about
                VisualSec software platforms, consultancy, and licensing.
              </p>

              {/* Zocdoc-Style White Segmented Search & Category Bar */}
              <div
                role="search"
                aria-label="Search frequently asked questions"
                className="mt-7 rounded-md bg-white p-2 shadow-[0_2px_12px_rgba(0,35,75,0.08)] sm:p-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-stretch">
                  {/* Segment 1: Search */}
                  <div className="relative flex flex-1 flex-col justify-center border-b border-black/10 px-3.5 py-2 sm:border-b-0 sm:border-r">
                    <label
                      htmlFor="faqs-search"
                      className="block text-[11px] font-semibold leading-4 text-[#526477]"
                    >
                      Search
                    </label>
                    <div className="relative mt-0.5 flex h-6 items-center">
                      <input
                        id="faqs-search"
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Escape" && query) {
                            setQuery("");
                          }
                        }}
                        placeholder="Questions, products, licensing, or support"
                        className="h-6 w-full bg-transparent pr-7 text-sm font-medium leading-6 text-[#333333] placeholder:text-[#333333]/45 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
                      />
                      {query ? (
                        <button
                          type="button"
                          onClick={() => setQuery("")}
                          aria-label="Clear search"
                          className="absolute right-0 inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-[#333333]/60 hover:bg-black/5 hover:text-[#333333]"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            className="size-3.5"
                          >
                            <path d="M18 6 6 18M6 6l12 12" />
                          </svg>
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* Segment 2: Category */}
                  <div className="flex flex-col justify-center px-3.5 py-2 sm:w-[220px]">
                    <label
                      htmlFor="faqs-category-select"
                      className="block text-[11px] font-semibold leading-4 text-[#526477]"
                    >
                      Topic
                    </label>
                    <div className="relative mt-0.5 flex h-6 items-center">
                      <select
                        id="faqs-category-select"
                        value={selectedCategory}
                        onChange={(event) =>
                          setSelectedCategory(event.target.value)
                        }
                        className="h-6 w-full cursor-pointer appearance-none bg-transparent pr-6 text-sm font-medium leading-6 text-[#333333] focus:outline-none"
                      >
                        <option value="All">All Topics ({items.length})</option>
                        {categories.map((category) => (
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

              {/* Mobile/Tablet Category Pills */}
              <div
                role="group"
                aria-label="Filter FAQs by topic"
                className="mt-4 flex flex-wrap items-center gap-2 lg:hidden"
              >
                {["All", ...categories].map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={active}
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

            {/* Right: Editorial Outlined Flat Vector Help & Knowledge Illustration */}
            <div
              aria-hidden="true"
              className="hidden items-center justify-end lg:col-span-5 lg:flex"
            >
              <svg
                className="h-auto w-full max-w-[400px] select-none"
                viewBox="0 0 400 250"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Soft Geometric Backdrop Shapes */}
                <rect
                  x="34"
                  y="24"
                  width="318"
                  height="192"
                  rx="18"
                  fill="#d6e5f3"
                />
                <circle cx="356" cy="46" r="24" fill="#94c3ff" />
                <rect
                  x="14"
                  y="170"
                  width="48"
                  height="48"
                  rx="12"
                  transform="rotate(-14 38 194)"
                  fill="#0064e0"
                />
                <circle cx="344" cy="206" r="15" fill="#34c79b" />

                {/* Main Knowledge Base / Accordion Card */}
                <rect
                  x="56"
                  y="40"
                  width="228"
                  height="156"
                  rx="12"
                  fill="#FFFFFF"
                  stroke="#333333"
                  strokeWidth="2"
                />
                <line
                  x1="56"
                  y1="66"
                  x2="284"
                  y2="66"
                  stroke="#333333"
                  strokeWidth="1.75"
                />
                <circle cx="72" cy="53" r="3" fill="#0064e0" />
                <circle cx="83" cy="53" r="3" fill="#94c3ff" />
                <circle
                  cx="94"
                  cy="53"
                  r="3"
                  fill="#EEF4FC"
                  stroke="#333333"
                  strokeWidth="1.2"
                />

                {/* Accordion Row 1 (Expanded) */}
                <rect
                  x="72"
                  y="80"
                  width="196"
                  height="46"
                  rx="8"
                  fill="#EEF4FC"
                  stroke="#333333"
                  strokeWidth="1.5"
                />
                <rect x="84" y="92" width="110" height="6" rx="3" fill="#333333" />
                <rect x="84" y="104" width="144" height="5" rx="2.5" fill="#94c3ff" />
                <rect x="84" y="113" width="96" height="5" rx="2.5" fill="#94c3ff" />

                {/* Accordion Row 2 */}
                <rect
                  x="72"
                  y="136"
                  width="196"
                  height="22"
                  rx="6"
                  fill="#FFFFFF"
                  stroke="#333333"
                  strokeWidth="1.5"
                />
                <rect x="84" y="144.5" width="94" height="5" rx="2.5" fill="#333333" />

                {/* Accordion Row 3 */}
                <rect
                  x="72"
                  y="166"
                  width="196"
                  height="18"
                  rx="6"
                  fill="#FFFFFF"
                  stroke="#333333"
                  strokeWidth="1.5"
                />
                <rect x="84" y="172.5" width="76" height="5" rx="2.5" fill="#d6e5f3" />

                {/* Floating Help Badge Card */}
                <g transform="rotate(4 302 138)">
                  <rect
                    x="240"
                    y="84"
                    width="124"
                    height="104"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#333333"
                    strokeWidth="2"
                  />
                  {/* Question Mark Circle */}
                  <circle
                    cx="302"
                    cy="122"
                    r="22"
                    fill="#0064e0"
                    stroke="#333333"
                    strokeWidth="1.75"
                  />
                  <path
                    d="M296.5 117c0-3.2 2.4-5.5 5.6-5.5 3.1 0 5.4 2.1 5.4 5 0 2.3-1.3 3.7-3.3 4.8-1.5.8-2.2 1.7-2.2 3.3v1"
                    stroke="#FFFFFF"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                  <circle cx="302" cy="131.5" r="1.75" fill="#FFFFFF" />

                  <rect x="260" y="156" width="84" height="6" rx="3" fill="#333333" />
                  <rect x="272" y="168" width="60" height="5" rx="2.5" fill="#94c3ff" />
                </g>

                {/* Minimal Editorial Spark Lines */}
                <path
                  d="M368 82 378 75M372 94h11M368 106l9 5"
                  stroke="#333333"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M30 76 20 70M28 88H17"
                  stroke="#333333"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </header>

      {/* Crisp White Main FAQ Workspace */}
      <section
        aria-label="Questions and answers"
        className="w-full bg-white py-12 md:py-16 lg:py-20"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Left Desktop Topic Navigation */}
            <aside className="hidden lg:col-span-3 lg:block">
              <div className="sticky top-8">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#526477]">
                  Topics
                </p>
                <nav
                  aria-label="FAQ topics"
                  className="mt-3 flex flex-col gap-1"
                >
                  {["All", ...categories].map((category) => {
                    const active = selectedCategory === category;
                    const count =
                      category === "All"
                        ? items.length
                        : items.filter((item) => item.category === category)
                            .length;

                    return (
                      <button
                        key={category}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedCategory(category)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded px-3.5 py-2.5 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] ${
                          active
                            ? "bg-[#EEF4FC] text-[#0064e0]"
                            : "text-[#333333] hover:bg-[#F7F9FC] hover:text-[#0064e0]"
                        }`}
                      >
                        <span className="truncate">{category}</span>
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            active ? "text-[#0064e0]" : "text-[#526477]"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>

            {/* Right Clean Accordion List */}
            <div className="lg:col-span-9">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <p
                  role="status"
                  className="text-sm font-semibold text-[#526477]"
                >
                  Showing{" "}
                  <span className="text-[#333333]">{filtered.length}</span>{" "}
                  {filtered.length === 1 ? "question" : "questions"}
                  {selectedCategory !== "All" ? ` in ${selectedCategory}` : ""}
                </p>

                {isFiltered ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="cursor-pointer text-sm font-semibold text-[#0064e0] underline underline-offset-4 hover:text-[#0052b8]"
                  >
                    Reset filters
                  </button>
                ) : null}
              </div>

              {filtered.length > 0 ? (
                <div className="divide-y divide-black/[0.08] overflow-hidden rounded-md border border-black/10 bg-white">
                  {filtered.map((item) => (
                    <details
                      key={`${selectedCategory}-${item.id}`}
                      className="group"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 text-left transition-colors hover:bg-[#F7F9FC] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0064e0] sm:px-6 [&::-webkit-details-marker]:hidden">
                        <div className="min-w-0">
                          {selectedCategory === "All" ? (
                            <span className="mb-1 inline-block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0064e0]">
                              {item.category}
                            </span>
                          ) : null}
                          <h2 className="text-[15.5px] font-semibold leading-6 tracking-[-0.015em] text-[#333333] transition-colors group-hover:text-[#0064e0] sm:text-base">
                            {item.question}
                          </h2>
                        </div>
                        <span
                          aria-hidden="true"
                          className="flex size-8 shrink-0 items-center justify-center rounded border border-black/10 bg-white text-[#526477] transition-colors group-open:border-[#0064e0] group-open:bg-[#0064e0] group-open:text-white"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="size-4 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                          >
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </span>
                      </summary>

                      <div className="border-t border-black/[0.06] bg-[#FAFBFD] px-5 pb-6 pt-4 sm:px-6">
                        <p className="max-w-[740px] text-sm leading-7 text-[#526477] sm:text-[15px]">
                          {item.answer}
                        </p>
                        {item.href && item.label ? (
                          <Link
                            href={item.href}
                            className="group/link mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0064e0] underline underline-offset-4 transition-colors hover:text-[#0052b8]"
                          >
                            <span>{item.label}</span>
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="size-4 transition-transform group-hover/link:translate-x-0.5"
                            >
                              <path d="M5 12h14m-6-6 6 6-6 6" />
                            </svg>
                          </Link>
                        ) : null}
                      </div>
                    </details>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-black/10 bg-white px-6 py-14 text-center sm:px-10">
                  <div className="mx-auto max-w-[420px]">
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
                    <h2 className="mt-5 text-[19px] font-semibold text-[#333333]">
                      {query.trim()
                        ? `No questions matching "${query.trim()}"`
                        : "No matching questions found"}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-[#526477]">
                      Try a different keyword or browse all FAQ topics.
                    </p>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-6 inline-flex h-10 cursor-pointer items-center rounded bg-[#0064e0] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8]"
                    >
                      View all FAQs
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Clean Light Direct Support CTA Band */}
      <section
        aria-labelledby="faqs-support-heading"
        className="w-full bg-[#F7F9FC] py-14 md:py-16"
      >
        <div className="mx-auto flex w-full max-w-[1568px] flex-col justify-between gap-6 px-6 md:flex-row md:items-center lg:px-16">
          <div className="max-w-[580px]">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
              Direct Support
            </p>
            <h2
              id="faqs-support-heading"
              className="mt-2 text-[22px] font-semibold leading-[30px] tracking-[-0.02em] text-[#333333] sm:text-[26px] sm:leading-[34px]"
            >
              Didn&apos;t find what you were looking for?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#526477] sm:text-base">
              Reach our team directly for product details, licensing, or network
              consultancy. Voice, Viber, and SMS are available during business
              hours.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 md:shrink-0">
            <Link
              href="/contact-us"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold text-white transition-colors hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
            >
              <span>Contact us</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none"
              >
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </Link>
            <a
              href="tel:+639561886605"
              className="inline-flex h-12 items-center justify-center rounded border border-[#333333]/25 bg-white px-6 text-base font-semibold text-[#333333] transition-colors hover:border-[#333333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333]"
            >
              +63 956-188-6605
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
