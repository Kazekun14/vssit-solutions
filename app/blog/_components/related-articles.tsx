import type { BlogArticle } from "@/lib/blog";
import { ArticleCard } from "./article-card";

export function RelatedArticles({
  articles,
}: {
  articles: readonly BlogArticle[];
}) {
  if (articles.length === 0) return null;

  return (
    <section
      aria-labelledby="related-articles-heading"
      className="mt-16 border-t border-[#d6e2ee] pt-12"
    >
      <h2
        id="related-articles-heading"
        className="text-xl font-semibold tracking-[-0.025em] text-[#00234b] sm:text-2xl"
      >
        Related Articles
      </h2>
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
    </section>
  );
}
