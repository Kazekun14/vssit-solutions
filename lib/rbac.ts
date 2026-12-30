import "server-only";

import { getUserBySessionToken, getUserRoles, type PublicUser } from "./auth";
import { hashToken } from "./token-hash";
import { getDb } from "./db";
import {
  extractSessionTokenFromRequest,
  isValidSessionToken,
} from "./session-cookie";
import type { RoleName, SellerProfile, SellerStatus } from "./store-types";

export interface ServerAuthContext {
  user: PublicUser | null;
  roles: RoleName[];
  isAdmin: boolean;
  isApprovedSeller: boolean;
  emailVerified: boolean;
  sellerProfile: SellerProfile | null;
  unreadNotificationsCount: number;
}

const EMPTY_AUTH_CONTEXT: ServerAuthContext = {
  user: null,
  roles: [],
  isAdmin: false,
  isApprovedSeller: false,
  emailVerified: false,
  sellerProfile: null,
  unreadNotificationsCount: 0,
};

export function mapSellerProfileRow(row: Record<string, unknown>): SellerProfile {
  const statusRaw = String(row.status);
  const status: SellerStatus =
    statusRaw === "approved" ||
    statusRaw === "rejected" ||
    statusRaw === "suspended"
      ? statusRaw
      : "pending";

  return {
    id: Number(row.id),
    userId: row.user_id === null ? null : Number(row.user_id),
    publisherName: String(row.publisher_name),
    accountType: row.account_type === "business" ? "business" : "individual",
    companyName: String(row.company_name ?? ""),
    contactEmail: String(row.contact_email ?? ""),
    contactNumber: String(row.contact_number ?? ""),
    countryRegion: String(row.country_region ?? ""),
    websiteUrl: String(row.website_url ?? ""),
    description: String(row.description ?? ""),
    agreementAcceptedAt: new Date(String(row.agreement_accepted_at)).toISOString(),
    status,
    reviewFeedback: String(row.review_feedback ?? ""),
    reviewedAt: row.reviewed_at
      ? new Date(String(row.reviewed_at)).toISOString()
      : null,
    isOfficialCompany: Boolean(row.is_official_company),
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
    applicantName:
      row.first_name !== undefined
        ? `${String(row.first_name ?? "")} ${String(row.last_name ?? "")}`.trim()
        : undefined,
    applicantEmail:
      row.applicant_email !== undefined
        ? String(row.applicant_email ?? "")
        : undefined,
    applicantEmailVerified:
      row.applicant_email_verified_at !== undefined
        ? Boolean(row.applicant_email_verified_at)
        : undefined,
  };
}

export async function getAuthContextFromToken(
  rawToken: string | null | undefined
): Promise<ServerAuthContext> {
  if (!isValidSessionToken(rawToken ?? undefined)) {
    return EMPTY_AUTH_CONTEXT;
  }

  const user = await getUserBySessionToken(rawToken as string);
  if (!user) return EMPTY_AUTH_CONTEXT;

  const db = getDb();
  const [roles, profileRes, notifRes] = await Promise.all([
    getUserRoles(user.id),
    db.query(
      "SELECT * FROM seller_profiles WHERE user_id = $1 LIMIT 1",
      [user.id]
    ),
    db.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt
       FROM product_submissions ps
       INNER JOIN products p ON p.id = ps.product_id
       WHERE p.owner_user_id = $1
         AND ps.seller_notified_at IS NOT NULL
         AND ps.seller_read_at IS NULL`,
      [user.id]
    ),
  ]);

  const sellerProfile =
    profileRes.rows.length > 0 ? mapSellerProfileRow(profileRes.rows[0]) : null;
  const isAdmin = (roles.includes("superadmin") || roles.includes("admin")) &&
    (await db.query(
      "SELECT 1 FROM user_sessions WHERE token_hash=$1 AND user_id=$2 AND team_login AND expires_at>now()",
      [hashToken(rawToken as string), user.id]
    )).rowCount === 1;
  const isApprovedSeller =
    roles.includes("seller") && sellerProfile?.status === "approved";

  return {
    user,
    roles,
    isAdmin,
    isApprovedSeller,
    emailVerified: Boolean(user.emailVerifiedAt),
    sellerProfile,
    unreadNotificationsCount: Number(notifRes.rows[0]?.cnt ?? 0),
  };
}

export async function getRequestAuthContext(
  request: Request
): Promise<ServerAuthContext> {
  const token = extractSessionTokenFromRequest(request);
  return getAuthContextFromToken(token);
}
