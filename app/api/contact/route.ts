import { getDb } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifySameOriginRequest } from "@/lib/csrf";

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) return new Response(null, { status: 403 });
  if (!checkRateLimit(request, "contact", 5, 600000).allowed) return new Response(null, { status: 429 });
  if (Number(request.headers.get("content-length")) > 64000) return new Response(null, { status: 413 });
  const data = await request.formData().catch(() => null);
  const fields = ["firstName","lastName","email","phone","message"].map(key => String(data?.get(key) ?? "").trim());
  const [first,last,email,phone,message] = fields;
  if (fields.some((v,i) => !v || v.length > [100,100,254,40,5000][i]) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/\d/.test(phone)) {
    return new Response(null, { status: 400 });
  }
  await getDb().query("INSERT INTO contact_messages(sender,email,phone,message) VALUES ($1,$2,$3,$4)",
    [first + " " + last,email,phone,message]);
  return Response.json({ok:true});
}
