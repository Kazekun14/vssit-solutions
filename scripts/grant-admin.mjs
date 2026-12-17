#!/usr/bin/env node
/**
 * Promote an existing registered user to the VisualSec `admin` role.
 * Usage: node scripts/grant-admin.mjs <user-email>
 */
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

const email = (process.argv[2] || "").trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error("Usage: node scripts/grant-admin.mjs <user-email>");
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
  await pool.query(
    `INSERT INTO roles (name, description)
     VALUES ('admin', 'Authorized VisualSec administrator')
     ON CONFLICT (name) DO NOTHING`
  );
  await pool.query(
    `INSERT INTO user_roles (user_id, role_id)
     SELECT $1, id FROM roles WHERE name = 'admin'
     ON CONFLICT DO NOTHING`,
    [user.id]
  );
  await pool.query(
    `UPDATE users SET email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = $1`,
    [user.id]
  );
  await pool.query(
    `INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, metadata)
     VALUES (NULL, 'role.admin_granted_cli', 'user', $1, $2::jsonb)`,
    [String(user.id), JSON.stringify({ email: user.email })]
  );
  console.log(
    `Granted 'admin' role to ${user.first_name} ${user.last_name} <${user.email}> (id=${user.id}).`
  );
} finally {
  await pool.end();
}
