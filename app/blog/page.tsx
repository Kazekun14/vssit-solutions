import type { Metadata } from "next";
import Link from "../top-navigation-link";
import { blogPosts, featuredBlog } from "../../lib/blog";
import { BlogFeed } from "./blog-feed";

export const metadata: Metadata = {
  title: "Blog",
  description: "Company updates from VSSIT Solutions: StarStream IPTV, AI Swarm, RadiusT billing, and network consultancy.",
};

export default function BlogPage() {
  return <main className="flex-1 px-5 py-12 sm:px-8 sm:py-16">
    <div className="mx-auto max-w-[1120px]">
      <header className="mx-auto mb-10 max-w-[760px] text-center sm:mb-14">
        <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#3876a8]">Company blog</p>
        <h1 className="text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[1.12] tracking-[-0.04em] text-[#00234b] [text-wrap:balance]">News from VSSIT Solutions.</h1>
        <p className="mx-auto mt-5 max-w-[590px] text-base leading-8 text-[#526477]">Product milestones, company updates, and developments across our network and software solutions.</p>
      </header>
      <section aria-labelledby="featured-heading" className="grid gap-6 rounded-2xl border border-[#163c65] bg-[#00234b] p-7 text-white sm:p-10 lg:grid-cols-[1.4fr_1fr] lg:items-center lg:gap-14">
        <div>
          <p className="mb-4 text-sm font-medium text-[#a8c9e8]">Company perspective</p>
          <h2 id="featured-heading" className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.035em]">{featuredBlog.title}</h2>
        </div>
        <div>
          <p className="text-base leading-8 text-[#d5e2ef]">{featuredBlog.summary}</p>
          <a href="#company-updates" className="mt-4 inline-flex min-h-11 items-center rounded-md text-sm font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Browse company updates</a>
        </div>
      </section>
      <BlogFeed posts={blogPosts} />
      <aside aria-labelledby="blog-contact-heading" className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#d6e2ee] bg-white/80 p-7 sm:p-9 lg:flex-row lg:items-center">
        <div>
          <h2 id="blog-contact-heading" className="text-xl font-semibold tracking-[-0.025em] text-[#00234b]">Want to know more about a solution?</h2>
          <p className="mt-3 text-sm leading-7 text-[#526477]">Talk to our team about products, licensing, or your next network project.</p>
        </div>
        <Link href="/contact" className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-lg bg-[#00234b] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#154775] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d5592] motion-reduce:transition-none">Contact our team</Link>
      </aside>
    </div>
  </main>;
}
