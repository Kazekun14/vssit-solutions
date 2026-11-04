import "server-only";

import { Pool } from "pg";

const databaseGlobal = globalThis as typeof globalThis & {
  visualsecDatabasePool?: Pool;
};

/** Get the shared pool lazily, so pages without database access need no credentials. */
export function getDb(): Pool {
  if (databaseGlobal.visualsecDatabasePool) {
    return databaseGlobal.visualsecDatabasePool;
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString?.trim()) {
    throw new Error("Set DATABASE_URL in .env.local before accessing PostgreSQL.");
  }

  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  // Handle idle connection failures without logging credentials or query data.
  pool.on("error", () => {
    console.error("An idle PostgreSQL connection failed.");
  });

  // Reuse connections across requests and development hot reloads.
  databaseGlobal.visualsecDatabasePool = pool;
  return pool;
}
