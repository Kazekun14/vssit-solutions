import { connection, NextResponse } from "next/server";
import { getRequestAuthContext } from "@/lib/rbac";

export async function GET(request: Request) {
  await connection();

  const ctx = await getRequestAuthContext(request);
  if (!ctx.user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  return NextResponse.json(
    {
      sellerProfile: ctx.sellerProfile,
      roles: ctx.roles,
      isAdmin: ctx.isAdmin,
      isApprovedSeller: ctx.isApprovedSeller,
      emailVerified: ctx.emailVerified,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
