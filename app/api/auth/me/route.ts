import { connection, NextResponse } from "next/server";
import { getRequestAuthContext } from "@/lib/rbac";

export async function GET(request: Request) {
  await connection();

  try {
    const ctx = await getRequestAuthContext(request);
    return NextResponse.json(ctx, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/auth/me error:", error);
    return NextResponse.json(
      {
        user: null,
        roles: [],
        isAdmin: false,
        isApprovedSeller: false,
        emailVerified: false,
        sellerProfile: null,
        unreadNotificationsCount: 0,
      },
      { status: 500, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
