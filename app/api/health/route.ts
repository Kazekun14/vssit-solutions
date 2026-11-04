import { connection } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  // Tells Next.js (cacheComponents) to run this on every live request, not at build time
  await connection();

  try {
    const result = await getDb().query<{ ok: number }>("SELECT 1 AS ok");

    return Response.json({
      ok: result.rows[0]?.ok === 1,
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    return Response.json(
      { ok: false, error: "Database connection failed" },
      { status: 500 }
    );
  }
}