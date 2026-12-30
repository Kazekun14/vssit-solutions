import type { Metadata } from "next";
import { Suspense } from "react";
import { publicArticles } from "@/lib/editorial";
import { NEWSLETTER_ISSUES } from "@/lib/blog";
import { BlogPageClient } from "./_components/blog-page-client";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Explore technical guides, product releases, network architecture notes, newsletter issues, and stories reshaping ISP infrastructure across the Philippines.",
};

export default function BlogPage() {
  return <Suspense fallback={<main className="p-12">Loading articles…</main>}><Feed /></Suspense>;
}

async function Feed() {
  const orderedArticles = [...await publicArticles()].sort((a, b) => {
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
