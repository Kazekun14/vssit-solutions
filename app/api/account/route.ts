import { connection, NextResponse } from "next/server";
import { getCustomerAccountData } from "@/lib/commerce";
import { getRequestAuthContext } from "@/lib/rbac";

export async function GET(request: Request) {
  await connection();

  try {
    const ctx = await getRequestAuthContext(request);
    if (!ctx.user) {
      return NextResponse.json(
        { error: "Authentication required.", code: "AUTHENTICATION_REQUIRED" },
        { status: 401, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const accountData = await getCustomerAccountData(ctx.user.id);

    return NextResponse.json(
      {
        auth: ctx,
        ...accountData,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("GET /api/account error:", error);
    return NextResponse.json(
      { error: "Unable to load account details." },
      { status: 500, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
