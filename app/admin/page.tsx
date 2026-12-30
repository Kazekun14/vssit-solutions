import Image from "next/image";
import { Suspense } from "react";
import Link from "next/link";
import { requireTeam } from "@/lib/team";
import { getDb } from "@/lib/db";
import { articles } from "@/lib/editorial";
import { BLOG_CATEGORIES, type BlogArticle } from "@/lib/blog";
import { getAllProductsForAdmin, getAllSellerApplicationsForAdmin } from "@/lib/store";
import { defaults } from "../page-copy";
import { reviewPublisher, save } from "./actions";
import { Catalog, Logout } from "./tools";

export const metadata = { title:"Administration", robots:{index:false,follow:false} };
type Props = { searchParams:Promise<{view?:string; notice?:string; task?:string; q?:string}> };

export default function AdminPage(props:Props) {
  return <Suspense fallback={<main className="p-12">Checking team access…</main>}><Panel {...props}/></Suspense>;
}

function Target({area,id}:{area:string;id:string|number}) {
  return <><input type="hidden" name="area" value={area}/><input type="hidden" name="id" value={id}/></>;
}

function Editor({article,admin,published,write}:{write?:boolean;article?:BlogArticle;admin:boolean;published?:boolean}) {
  return <details open={write}>
    <summary>{article?.title ?? "+ Write an article"} <small>{article && (published?"Published":"Draft")}</small></summary>
    <form action={save}>
      <Target area="blog" id={article?.slug ?? "new"}/>
      {!article && <label>URL slug<input name="slug" required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="release-notes"/></label>}
      <label>Title<input required name="title" maxLength={200} defaultValue={article?.title}/></label>
      <label>Category<select name="category" defaultValue={article?.category}>{BLOG_CATEGORIES.slice(1,-1).map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Author<input required name="author" maxLength={150} defaultValue={article?.author || "VisualSec"}/></label>
      <label>Summary<textarea required name="description" maxLength={600} defaultValue={article?.description}/></label>
      <label>Article · Separate paragraphs with a blank line<textarea required rows={12} name="body" maxLength={50000} defaultValue={article?.body.join("\n\n")}/></label>
      <div data-actions="">
        {admin && <button name="mode" value="publish">{published?"Update article":"Publish"}</button>}
        <button name="mode" value="draft">{published?"Unpublish to drafts":"Save draft"}</button>
      </div>
    </form>
  </details>;
}

async function Panel({searchParams}:Props) {
  const ctx = await requireTeam();
  const params = await searchParams;
  const db = getDb();
  const links: Record<string,string> = { overview:"Dashboard", inbox:"Inbox", blog:"Blog", publishers:"Publisher requests" };
  if (ctx.isAdmin) Object.assign(links, { pages:"Site pages", catalog:"Software & publishers", orders:"Orders", users:"Users" });
  const view = params.view && Object.hasOwn(links,params.view) ? params.view : "overview";
  const q = typeof params.q === "string" ? params.q.slice(0,150) : "";
  const counts = (await db.query(`SELECT
    (SELECT count(*) FROM contact_messages WHERE status='New') AS inbox,
    (SELECT count(*) FROM editorial_posts WHERE NOT published) AS blog,
    (SELECT count(*) FROM seller_profiles WHERE status='pending' AND NOT is_official_company) AS pending,
    (SELECT count(*) FROM products WHERE status='published') AS catalog,
    (SELECT count(*) FROM orders) AS orders,
    (SELECT count(*) FROM users) AS users`)).rows[0];
  const metrics = ctx.isAdmin
    ? {catalog:"Published software", orders:"Total orders", users:"Registered users", inbox:"New messages"}
    : {inbox:"New messages", blog:"Article drafts"};
  const fullName = ctx.user.firstName + " " + ctx.user.lastName;
  return <main className="vs-admin-panel">
    <div className="vs-admin-shell">
      <aside>
        <div className="vs-brand">
          <Image src="/vssit-solutions-logo.svg" unoptimized width={36} height={36} alt="" />
          VisualSec
        </div>
        <nav aria-label="Administration">
          {Object.entries(links).map(([key,label])=>{
            const count = key === "inbox" ? counts.inbox : key === "publishers" ? counts.pending : 0;
            return <Link key={key} href={"/admin?view="+key} aria-current={view===key?"page":undefined}>
              <Icon name={key}/>{label}{Number(count)>0 && <b>{count}</b>}
            </Link>;
          })}
        </nav>
        <Logout/>
      </aside>
      <div className="min-w-0">
        <div className="vs-toolbar">
          <div>Admin <span aria-hidden="true"> / </span> <strong>{links[view]}</strong></div>
          <Link href="/" target="_blank">View site ↗</Link>
          <div className="vs-profile">
            <b>{ctx.user.firstName[0]}{ctx.user.lastName[0]}</b>
            <div>{fullName}<p>{ctx.role}</p></div>
          </div>
        </div>
        <section className="vs-admin-workspace">
          <div className="vs-heading">
            <h1>{links[view]}</h1>
            {view==="overview" && <span>{new Date().toLocaleDateString("en-PH",{dateStyle:"full",timeZone:"Asia/Manila"})}</span>}
          </div>
        {params.notice==="saved" && <p role="status">Changes saved.</p>}
        {params.notice==="invalid" && <p role="alert">Could not save. Check your permissions, field values and article slug.</p>}
        {view==="overview" && <>
          <div className="vs-admin-metrics">
            {Object.entries(metrics).map(([key,label])=>
              <Link key={key} href={"/admin?view="+key}>
                <span><Icon name={key}/></span>{label}<strong>{counts[key]}</strong>
              </Link>)}
          </div>
          <div className="vs-overview">
            {ctx.isAdmin && <div className="vs-surface">
              <div className="vs-caption"><h2>Recent orders</h2><Link href="/admin?view=orders">View all →</Link></div>
              <Orders recent/>
            </div>}
            <div className="vs-surface">
              <h2>Quick actions</h2>
              {ctx.isAdmin && <Link className="vs-shortcut" href="/admin?view=catalog&task=add"><Icon name="catalog"/>Add software</Link>}
              <Link className="vs-shortcut" href="/admin?view=blog&task=write"><Icon name="blog"/>Write an article</Link>
              <Link className="vs-shortcut" href="/admin?view=publishers"><Icon name="users"/>Review publishers ({counts.pending})</Link>
              <Link className="vs-shortcut" href="/admin?view=inbox"><Icon name="inbox"/>Open inbox</Link>
            </div>
          </div>
          <div className="vs-surface">
            <div className="vs-caption"><h2>Latest messages</h2><Link href="/admin?view=inbox">View inbox →</Link></div>
            <Inbox limit/>
          </div>
        </>}
        {view!=="overview" && <div className="vs-surface">
        {view==="orders" && ctx.isAdmin && <Orders/>}
        {view==="publishers" && <>
          {params.notice==="feedback" && <p role="alert">Give at least five characters of feedback to decline an application.</p>}
          {params.notice==="unavailable" && <p role="alert">This request is no longer available for review.</p>}
          <PublisherRequests reviewer={ctx.user.id}/>
        </>}
        {view==="catalog" && ctx.isAdmin && <Catalog key={params.task} task={params.task} ctx={ctx} products={await getAllProductsForAdmin()}/>}
        {view==="blog" && <>
          <Editor key={params.task} write={params.task==="write"} admin={ctx.isAdmin}/>
          {(await articles(true)).map(({article,published})=>ctx.isAdmin || !published ?
            <Editor key={article.slug} article={article} published={published} admin={ctx.isAdmin}/> :
            <Link data-row="" key={article.slug} href={"/blog/"+article.slug}>{article.title} ↗</Link>)}
        </>}
        {(view==="users" || view==="inbox") && <form data-actions="" method="get">
          <input name="view" type="hidden" value={view}/>
          <input type="search" aria-label="Search" placeholder="Search by name or email" name="q" defaultValue={q}/>
          <button>Search</button>
        </form>}
        {view==="inbox" && <Inbox q={q}/>}
        {view==="users" && ctx.isAdmin && <Users q={q} actor={ctx.user.id} root={ctx.role==="superadmin"}/>}
        {view==="pages" && ctx.isAdmin && <Pages/>}
        </div>}
        </section>
      </div>
    </div>
  </main>;
}

async function Inbox({q="",limit=false}:{q?:string;limit?:boolean}) {
  const {rows} = await getDb().query(`SELECT * FROM contact_messages WHERE concat_ws(' ',sender,email) ILIKE $1
    ORDER BY created_at DESC LIMIT $2`,["%"+q+"%",limit?4:null]);
  if (!rows.length) return <p className="vs-empty">{limit ? "New contact form messages will appear here." : "No messages found."}</p>;
  return rows.map(m=><details key={m.id}>
    <summary>{m.sender} · {m.status}<p>{m.email} · {m.created_at.toLocaleString("en-PH",{timeZone:"Asia/Manila"})}</p></summary>
    <p>{m.phone}</p><p className="whitespace-pre-wrap">{m.message}</p>
    <form action={save} data-actions="">
      <Target area="inbox" id={m.id}/>
      <select aria-label="Message status" name="status" defaultValue={m.status}><option>New</option><option>In progress</option><option>Resolved</option></select>
      <button>Save status</button><a href={"mailto:"+encodeURIComponent(m.email)}>Reply by email ↗</a>
    </form>
  </details>);
}

async function Users({q,actor,root}:{q:string;actor:number;root:boolean}) {
  const {rows} = await getDb().query(`SELECT u.id,u.first_name,u.last_name,u.email,u.email_verified_at,u.disabled_at,
    array_remove(array_agg(r.name),NULL) roles FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.id
    LEFT JOIN roles r ON r.id=ur.role_id WHERE concat_ws(' ',u.first_name,u.last_name,u.email) ILIKE $1
    GROUP BY u.id ORDER BY u.id DESC`,["%"+q+"%"]);
  if (!rows.length) return <p>No users found.</p>;
  return rows.map(u=>{
    const access = ["superadmin","admin","staff"].find(role=>u.roles.includes(role));
    return <div key={u.id} data-row="">
      <div><strong>{u.first_name} {u.last_name}</strong><p>{u.email}</p>
      <small>{u.roles.join(" · ")} {u.disabled_at?" · Disabled":!u.email_verified_at?" · Unverified":""}</small></div>
      {u.id!==actor && (root || !access) && <div>
        {root && <form action={save} data-actions="">
          <Target area="users" id={u.id}/>
          <select aria-label="Team access" name="operation" defaultValue={access || "customer"}>
            <option value="customer">No team access</option>
            {["staff","admin","superadmin"].map(role=><option key={role} disabled={!u.email_verified_at}>{role}</option>)}
          </select><button>Set access</button>
        </form>}
        <form action={save}><Target area="users" id={u.id}/>
          <button name="operation" value={u.disabled_at?"restore":"disable"}>{u.disabled_at?"Restore account":"Disable account"}</button>
        </form>
      </div>}
    </div>;
  });
}

async function Pages() {
  const {rows} = await getDb().query("SELECT * FROM site_copy");
  return Object.entries(defaults).map(([key,value])=>{
    const content = rows.find(row=>row.page===key) ?? value;
    return <details key={key}>
      <summary className="capitalize">{key.replaceAll("-"," ")}</summary>
      <form action={save}>
        <Target area="pages" id={key}/>
        <label>Page heading<input required name="title" maxLength={180} defaultValue={content.title}/></label>
        <label>Introduction<textarea required rows={5} name="intro" maxLength={800} defaultValue={content.intro}/></label>
        <button>Publish changes</button>
      </form>
    </details>;
  });
}

function Icon({name}:{name:string}) {
  const paths: Record<string,string> = {
    overview:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    inbox:"M3 6h18v13H3z M3 6l9 7 9-7",
    blog:"M4 20l1-5L17 3l4 4L9 19z M14 6l4 4 M13 20h8",
    pages:"M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h6",
    publishers:"M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6",
    catalog:"M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5 M12 12v10 M8 5l9 5",
    orders:"M5 3h14v18l-4-2-3 2-3-2-4 2z M9 8h6 M9 12h4",
    users:"M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M2 21v-2a7 5 0 0 1 14 0v2 M17 5a3 3 0 0 1 0 6 M18 15q4 1 4 6",
  };
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={paths[name]}/></svg>;
}

async function Orders({recent=false}:{recent?:boolean}) {
  const {rows} = await getDb().query(`SELECT o.id,o.order_reference,o.total_centavos,o.currency,o.status,o.created_at,
    string_agg(i.product_name_snapshot, ', ' ORDER BY i.id) AS product
    FROM orders o LEFT JOIN order_items i ON o.id=i.order_id GROUP BY o.id
    ORDER BY o.created_at DESC LIMIT $1`,[recent ? 4 : null]);
  if (!rows.length) return <p className="vs-empty">No orders yet.</p>;
  return <div className="vs-orders">{rows.map(order=>
    <div key={order.id}>
      <div><strong>{order.product || order.order_reference}</strong>
        <p>{order.order_reference} · {order.created_at.toLocaleDateString("en-PH",{month:"short",day:"numeric",year:"numeric",timeZone:"Asia/Manila"})}</p>
      </div>
      <span data-state={order.status}>{order.status}</span>
      <strong>{new Intl.NumberFormat("en-PH",{style:"currency",currency:order.currency}).format(order.total_centavos/100)}</strong>
    </div>)}</div>;
}

async function PublisherRequests({ reviewer }: { reviewer: number }) {
  const requests = await getAllSellerApplicationsForAdmin(true);
  if (!requests.length) return <p>No pending publisher requests.</p>;
  return requests.map(request => (
    <details key={request.id}>
      <summary>{request.publisherName} <small>{request.accountType} · {request.countryRegion}</small></summary>
      <div className="space-y-3 break-words p-4">
        <p>{request.applicantName} · {request.applicantEmail}</p>
        <p>{request.companyName} {request.contactEmail} · {request.contactNumber}</p>
        <p>{request.websiteUrl}</p>
        <p className="whitespace-pre-wrap">{request.description}</p>
      </div>
      {request.userId === reviewer ? <p>Another team member must review your request.</p> : (
        <form action={reviewPublisher}>
          <input type="hidden" name="application" value={request.id}/>
          <label>Feedback for the applicant (required to decline)
            <textarea name="feedback" maxLength={2000} minLength={5}/>
          </label>
          <div data-actions="">
            <button name="decision" value="approve">Approve publisher</button>
            <button name="decision" value="reject">Decline application</button>
          </div>
        </form>
      )}
    </details>
  ));
}
