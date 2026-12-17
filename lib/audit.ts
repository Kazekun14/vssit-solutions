import "server-only";

import { getDb } from "./db";
import type { AuditLogEntry } from "./store-types";

export async function writeAuditLog(entry: {
  actorUserId: number | null;
  action: string;
  targetType: string;
  targetId?: string | number;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await getDb().query(
      `INSERT INTO audit_logs (actor_user_id, action, target_type, target_id, ip_address, metadata)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
      [
        entry.actorUserId,
        entry.action.slice(0, 80),
        entry.targetType.slice(0, 40),
        String(entry.targetId ?? "").slice(0, 64),
        (entry.ipAddress ?? "").slice(0, 64),
        JSON.stringify(entry.metadata ?? {}),
      ]
    );
  } catch (err) {
    console.error("writeAuditLog error:", err);
  }
}

export async function getRecentAuditLogs(limit = 40): Promise<AuditLogEntry[]> {
  const safeLimit = Math.min(Math.max(1, limit), 200);
  const result = await getDb().query(
    `SELECT a.id, a.actor_user_id, u.email AS actor_email, a.action,
            a.target_type, a.target_id, a.ip_address, a.metadata, a.created_at
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.actor_user_id
     ORDER BY a.created_at DESC, a.id DESC
     LIMIT $1`,
    [safeLimit]
  );

  return result.rows.map((row) => ({
    id: Number(row.id),
    actorUserId: row.actor_user_id === null ? null : Number(row.actor_user_id),
    actorEmail: row.actor_email ? String(row.actor_email) : undefined,
    action: String(row.action),
    targetType: String(row.target_type),
    targetId: String(row.target_id ?? ""),
    ipAddress: String(row.ip_address ?? ""),
    metadata:
      row.metadata && typeof row.metadata === "object"
        ? (row.metadata as Record<string, unknown>)
        : {},
    createdAt: new Date(String(row.created_at)).toISOString(),
  }));
}
