import { connection, NextResponse } from "next/server";
import { getRecentAuditLogs } from "@/lib/audit";
import { marketplaceContext } from "@/lib/team";
import {
  getAllProductsForAdmin,
  getAllSellerApplicationsForAdmin,
} from "@/lib/store";

export async function GET(request: Request) {
  await connection();

  const ctx = await marketplaceContext(request);
  if (!ctx.user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }
  if (!ctx.isAdmin) {
    return NextResponse.json(
      { error: "Administrator privileges required." },
      { status: 403 }
    );
  }

  const [sellers, products, auditLogs] = await Promise.all([
    getAllSellerApplicationsForAdmin(),
    getAllProductsForAdmin(),
    getRecentAuditLogs(40),
  ]);

  return NextResponse.json(
    { sellers, products, auditLogs },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
