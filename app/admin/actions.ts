"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireTeam } from "@/lib/team";
import { reviewSellerApplication } from "@/lib/store";
import { getDb } from "@/lib/db";
import { articles } from "@/lib/editorial";
import { BLOG_CATEGORIES, type BlogArticle } from "@/lib/blog";
import { defaults } from "../page-copy";
import { writeAuditLog } from "@/lib/audit";

function invalid(): never {
  redirect("/admin?notice=invalid");
}

export async function save(data: FormData) {
  const ctx = await requireTeam();
  const db = getDb();
  const field = (name: string, max = 100) => {
    const value = data.get(name);
    if (typeof value !== "string" || !value.trim() || value.length > max) invalid();
    return value.trim();
  };
  const area = field("area");
  const id = field("id", 160);
  const actor = ctx.user.id;
  let action = area;
  if (area === "inbox") {
    const status = field("status");
    if (!["New","In progress","Resolved"].includes(status) || !/^\d+$/.test(id)) invalid();
    await db.query("UPDATE contact_messages SET status=$1 WHERE id=$2",[status,id]);
    action += "." + status;
  } else if (area === "blog") {
    const slug = id === "new" ? field("slug",120) : id;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug === "new") invalid();
    const previous = (await articles(true)).find(row => row.article.slug === slug);
    const published = field("mode") === "publish";
    if (Boolean(previous) !== (id !== "new") || (!ctx.isAdmin && (published || previous?.published))) invalid();
    const category = BLOG_CATEGORIES.slice(1,-1).find(c => c === data.get("category"));
    if (!category || category === "All Articles" || category === "Newsletters") invalid();
    const title = field("title",200);
    const body = field("body",50000).split(/\n\s*\n/);
    const old = previous?.article;
    const article: BlogArticle = {
      id: old?.id ?? slug, keywords: [], imageFit:"cover",
      authorPosition:"", authorCompany:"VisualSec",
      ...old, slug, title, category, displayCategory:category,
      image: old?.image ?? "/images/blog/visualsec-blog-feature.jpg",
      imageAlt: old?.imageAlt ?? title, description:field("description",600),
      author:field("author",150), body,
      publishedAt: old?.publishedAt || (published ? new Date().toISOString().slice(0,10) : ""),
      readTime: Math.ceil(body.join(" ").split(/\s+/).length / 220) + " min read"
    };
    const result = await db.query(`INSERT INTO editorial_posts(slug,article,published) VALUES($1,$2,$3)
      ON CONFLICT(slug) DO UPDATE SET article=excluded.article,published=excluded.published,updated_at=now()
      WHERE $4 AND ($5 OR NOT editorial_posts.published)`,[slug,article,published,!!previous,ctx.isAdmin]);
    if (!result.rowCount) invalid();
    action += "." + slug + (published ? ".published" : ".draft");
    revalidatePath("/blog");
    revalidatePath("/blog/"+slug);
  } else if (area === "pages" && ctx.isAdmin) {
    if (!Object.hasOwn(defaults,id)) invalid();
    await db.query(`INSERT INTO site_copy(page,title,intro) VALUES($1,$2,$3)
      ON CONFLICT(page) DO UPDATE SET title=excluded.title,intro=excluded.intro`,
      [id,field("title",180),field("intro",800)]);
    revalidatePath(id === "home" ? "/" : "/"+id);
  } else if (area === "users" && ctx.isAdmin) {
    const operation = field("operation");
    const team = ["staff","admin","superadmin"];
    const root = ctx.role === "superadmin";
    if (!/^[1-9]\d{0,8}$/.test(id) || Number(id) === actor ||
      (!["disable","restore"].includes(operation) && !(root && [...team,"customer"].includes(operation)))) invalid();
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const target = await client.query("SELECT email_verified_at FROM users WHERE id=$1 FOR UPDATE",[id]);
      const roles = await client.query("SELECT name FROM roles JOIN user_roles ON role_id=roles.id WHERE user_id=$1 AND name=ANY($2)",[id,team]);
      if (!target.rowCount || (!root && roles.rowCount) || (team.includes(operation) && !target.rows[0].email_verified_at)) invalid();
      if (["disable","restore"].includes(operation)) {
        await client.query("UPDATE users SET disabled_at=CASE WHEN $2 THEN now() ELSE NULL END WHERE id=$1",[id,operation==="disable"]);
      } else {
        await client.query("DELETE FROM user_roles WHERE user_id=$1 AND role_id IN (SELECT id FROM roles WHERE name=ANY($2))",[id,team]);
        if (operation !== "customer") await client.query("INSERT INTO user_roles(user_id,role_id,assigned_by) SELECT $1,id,$2 FROM roles WHERE name=$3",[id,actor,operation]);
      }
      await client.query("DELETE FROM user_sessions WHERE user_id=$1",[id]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
    action += "." + operation;
  } else invalid();
  await writeAuditLog({actorUserId:actor, action:"admin."+action,targetType:area,targetId:id});
  revalidatePath("/admin");
  redirect("/admin?view="+area+"&notice=saved");
}

export async function reviewPublisher(data: FormData) {
  const { user } = await requireTeam();
  const action = data.get("decision");
  const sellerProfileId = Number(data.get("application"));
  const feedback = String(data.get("feedback") ?? "").trim().slice(0, 2000);
  if (!Number.isSafeInteger(sellerProfileId) || sellerProfileId < 1 ||
      (action !== "approve" && action !== "reject")) invalid();
  if (action === "reject" && feedback.length < 5) {
    redirect("/admin?view=publishers&notice=feedback");
  }
  const result = await reviewSellerApplication({
    sellerProfileId, adminUserId: user.id, action, feedback, pendingOnly: true,
  });
  revalidatePath("/account");
  redirect("/admin?view=publishers&notice=" + (result ? "saved" : "unavailable"));
}
