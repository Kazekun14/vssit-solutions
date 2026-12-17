import { connection, NextResponse } from "next/server";
import { getRequestAuthContext } from "@/lib/rbac";
import {
  getSellerOwnedProducts,
  markSellerNotificationsRead,
} from "@/lib/store";

export async function GET(request: Request) {
  await connection();

  const ctx = await getRequestAuthContext(request);
  if (!ctx.user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  if (!ctx.isApprovedSeller && !ctx.isAdmin) {
    return NextResponse.json(
      { error: "Approved seller or administrator access required." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  if (url.searchParams.get("markRead") === "1") {
    await markSellerNotificationsRead(ctx.user.id);
  }

  const data = await getSellerOwnedProducts(ctx.user.id);
  return NextResponse.json(data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
