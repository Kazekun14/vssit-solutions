#!/usr/bin/env node
/**
 * Assign a team role to a registered VisualSec user.
 * Usage: node scripts/grant-admin.mjs <user-email> [staff|admin|superadmin]
 */
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

const role = process.argv[3] || "admin";
if (!["admin", "staff", "superadmin"].includes(role)) throw Error("Invalid team role");
const email = (process.argv[2] || "").trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error("Usage: node scripts/grant-admin.mjs <user-email> [staff|admin|superadmin]");
  process.exit(1);
}

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL?.trim()) return process.env.DATABASE_URL.trim();
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error("DATABASE_URL not set and .env.local not found.");
  }
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key === "DATABASE_URL") return val;
  }
  throw new Error("DATABASE_URL not found in .env.local");
}

const pool = new Pool({ connectionString: loadDatabaseUrl() });
try {
  const userRes = await pool.query(
    "SELECT id, first_name, last_name, email FROM users WHERE LOWER(email) = $1 LIMIT 1",
    [email]
  );
  if (userRes.rows.length === 0) {
    console.error(`No user found with email: ${email}`);
    process.exit(1);
  }
  const user = userRes.rows[0];
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const grant = await client.query(
      `INSERT INTO user_roles (user_id, role_id)
       SELECT $1, id FROM roles WHERE name = $2
       ON CONFLICT (user_id, role_id) DO UPDATE SET role_id=excluded.role_id`,
      [user.id, role]
    );
    if (!grant.rowCount) throw Error("Apply the team migration first.");
    await client.query("DELETE FROM user_sessions WHERE user_id=$1", [user.id]);
    await client.query(
      `INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, metadata)
       VALUES (NULL, 'role.team_granted_cli', 'user', $1, $2::jsonb)`,
      [String(user.id), JSON.stringify({ role })]
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  console.log(
    `Granted '${role}' role to ${user.first_name} ${user.last_name} <${user.email}> (id=${user.id}).`
  );
} finally {
  await pool.end();
}
