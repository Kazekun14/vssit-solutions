import "server-only";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hashToken } from "./token-hash";
import { getDb } from "./db";
import { getAuthContextFromToken } from "./rbac";
import { SESSION_COOKIE_NAME, isValidSessionToken, extractSessionTokenFromRequest } from "./session-cookie";

async function teamRole(token: string | undefined) {
  if (!isValidSessionToken(token)) return null;
  const { rows } = await getDb().query<{name:"superadmin"|"admin"|"staff";user_id:number}>(
    `SELECT r.name,s.user_id FROM user_sessions s
     JOIN users u ON u.id=s.user_id
     JOIN user_roles ur ON ur.user_id=u.id
     JOIN roles r ON r.id=ur.role_id
     WHERE s.token_hash=$1 AND s.team_login AND s.expires_at>now() AND u.disabled_at IS NULL
       AND r.name IN ('staff','admin','superadmin')
     ORDER BY CASE r.name WHEN 'superadmin' THEN 1 WHEN 'admin' THEN 2 ELSE 3 END LIMIT 1`,
    [hashToken(token)]
  );
  return rows[0] ?? null;
}

export async function requireTeam() {
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const grant = await teamRole(token);
  if (!grant) redirect("/admin/login");
  const ctx = await getAuthContextFromToken(token);
  if (!ctx.user || ctx.user.id !== grant.user_id) redirect("/admin/login");
  const role = grant.name;
  return { ...ctx, user: ctx.user, role, isAdmin: role !== "staff" };
}

export async function marketplaceContext(request: Request) {
  const token = extractSessionTokenFromRequest(request) ?? undefined;
  const ctx = await getAuthContextFromToken(token);
  const grant = ctx.user ? await teamRole(token) : null;
  return {
    ...ctx,
    isAdmin: !!grant && grant.user_id === ctx.user?.id && grant.name !== "staff",
  };
}
