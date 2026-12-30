import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { allArticles, type BlogArticle } from "./blog";
import { getDb } from "./db";

export const articles = cache(async (includeDrafts = false) => {
  await connection();
  const { rows } = await getDb().query<{article: BlogArticle; published: boolean}>(
    "SELECT article,published FROM editorial_posts ORDER BY updated_at DESC"
  );
  const overrides = new Set(rows.map(row => row.article.slug));
  return [
    ...rows.filter(row => includeDrafts || row.published),
    ...allArticles.filter(a => !overrides.has(a.slug)).map(article => ({article,published:true}))
  ];
});

export const publicArticles = cache(async () => (await articles()).map(row => row.article));
