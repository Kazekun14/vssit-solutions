"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "../top-navigation-link";
import type { BlogPost } from "../../lib/blog";

export function BlogFeed({ posts }: { posts: readonly BlogPost[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const categories = ["All", ...new Set(posts.map(post => post.category))];
  const term = query.trim().toLocaleLowerCase();
  const visible = posts.filter(post => (category === "All" || post.category === category) && `${post.title} ${post.summary} ${post.category}`.toLocaleLowerCase().includes(term));

  return <section id="company-updates" aria-labelledby="updates-heading" className="mt-12 scroll-mt-24 sm:mt-16">
    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <h2 id="updates-heading" className="text-2xl font-semibold tracking-[-0.03em] text-[#00234b]">Company updates</h2>
      <div className="w-full sm:max-w-[320px]">
        <label htmlFor="blog-search" className="mb-2 block text-sm font-medium text-[#526477]">Search updates</label>
        <input id="blog-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by topic or product" className="min-h-12 w-full rounded-lg border border-[#cddae7] bg-white/90 px-4 py-3 text-base text-[#00234b] placeholder:text-[#6b7e91] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d5592]" />
      </div>
    </div>
    <div role="group" aria-label="Filter updates by category" className="mt-6 flex flex-wrap gap-2">
      {categories.map(item => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d5592] motion-reduce:transition-none ${category === item ? "border-[#00234b] bg-[#00234b] text-white" : "border-[#d6e2ee] bg-white/80 text-[#526477] hover:border-[#3876a8] hover:text-[#00234b]"}`}>{item}</button>)}
    </div>
    <p role="status" className="mb-5 mt-5 text-sm text-[#526477]">{visible.length} {visible.length === 1 ? "update" : "updates"}{category !== "All" ? ` in ${category}` : ""}</p>
    <div className="grid gap-6 md:grid-cols-2">
      {visible.map(post => <article key={post.slug} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#dfe7ef] bg-white/90 shadow-[0_6px_24px_-16px_rgba(0,35,75,0.18)] transition-[border-color,box-shadow] duration-300 hover:border-[#bdcfe1] hover:shadow-[0_14px_36px_-20px_rgba(0,35,75,0.28)] motion-reduce:transition-none">
        <div className="relative m-3 mb-0 aspect-[16/9] overflow-hidden rounded-xl bg-[#f3f7fb]">
          <Image src={post.image} alt={post.imageAlt} fill loading="eager" sizes="(min-width: 1200px) 524px, (min-width: 768px) 46vw, 100vw" className={post.imageFit === "cover" ? "object-cover" : "object-contain p-4"} />
        </div>
        <div className="flex flex-1 flex-col p-6 sm:p-7">
          <p className="mb-3 text-sm font-medium text-[#3876a8]">{post.category}</p>
          <h3 className="text-xl font-semibold leading-8 tracking-[-0.025em] text-[#00234b]">{post.title}</h3>
          <p className="mb-6 mt-3 text-base leading-8 text-[#526477]">{post.summary}</p>
          <div className="mt-auto border-t border-[#e5ecf2] pt-4">
            <Link href={post.relatedHref} className="inline-flex min-h-11 items-center rounded-md text-sm font-semibold text-[#3876a8] underline decoration-[#bdcfe1] underline-offset-4 hover:text-[#00234b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592]">{post.relatedLabel}</Link>
          </div>
        </div>
      </article>)}
    </div>
    {visible.length === 0 && <div className="rounded-2xl border border-[#dfe7ef] bg-white/80 p-8 text-center">
      <h3 className="text-lg font-semibold text-[#00234b]">No matching updates</h3>
      <p className="mt-3 text-sm leading-7 text-[#526477]">Try another search term or browse all categories.</p>
      <button type="button" onClick={() => { setQuery(""); setCategory("All"); }} className="mt-4 min-h-11 rounded-md px-3 text-sm font-semibold text-[#3876a8] underline underline-offset-4 hover:text-[#00234b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d5592]">Clear filters</button>
    </div>}
  </section>;
}
