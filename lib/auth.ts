import "server-only";
import { hashToken } from "./token-hash";

import crypto from "node:crypto";
import { promisify } from "node:util";
import { writeAuditLog } from "./audit";
import { getDb } from "./db";
import type { RoleName } from "./store-types";

const scryptAsync = promisify(crypto.scrypt);
const KEY_LENGTH = 64;

export interface PublicUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  companyOrganization: string;
  contactNo: string;
  emailVerifiedAt: string | null;
  createdAt: string;
}

function mapPublicUser(row: Record<string, unknown>): PublicUser {
  return {
    id: Number(row.id),
    firstName: String(row.first_name),
    lastName: String(row.last_name),
    email: String(row.email),
    companyOrganization: String(row.company_organization ?? ""),
    contactNo: String(row.contact_no ?? ""),
    emailVerifiedAt: row.email_verified_at
      ? new Date(String(row.email_verified_at)).toISOString()
      : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  const expected = Buffer.from(hexKey, "hex");
  const derived = (await scryptAsync(password, salt, expected.length)) as Buffer;
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

let authInitPromise: Promise<void> | null = null;

export async function ensureUsersSchema(): Promise<void> {
  if (!authInitPromise) {
    authInitPromise = (async () => {
      const db = getDb();
      await db.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          first_name VARCHAR(100) NOT NULL,
          last_name VARCHAR(100) NOT NULL,
          email VARCHAR(254) NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          company_organization VARCHAR(160) NOT NULL DEFAULT '',
          contact_no VARCHAR(40) NOT NULL DEFAULT '',
          email_verified_at TIMESTAMPTZ NULL,
          email_verification_token_hash CHAR(64) NULL,
          email_verification_expires_at TIMESTAMPTZ NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await db.query(`
        ALTER TABLE users
          ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ NULL;
      `);
      await db.query(`
        ALTER TABLE users
          ADD COLUMN IF NOT EXISTS email_verification_token_hash CHAR(64) NULL;
      `);
      await db.query(`
        ALTER TABLE users
          ADD COLUMN IF NOT EXISTS email_verification_expires_at TIMESTAMPTZ NULL;
      `);
      await db.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower
          ON users (LOWER(email));
      `);
      await db.query(`
        CREATE TABLE IF NOT EXISTS user_sessions (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token_hash CHAR(64) NOT NULL UNIQUE,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await db.query(`
        CREATE TABLE IF NOT EXISTS roles (
          id SERIAL PRIMARY KEY,
          name VARCHAR(40) NOT NULL UNIQUE,
          description TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await db.query(`
        INSERT INTO roles (name, description) VALUES
          ('customer', 'Regular registered user'),
          ('seller', 'Approved third-party software publisher'),
          ('admin', 'Authorized VisualSec administrator')
        ON CONFLICT (name) DO NOTHING;
      `);
      await db.query(`
        CREATE TABLE IF NOT EXISTS user_roles (
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
          assigned_by INTEGER NULL REFERENCES users(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, role_id)
        );
      `);
    })().catch((err) => {
      authInitPromise = null;
      throw err;
    });
  }
  return authInitPromise;
}

export async function getUserRoles(userId: number): Promise<RoleName[]> {
  await ensureUsersSchema();
  const res = await getDb().query<{ name: string }>(
    `SELECT r.name
     FROM user_roles ur
     INNER JOIN roles r ON r.id = ur.role_id
     WHERE ur.user_id = $1
     ORDER BY r.id ASC`,
    [userId]
  );

  const roles: RoleName[] = [];
  for (const row of res.rows) {
    if (
      row.name === "customer" ||
      row.name === "seller" ||
      row.name === "admin" ||
      row.name === "staff" ||
      row.name === "superadmin"
    ) {
      roles.push(row.name);
    }
  }
  if (!roles.includes("customer")) {
    roles.unshift("customer");
  }
  return roles;
}

export async function grantUserRole(
  userId: number,
  roleName: RoleName,
  assignedBy: number | null
): Promise<void> {
  await ensureUsersSchema();
  await getDb().query(
    `INSERT INTO user_roles (user_id, role_id, assigned_by)
     SELECT $1, id, $3 FROM roles WHERE name = $2
     ON CONFLICT (user_id, role_id) DO NOTHING`,
    [userId, roleName, assignedBy]
  );
}

export async function revokeUserRole(
  userId: number,
  roleName: Exclude<RoleName, "customer">
): Promise<void> {
  await ensureUsersSchema();
  await getDb().query(
    `DELETE FROM user_roles
     WHERE user_id = $1
       AND role_id = (SELECT id FROM roles WHERE name = $2 LIMIT 1)`,
    [userId, roleName]
  );
}

export async function createUserAccount(input: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  companyOrganization: string;
  contactNo: string;
  ipAddress?: string;
}): Promise<
  { user: PublicUser; verificationToken: string } | { duplicateEmail: true }
> {
  await ensureUsersSchema();
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();

  const existing = await db.query(
    "SELECT 1 FROM users WHERE LOWER(email) = $1 LIMIT 1",
    [normalizedEmail]
  );
  if (existing.rows.length > 0) {
    return { duplicateEmail: true };
  }

  const passwordHash = await hashPassword(input.password);
  const verificationToken = crypto.randomBytes(32).toString("hex");
  const verificationTokenHash = hashToken(verificationToken);
  const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  try {
    const result = await db.query(
      `INSERT INTO users (
         first_name, last_name, email, password_hash, company_organization, contact_no,
         email_verification_token_hash, email_verification_expires_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, first_name, last_name, email, company_organization, contact_no,
                 email_verified_at, created_at`,
      [
        input.firstName,
        input.lastName,
        normalizedEmail,
        passwordHash,
        input.companyOrganization,
        input.contactNo,
        verificationTokenHash,
        verificationExpiresAt.toISOString(),
      ]
    );

    const user = mapPublicUser(result.rows[0]);
    await grantUserRole(user.id, "customer", null);

    await writeAuditLog({
      actorUserId: user.id,
      action: "auth.user_registered",
      targetType: "user",
      targetId: user.id,
      ipAddress: input.ipAddress,
      metadata: { email: user.email },
    });

    return { user, verificationToken };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "23505"
    ) {
      return { duplicateEmail: true };
    }
    throw error;
  }
}

export async function issueEmailVerificationToken(
  userId: number
): Promise<{ rawToken: string; expiresAt: string }> {
  await ensureUsersSchema();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  await getDb().query(
    `UPDATE users
     SET email_verification_token_hash = $2,
         email_verification_expires_at = $3,
         updated_at = NOW()
     WHERE id = $1`,
    [userId, tokenHash, expiresAt]
  );

  return { rawToken, expiresAt };
}

export async function verifyEmailWithToken(
  rawToken: string,
  expectedUserId?: number,
  ipAddress?: string
): Promise<PublicUser | null> {
  if (!/^[a-f0-9]{64}$/i.test(rawToken.trim())) return null;
  await ensureUsersSchema();
  const tokenHash = hashToken(rawToken.trim());

  const params: unknown[] = [tokenHash];
  const userFilter = expectedUserId
    ? `AND id = $2`
    : "";
  if (expectedUserId) params.push(expectedUserId);

  const result = await getDb().query(
    `UPDATE users
     SET email_verified_at = COALESCE(email_verified_at, NOW()),
         email_verification_token_hash = NULL,
         email_verification_expires_at = NULL,
         updated_at = NOW()
     WHERE email_verification_token_hash = $1
       AND email_verification_expires_at > NOW()
       ${userFilter}
     RETURNING id, first_name, last_name, email, company_organization, contact_no,
               email_verified_at, created_at`,
    params
  );

  if (result.rows.length === 0) return null;
  const user = mapPublicUser(result.rows[0]);

  await writeAuditLog({
    actorUserId: user.id,
    action: "auth.email_verified",
    targetType: "user",
    targetId: user.id,
    ipAddress,
    metadata: { email: user.email },
  });

  return user;
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<PublicUser | null> {
  await ensureUsersSchema();
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();

  const result = await db.query(
    `SELECT id, first_name, last_name, email, password_hash,
            company_organization, contact_no, email_verified_at, created_at
     FROM users
     WHERE LOWER(email) = $1 AND disabled_at IS NULL
     LIMIT 1`,
    [normalizedEmail]
  );

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  const valid = await verifyPassword(password, String(row.password_hash ?? ""));
  if (!valid) return null;

  return mapPublicUser(row);
}

export async function createUserSession(
  userId: number,
  options?: { rememberMe?: boolean; days?: number; teamLogin?: boolean }
): Promise<{ rawToken: string; maxAgeSeconds: number }> {
  await ensureUsersSchema();
  const db = getDb();

  const days = options?.days ?? (options?.rememberMe ? 30 : 1);
  const maxAgeSeconds = days * 24 * 60 * 60;
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000);

  await db.query("DELETE FROM user_sessions WHERE expires_at <= NOW()");
  await db.query(
    `INSERT INTO user_sessions (user_id, token_hash, expires_at, team_login)
     VALUES ($1, $2, $3, $4)`,
    [userId, tokenHash, expiresAt.toISOString(), options?.teamLogin ?? false]
  );

  return { rawToken, maxAgeSeconds };
}

export async function getUserBySessionToken(
  rawToken: string
): Promise<PublicUser | null> {
  await ensureUsersSchema();
  const db = getDb();
  const tokenHash = hashToken(rawToken);

  const result = await db.query(
    `SELECT u.id, u.first_name, u.last_name, u.email,
            u.company_organization, u.contact_no, u.email_verified_at, u.created_at
     FROM user_sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW() AND u.disabled_at IS NULL
     LIMIT 1`,
    [tokenHash]
  );

  if (result.rows.length === 0) return null;
  return mapPublicUser(result.rows[0]);
}

export async function revokeUserSession(rawToken: string): Promise<void> {
  await ensureUsersSchema();
  const tokenHash = hashToken(rawToken);
  await getDb().query("DELETE FROM user_sessions WHERE token_hash = $1", [
    tokenHash,
  ]);
}
