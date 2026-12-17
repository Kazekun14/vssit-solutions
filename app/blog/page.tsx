import type { Metadata } from "next";
import { allArticles, NEWSLETTER_ISSUES } from "@/lib/blog";
import { BlogPageClient } from "./_components/blog-page-client";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Explore technical guides, product releases, network architecture notes, newsletter issues, and stories reshaping ISP infrastructure across the Philippines.",
};

export default function BlogPage() {
  const orderedArticles = [...allArticles].sort((a, b) => {
    const timeA = Date.parse(a.publishedAt) || 0;
    const timeB = Date.parse(b.publishedAt) || 0;
    return timeB - timeA;
  });

  return (
    <BlogPageClient
      articles={orderedArticles}
      newsletters={NEWSLETTER_ISSUES}
    />
  );
}
