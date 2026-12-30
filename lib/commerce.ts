import "server-only";

import crypto from "node:crypto";
import { writeAuditLog } from "./audit";
import { getDb } from "./db";
import {
  isPayMongoConfigured,
  retrievePayMongoCheckoutSession,
} from "./paymongo";
import {
  ensureStoreSchemaAndSeed,
  getAllStoreProducts,
  getStoreProductInternalById,
  type StoreProductInternal,
} from "./store";
import type {
  BillingInterval,
  CustomerDownloadRecord,
  CustomerLicenseSummary,
  CustomerOrderSummary,
  CustomerProductEntitlement,
  DeliveryType,
  LicenseStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductButtonState,
  PublisherType,
  StoreProduct,
} from "./store-types";

export function hasLivePaymentGateway(): boolean {
  return Boolean(
    process.env.PAYMONGO_SECRET_KEY?.trim() ||
      process.env.STRIPE_SECRET_KEY?.trim()
  );
}

export function isSandboxPaymentConfirmationEnabled(): boolean {
  if (hasLivePaymentGateway()) return false;
  return process.env.ALLOW_SANDBOX_PAYMENT_CONFIRM !== "false";
}

function generateOrderReference(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `VSEC-${y}${m}${d}-${rand}`;
}

/**
 * Generates an entitlement key tailored to the product's configured licensing scheme
 * without overriding specialized product-specific license formats.
 */
function generateSchemeLicenseKey(licensingScheme: string): string {
  const seg = () => crypto.randomBytes(2).toString("hex").toUpperCase();
  switch (licensingScheme) {
    case "starstream_encrypted_iso":
      return `SSISO-${seg()}-${seg()}-${seg()}`;
    case "starstream_app_license":
      return `SSAPP-${seg()}-${seg()}-${seg()}`;
    case "radiust_isp_license":
      return `RADT-${seg()}-${seg()}-${seg()}`;
    case "visiondns_turnkey_license":
      return `VDNS-${seg()}-${seg()}-${seg()}`;
    case "ai_swarm_consultancy_license":
      return `AISW-${seg()}-${seg()}-${seg()}`;
    default:
      return `VSEC-${seg()}-${seg()}-${seg()}`;
  }
}

function computeLicenseExpiration(interval: BillingInterval): string | null {
  const now = Date.now();
  if (interval === "annual") {
    return new Date(now + 365 * 24 * 60 * 60 * 1000).toISOString();
  }
  if (interval === "monthly") {
    return new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();
  }
  return null;
}

function getDeliveryType(downloadUrl: string): DeliveryType {
  if (!downloadUrl) return "license-kit";
  if (downloadUrl.startsWith("/api/uploads/packages/")) return "package";
  return "external";
}

function normalizeLicenseStatus(
  rawStatus: string,
  expiresAt: string | null
): LicenseStatus {
  if (rawStatus === "suspended" || rawStatus === "revoked") return rawStatus;
  if (rawStatus === "expired") return "expired";
  if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
    return "expired";
  }
  return "active";
}

function mapOrderSummaryRow(row: Record<string, unknown>): CustomerOrderSummary {
  const methodRaw = row.payment_method ? String(row.payment_method) : null;
  const paymentMethod: PaymentMethod | null =
    methodRaw === "gcash" ||
    methodRaw === "card" ||
    methodRaw === "bank_transfer"
      ? methodRaw
      : null;

  return {
    id: Number(row.order_id ?? row.id),
    orderReference: String(row.order_reference),
    status: String(row.order_status ?? row.status) as OrderStatus,
    subtotalCentavos: Number(row.subtotal_centavos ?? 0),
    discountCentavos: Number(row.discount_centavos ?? 0),
    taxCentavos: Number(row.tax_centavos ?? 0),
    totalCentavos: Number(row.total_centavos ?? 0),
    currency: String(row.currency ?? "PHP"),
    billingName: String(row.billing_name ?? ""),
    billingCompany: String(row.billing_company ?? ""),
    billingPhone: String(row.billing_phone ?? ""),
    paidAt: row.paid_at ? new Date(String(row.paid_at)).toISOString() : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
    productId: Number(row.product_id),
    productSlug: String(row.product_slug ?? ""),
    productName: String(row.product_name_snapshot ?? row.product_name ?? ""),
    publisherName: String(row.publisher_name_snapshot ?? ""),
    licenseType: String(row.license_type_snapshot ?? ""),
    quantity: Number(row.quantity ?? 1),
    paymentId: row.payment_id ? Number(row.payment_id) : null,
    paymentProvider: String(row.payment_provider ?? "local_sandbox"),
    paymentMethod,
    paymentAccountHint: String(row.payment_account_hint ?? ""),
    paymentStatus: row.payment_status
      ? (String(row.payment_status) as PaymentStatus)
      : null,
    paymentFailureReason: String(row.payment_failure_reason ?? ""),
  };
}

function mapLicenseSummaryRow(
  row: Record<string, unknown>,
  lastDownloadedVersionByProduct: Map<number, string>
): CustomerLicenseSummary {
  const expiresAt = row.expires_at
    ? new Date(String(row.expires_at)).toISOString()
    : null;
  const status = normalizeLicenseStatus(String(row.status), expiresAt);
  const productId = Number(row.product_id);
  const productVersion = String(row.product_version ?? "1.0.0");
  const lastDlVersion = lastDownloadedVersionByProduct.get(productId);
  const updateAvailable =
    status === "active" &&
    Boolean(lastDlVersion) &&
    lastDlVersion !== productVersion;

  return {
    id: Number(row.id),
    productId,
    productSlug: String(row.product_slug ?? ""),
    productName: String(row.product_name ?? ""),
    productVersion,
    productIconUrl: String(row.product_icon_url ?? ""),
    productDeliveryType: getDeliveryType(String(row.product_download_url ?? "")),
    publisherName: String(row.publisher_name ?? ""),
    publisherType: (row.publisher_type === "official"
      ? "official"
      : "third_party") as PublisherType,
    orderReference: String(row.order_reference ?? ""),
    licenseKey: String(row.license_key),
    licenseType: String(row.license_type ?? ""),
    licensingScheme: String(row.licensing_scheme ?? "visualsec_standard"),
    status,
    maxActivations: Number(row.max_activations ?? 1),
    activeActivationsCount: Number(row.active_activations_count ?? 0),
    issuedVersion: String(row.issued_version ?? "1.0.0"),
    issuedAt: new Date(String(row.issued_at)).toISOString(),
    expiresAt,
    restrictionReason: String(row.restriction_reason ?? ""),
    releaseNotes: String(row.release_notes ?? ""),
    updateAvailable,
  };
}

/**
 * Step 10 of secure payment workflow:
 * Creates a pending Order + OrderItem + Pending Payment inside a transaction.
 * Never issues a license or grants download access while payment is pending.
 */
export async function createPendingCheckoutOrder(input: {
  userId: number;
  productId: number;
  paymentMethod: PaymentMethod;
  paymentAccountHint: string;
  billingName: string;
  billingCompany: string;
  billingPhone: string;
  idempotencyKey?: string;
  isRenewal?: boolean;
  additionalLicense?: boolean;
  ipAddress?: string;
}): Promise<
  | {
      order: CustomerOrderSummary;
      sandboxMode: boolean;
      reusedExisting: boolean;
    }
  | { error: string; statusCode: number; code: string }
> {
  await ensureStoreSchemaAndSeed();
  const product = await getStoreProductInternalById(input.productId);

  if (!product || product.status !== "published") {
    return {
      error: "This product is currently unavailable for purchase.",
      statusCode: 404,
      code: "PRODUCT_UNAVAILABLE",
    };
  }

  if (product.pricingModel !== "paid" || product.priceCentavos <= 0) {
    return {
      error: "This product is free and does not require checkout.",
      statusCode: 400,
      code: "FREE_PRODUCT",
    };
  }

  const db = getDb();
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    // 1. Check idempotency key first (scoped strictly to this user)
    if (input.idempotencyKey) {
      const existingByKey = await client.query(
        `SELECT o.id AS order_id, o.order_reference, o.status AS order_status,
                o.subtotal_centavos, o.discount_centavos, o.tax_centavos,
                o.total_centavos, o.currency, o.billing_name, o.billing_company,
                o.billing_phone, o.paid_at, o.created_at,
                oi.product_id, oi.product_name_snapshot, oi.publisher_name_snapshot,
                oi.license_type_snapshot, oi.quantity,
                p.slug AS product_slug,
                pay.id AS payment_id, pay.provider AS payment_provider,
                pay.payment_method, pay.payment_account_hint,
                pay.status AS payment_status, pay.failure_reason AS payment_failure_reason
         FROM orders o
         INNER JOIN order_items oi ON oi.order_id = o.id
         INNER JOIN products p ON p.id = oi.product_id
         LEFT JOIN LATERAL (
           SELECT * FROM payments WHERE order_id = o.id ORDER BY created_at DESC, id DESC LIMIT 1
         ) pay ON TRUE
         WHERE o.user_id = $1 AND o.idempotency_key = $2
         LIMIT 1`,
        [input.userId, input.idempotencyKey]
      );
      if (existingByKey.rows.length > 0) {
        await client.query("COMMIT");
        return {
          order: mapOrderSummaryRow(existingByKey.rows[0]),
          sandboxMode: isSandboxPaymentConfirmationEnabled(),
          reusedExisting: true,
        };
      }
    }

    // 2. Check existing customer licenses for duplicate prevention / renewal eligibility
    const licRes = await client.query(
      `SELECT id, status, expires_at
       FROM licenses
       WHERE user_id = $1 AND product_id = $2
       ORDER BY issued_at DESC
       LIMIT 1`,
      [input.userId, product.id]
    );

    let renewedLicenseId: number | null = null;
    if (licRes.rows.length > 0) {
      const lic = licRes.rows[0];
      const expiresAt = lic.expires_at
        ? new Date(String(lic.expires_at)).toISOString()
        : null;
      const normStatus = normalizeLicenseStatus(String(lic.status), expiresAt);

      if (normStatus === "suspended" || normStatus === "revoked") {
        await client.query("ROLLBACK");
        return {
          error:
            "Your license for this product is currently restricted. Contact VisualSec support.",
          statusCode: 403,
          code: "LICENSE_RESTRICTED",
        };
      }

      if (normStatus === "active") {
        if (!product.supportsMultipleLicenses || !input.additionalLicense) {
          await client.query("ROLLBACK");
          return {
            error:
              "You already own an active license for this product. Access it from My Licenses or download directly.",
            statusCode: 409,
            code: "PRODUCT_ALREADY_PURCHASED",
          };
        }
      }

      if (normStatus === "expired") {
        renewedLicenseId = Number(lic.id);
      }
    }

    // 3. Check if an open pending order already exists for this user + product -> update & reuse instead of duplicating
    const existingPendingRes = await client.query(
      `SELECT o.id AS order_id, pay.id AS payment_id
       FROM orders o
       INNER JOIN order_items oi ON oi.order_id = o.id
       LEFT JOIN LATERAL (
         SELECT id FROM payments WHERE order_id = o.id ORDER BY created_at DESC, id DESC LIMIT 1
       ) pay ON TRUE
       WHERE o.user_id = $1
         AND oi.product_id = $2
         AND o.status = 'pending'
       ORDER BY o.created_at DESC
       LIMIT 1
       FOR UPDATE OF o`,
      [input.userId, product.id]
    );

    const provider = isPayMongoConfigured()
      ? "paymongo"
      : hasLivePaymentGateway()
        ? "live_gateway"
        : "local_sandbox";
    const orderIdempotencyKey =
      input.idempotencyKey || crypto.randomBytes(16).toString("hex");

    let orderId: number;
    if (existingPendingRes.rows.length > 0) {
      orderId = Number(existingPendingRes.rows[0].order_id);
      const existingPayId = existingPendingRes.rows[0].payment_id
        ? Number(existingPendingRes.rows[0].payment_id)
        : null;

      // Refresh authoritative price snapshot and billing/payment info on the pending order
      await client.query(
        `UPDATE orders
         SET subtotal_centavos = $2,
             total_centavos = $2,
             currency = $3,
             billing_name = $4,
             billing_company = $5,
             billing_phone = $6,
             updated_at = NOW()
         WHERE id = $1`,
        [
          orderId,
          product.priceCentavos,
          product.currency,
          input.billingName,
          input.billingCompany,
          input.billingPhone,
        ]
      );
      await client.query(
        `UPDATE order_items
         SET unit_price_centavos = $2, total_price_centavos = $2, currency = $3
         WHERE order_id = $1`,
        [orderId, product.priceCentavos, product.currency]
      );

      if (existingPayId) {
        await client.query(
          `UPDATE payments
           SET provider = $6,
               payment_method = $2,
               payment_account_hint = $3,
               amount_centavos = $4,
               currency = $5,
               status = 'pending',
               failure_reason = '',
               updated_at = NOW()
           WHERE id = $1`,
          [
            existingPayId,
            input.paymentMethod,
            input.paymentAccountHint,
            product.priceCentavos,
            product.currency,
            provider,
          ]
        );
      }
    } else {
      const orderRef = generateOrderReference();
      const orderInsert = await client.query<{ id: number }>(
        `INSERT INTO orders (
           order_reference, user_id, status,
           subtotal_centavos, discount_centavos, tax_centavos, total_centavos,
           currency, billing_name, billing_company, billing_phone, idempotency_key
         )
         VALUES ($1, $2, 'pending', $3, 0, 0, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          orderRef,
          input.userId,
          product.priceCentavos,
          product.currency,
          input.billingName,
          input.billingCompany,
          input.billingPhone,
          orderIdempotencyKey,
        ]
      );
      orderId = orderInsert.rows[0].id;

      await client.query(
        `INSERT INTO order_items (
           order_id, product_id, product_name_snapshot, publisher_name_snapshot,
           license_type_snapshot, quantity, unit_price_centavos, total_price_centavos,
           currency, is_renewal, renewed_license_id
         )
         VALUES ($1, $2, $3, $4, $5, 1, $6, $6, $7, $8, $9)`,
        [
          orderId,
          product.id,
          product.name,
          product.publisher,
          product.licenseType,
          product.priceCentavos,
          product.currency,
          Boolean(input.isRenewal || renewedLicenseId),
          renewedLicenseId,
        ]
      );

      const paymentIdem = `pay-${crypto.randomBytes(16).toString("hex")}`;
      await client.query(
        `INSERT INTO payments (
           order_id, user_id, provider, payment_method, payment_account_hint,
           amount_centavos, currency, status, provider_reference, idempotency_key
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', $8, $9)`,
        [
          orderId,
          input.userId,
          provider,
          input.paymentMethod,
          input.paymentAccountHint,
          product.priceCentavos,
          product.currency,
          `${provider.toUpperCase()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
          paymentIdem,
        ]
      );
    }

    const summaryRes = await client.query(
      `SELECT o.id AS order_id, o.order_reference, o.status AS order_status,
              o.subtotal_centavos, o.discount_centavos, o.tax_centavos,
              o.total_centavos, o.currency, o.billing_name, o.billing_company,
              o.billing_phone, o.paid_at, o.created_at,
              oi.product_id, oi.product_name_snapshot, oi.publisher_name_snapshot,
              oi.license_type_snapshot, oi.quantity,
              p.slug AS product_slug,
              pay.id AS payment_id, pay.provider AS payment_provider,
              pay.payment_method, pay.payment_account_hint,
              pay.status AS payment_status, pay.failure_reason AS payment_failure_reason
       FROM orders o
       INNER JOIN order_items oi ON oi.order_id = o.id
       INNER JOIN products p ON p.id = oi.product_id
       LEFT JOIN LATERAL (
         SELECT * FROM payments WHERE order_id = o.id ORDER BY created_at DESC, id DESC LIMIT 1
       ) pay ON TRUE
       WHERE o.id = $1
       LIMIT 1`,
      [orderId]
    );

    await client.query("COMMIT");

    const orderSummary = mapOrderSummaryRow(summaryRes.rows[0]);
    await writeAuditLog({
      actorUserId: input.userId,
      action: "order.pending_created",
      targetType: "order",
      targetId: orderSummary.id,
      ipAddress: input.ipAddress,
      metadata: {
        orderReference: orderSummary.orderReference,
        productId: product.id,
        totalCentavos: orderSummary.totalCentavos,
        currency: orderSummary.currency,
        paymentMethod: input.paymentMethod,
        provider,
      },
    });

    return {
      order: orderSummary,
      sandboxMode: isSandboxPaymentConfirmationEnabled(),
      reusedExisting: existingPendingRes.rows.length > 0,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Steps 12–15: Server-side payment verification & idempotent license issuance.
 * Locks payment row FOR UPDATE to prevent double-issuance or race conditions.
 */
export async function verifyPaymentAndFinalizeOrder(input: {
  paymentId: number;
  actorUserId: number | null; // null only when verified via signed webhook
  outcome: "verified" | "failed" | "cancelled" | "refunded";
  failureReason?: string;
  viaWebhook?: boolean;
  ipAddress?: string;
}): Promise<
  | {
      order: CustomerOrderSummary;
      license: CustomerLicenseSummary | null;
    }
  | { error: string; statusCode: number }
> {
  await ensureStoreSchemaAndSeed();
  const db = getDb();
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const payRes = await client.query(
      `SELECT pay.*, o.order_reference, o.status AS order_status,
              o.subtotal_centavos, o.discount_centavos, o.tax_centavos,
              o.total_centavos, o.currency AS order_currency,
              o.billing_name, o.billing_company, o.billing_phone,
              o.paid_at, o.created_at AS order_created_at
       FROM payments pay
       INNER JOIN orders o ON o.id = pay.order_id
       WHERE pay.id = $1
       FOR UPDATE OF pay, o`,
      [input.paymentId]
    );

    if (payRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return { error: "Payment transaction not found.", statusCode: 404 };
    }

    const pay = payRes.rows[0];
    const ownerUserId = Number(pay.user_id);
    const orderId = Number(pay.order_id);

    // Ownership / IDOR protection
    if (!input.viaWebhook && input.actorUserId !== ownerUserId) {
      await client.query("ROLLBACK");
      return {
        error: "You do not have permission to access this payment.",
        statusCode: 403,
      };
    }

    // Refuse non-webhook confirmation when live payment gateway is required or sandbox disabled
    if (
      !input.viaWebhook &&
      input.outcome === "verified" &&
      !isSandboxPaymentConfirmationEnabled()
    ) {
      await client.query("ROLLBACK");
      return {
        error:
          "Direct payment confirmation is disabled. Payments must be verified by the configured payment provider webhook.",
        statusCode: 503,
      };
    }

    const itemRes = await client.query(
      `SELECT oi.*, p.slug AS product_slug, p.version AS product_version,
              p.icon_url AS product_icon_url, p.download_url AS product_download_url,
              p.publisher_type, p.licensing_scheme, p.billing_interval,
              p.max_activations, p.release_notes
       FROM order_items oi
       INNER JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = $1
       LIMIT 1`,
      [orderId]
    );

    if (itemRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return { error: "Order item not found.", statusCode: 404 };
    }

    const item = itemRes.rows[0];
    const orderItemId = Number(item.id);
    const productId = Number(item.product_id);
    const currentPaymentStatus = String(pay.status);

    let licenseRow: Record<string, unknown> | null = null;

    if (input.outcome === "verified") {
      if (currentPaymentStatus === "refunded") {
        await client.query("ROLLBACK");
        return {
          error: "Refunded payments cannot be verified.",
          statusCode: 409,
        };
      }

      if (currentPaymentStatus !== "verified") {
        await client.query(
          `UPDATE payments
           SET status = 'verified', failure_reason = '', verified_at = NOW(), updated_at = NOW()
           WHERE id = $1`,
          [input.paymentId]
        );
        await client.query(
          `UPDATE orders
           SET status = 'paid', paid_at = COALESCE(paid_at, NOW()), updated_at = NOW()
           WHERE id = $1`,
          [orderId]
        );
      }

      // Idempotent license issuance (unique order_item_id prevents duplicates)
      const existingLicRes = await client.query(
        "SELECT * FROM licenses WHERE order_item_id = $1 LIMIT 1",
        [orderItemId]
      );

      if (existingLicRes.rows.length > 0) {
        licenseRow = existingLicRes.rows[0];
      } else if (item.is_renewal && item.renewed_license_id) {
        const nextExpiry = computeLicenseExpiration(
          (item.billing_interval === "annual" || item.billing_interval === "monthly"
            ? item.billing_interval
            : "annual") as BillingInterval
        );
        const renewed = await client.query(
          `UPDATE licenses
           SET status = 'active',
               expires_at = $2,
               issued_version = $3,
               restriction_reason = '',
               updated_at = NOW()
           WHERE id = $1 AND user_id = $4
           RETURNING *`,
          [
            Number(item.renewed_license_id),
            nextExpiry,
            String(item.product_version ?? "1.0.0"),
            ownerUserId,
          ]
        );
        licenseRow = renewed.rows[0] ?? null;
      }

      if (!licenseRow) {
        const licensingScheme = String(item.licensing_scheme ?? "visualsec_standard");
        const licenseKey = generateSchemeLicenseKey(licensingScheme);
        const billingInterval = (
          item.billing_interval === "annual" || item.billing_interval === "monthly"
            ? item.billing_interval
            : "one_time"
        ) as BillingInterval;
        const expiresAt = computeLicenseExpiration(billingInterval);

        const insertedLic = await client.query(
          `INSERT INTO licenses (
             user_id, product_id, order_item_id, license_key, license_type,
             licensing_scheme, status, max_activations, issued_version, expires_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, 'active', $7, $8, $9)
           ON CONFLICT (order_item_id) DO NOTHING
           RETURNING *`,
          [
            ownerUserId,
            productId,
            orderItemId,
            licenseKey,
            String(item.license_type_snapshot),
            licensingScheme,
            Math.max(1, Number(item.max_activations ?? 1)),
            String(item.product_version ?? "1.0.0"),
            expiresAt,
          ]
        );

        if (insertedLic.rows.length > 0) {
          licenseRow = insertedLic.rows[0];
        } else {
          const fallback = await client.query(
            "SELECT * FROM licenses WHERE order_item_id = $1 LIMIT 1",
            [orderItemId]
          );
          licenseRow = fallback.rows[0] ?? null;
        }
      }
    } else if (input.outcome === "failed" || input.outcome === "cancelled") {
      if (currentPaymentStatus === "verified") {
        await client.query("ROLLBACK");
        return {
          error: "A verified payment cannot be marked failed or cancelled.",
          statusCode: 409,
        };
      }
      const reason =
        input.failureReason ||
        (input.outcome === "cancelled"
          ? "Payment was cancelled by the customer."
          : "Payment authorization did not succeed.");
      await client.query(
        `UPDATE payments
         SET status = $2::text, failure_reason = $3, updated_at = NOW()
         WHERE id = $1`,
        [input.paymentId, input.outcome, reason]
      );
      await client.query(
        `UPDATE orders
         SET status = $2::text, updated_at = NOW()
         WHERE id = $1`,
        [orderId, input.outcome]
      );
    } else if (input.outcome === "refunded") {
      await client.query(
        `UPDATE payments
         SET status = 'refunded', failure_reason = $2, updated_at = NOW()
         WHERE id = $1`,
        [input.paymentId, input.failureReason || "Order refunded."]
      );
      await client.query(
        `UPDATE orders
         SET status = 'refunded', updated_at = NOW()
         WHERE id = $1`,
        [orderId]
      );
      await client.query(
        `UPDATE licenses
         SET status = 'revoked',
             restriction_reason = 'License revoked due to order refund.',
             updated_at = NOW()
         WHERE order_item_id = $1`,
        [orderItemId]
      );
    }

    const finalOrderRes = await client.query(
      `SELECT o.id AS order_id, o.order_reference, o.status AS order_status,
              o.subtotal_centavos, o.discount_centavos, o.tax_centavos,
              o.total_centavos, o.currency, o.billing_name, o.billing_company,
              o.billing_phone, o.paid_at, o.created_at,
              oi.product_id, oi.product_name_snapshot, oi.publisher_name_snapshot,
              oi.license_type_snapshot, oi.quantity,
              p.slug AS product_slug,
              pay.id AS payment_id, pay.provider AS payment_provider,
              pay.payment_method, pay.payment_account_hint,
              pay.status AS payment_status, pay.failure_reason AS payment_failure_reason
       FROM orders o
       INNER JOIN order_items oi ON oi.order_id = o.id
       INNER JOIN products p ON p.id = oi.product_id
       INNER JOIN payments pay ON pay.id = $2
       WHERE o.id = $1
       LIMIT 1`,
      [orderId, input.paymentId]
    );

    await client.query("COMMIT");

    const orderSummary = mapOrderSummaryRow(finalOrderRes.rows[0]);
    const licenseSummary = licenseRow
      ? mapLicenseSummaryRow(
          {
            ...licenseRow,
            product_slug: item.product_slug,
            product_name: item.product_name_snapshot,
            product_version: item.product_version,
            product_icon_url: item.product_icon_url,
            product_download_url: item.product_download_url,
            publisher_name: item.publisher_name_snapshot,
            publisher_type: item.publisher_type,
            order_reference: orderSummary.orderReference,
            release_notes: item.release_notes,
            active_activations_count: 0,
          },
          new Map()
        )
      : null;

    await writeAuditLog({
      actorUserId: input.actorUserId ?? ownerUserId,
      action: `payment.${input.outcome}`,
      targetType: "payment",
      targetId: input.paymentId,
      ipAddress: input.ipAddress,
      metadata: {
        orderReference: orderSummary.orderReference,
        productId,
        viaWebhook: Boolean(input.viaWebhook),
        licenseKeyIssued: licenseSummary ? licenseSummary.licenseKey : null,
      },
    });

    return { order: orderSummary, license: licenseSummary };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function authorizeUserProductDownload(
  userId: number | null,
  productId: number
): Promise<
  | {
      ok: true;
      product: StoreProductInternal;
      license: CustomerLicenseSummary | null;
      orderReference: string | null;
      releaseId: number | null;
    }
  | { ok: false; statusCode: number; code: string; error: string }
> {
  await ensureStoreSchemaAndSeed();
  const product = await getStoreProductInternalById(productId);

  if (!product || product.status !== "published") {
    return {
      ok: false,
      statusCode: 404,
      code: "PRODUCT_UNAVAILABLE",
      error: "This product is unavailable for download.",
    };
  }

  const db = getDb();
  const relRes = await db.query<{ id: number }>(
    `SELECT id FROM product_releases
     WHERE product_id = $1 AND storage_zone <> 'quarantine'
     ORDER BY created_at DESC, id DESC
     LIMIT 1`,
    [product.id]
  );
  const releaseId = relRes.rows[0]?.id ?? null;

  if (product.pricingModel === "free" || product.priceCentavos <= 0 || !userId) {
    return { ok: true, product, license: null, orderReference: null, releaseId };
  }

  // Attach active verified license if this user already owns one
  const licRes = await db.query(
    `SELECT l.*, o.order_reference, o.status AS order_status,
            pay.status AS payment_status,
            p.slug AS product_slug, p.name AS product_name,
            p.version AS product_version, p.icon_url AS product_icon_url,
            p.download_url AS product_download_url, p.publisher AS publisher_name,
            p.publisher_type, p.release_notes,
            (SELECT COUNT(*) FROM license_activations la WHERE la.license_id = l.id AND la.status = 'active') AS active_activations_count
     FROM licenses l
     INNER JOIN order_items oi ON oi.id = l.order_item_id
     INNER JOIN orders o ON o.id = oi.order_id
     INNER JOIN products p ON p.id = l.product_id
     LEFT JOIN LATERAL (
       SELECT status FROM payments WHERE order_id = o.id ORDER BY verified_at DESC NULLS LAST, created_at DESC LIMIT 1
     ) pay ON TRUE
     WHERE l.user_id = $1 AND l.product_id = $2
     ORDER BY l.issued_at DESC
     LIMIT 1`,
    [userId, product.id]
  );

  if (licRes.rows.length > 0) {
    const row = licRes.rows[0];
    const mapped = mapLicenseSummaryRow(row, new Map());

    if (
      mapped.status === "active" &&
      String(row.order_status) === "paid" &&
      String(row.payment_status) === "verified"
    ) {
      return {
        ok: true,
        product,
        license: mapped,
        orderReference: String(row.order_reference),
        releaseId,
      };
    }
  }

  // Software installers can be downloaded before purchase; activation requires a license key.
  return {
    ok: true,
    product,
    license: null,
    orderReference: null,
    releaseId,
  };
}

export async function recordCustomerDownload(input: {
  userId: number | null;
  productId: number;
  releaseId: number | null;
  licenseId: number | null;
  versionDownloaded: string;
  ipAddress: string;
  userAgent: string;
}): Promise<number> {
  const db = getDb();
  await db.query(
    `INSERT INTO downloads (
       user_id, product_id, release_id, license_id,
       version_downloaded, ip_address, user_agent
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      input.userId,
      input.productId,
      input.releaseId,
      input.licenseId,
      input.versionDownloaded.slice(0, 40),
      input.ipAddress.slice(0, 64),
      input.userAgent.slice(0, 300),
    ]
  );

  const countRes = await db.query<{ downloads_count: number }>(
    `UPDATE products
     SET downloads_count = downloads_count + 1, updated_at = NOW()
     WHERE id = $1
     RETURNING downloads_count`,
    [input.productId]
  );
  return Number(countRes.rows[0]?.downloads_count ?? 0);
}

/**
 * Computes authoritative dynamic button states for every published product for a signed-in user.
 */
export async function getCustomerAccountData(userId: number): Promise<{
  licenses: CustomerLicenseSummary[];
  orders: CustomerOrderSummary[];
  downloads: CustomerDownloadRecord[];
  entitlements: Record<number, CustomerProductEntitlement>;
}> {
  await ensureStoreSchemaAndSeed();
  const db = getDb();

  const [ordersRes, licensesRes, downloadsRes, productsMetaRes] =
    await Promise.all([
      db.query(
        `SELECT o.id AS order_id, o.order_reference, o.status AS order_status,
                o.subtotal_centavos, o.discount_centavos, o.tax_centavos,
                o.total_centavos, o.currency, o.billing_name, o.billing_company,
                o.billing_phone, o.paid_at, o.created_at,
                oi.product_id, oi.product_name_snapshot, oi.publisher_name_snapshot,
                oi.license_type_snapshot, oi.quantity,
                p.slug AS product_slug,
                pay.id AS payment_id, pay.provider AS payment_provider,
                pay.payment_method, pay.payment_account_hint,
                pay.status AS payment_status, pay.failure_reason AS payment_failure_reason
         FROM orders o
         INNER JOIN order_items oi ON oi.order_id = o.id
         INNER JOIN products p ON p.id = oi.product_id
         LEFT JOIN LATERAL (
           SELECT * FROM payments WHERE order_id = o.id ORDER BY created_at DESC, id DESC LIMIT 1
         ) pay ON TRUE
         WHERE o.user_id = $1
         ORDER BY o.created_at DESC, o.id DESC`,
        [userId]
      ),
      db.query(
        `SELECT l.*, o.order_reference,
                p.slug AS product_slug, p.name AS product_name,
                p.version AS product_version, p.icon_url AS product_icon_url,
                p.download_url AS product_download_url, p.publisher AS publisher_name,
                p.publisher_type, p.release_notes,
                (SELECT COUNT(*) FROM license_activations la WHERE la.license_id = l.id AND la.status = 'active') AS active_activations_count
         FROM licenses l
         INNER JOIN order_items oi ON oi.id = l.order_item_id
         INNER JOIN orders o ON o.id = oi.order_id
         INNER JOIN products p ON p.id = l.product_id
         WHERE l.user_id = $1
         ORDER BY l.issued_at DESC, l.id DESC`,
        [userId]
      ),
      db.query(
        `SELECT d.id, d.product_id, d.version_downloaded, d.downloaded_at,
                p.slug AS product_slug, p.name AS product_name
         FROM downloads d
         INNER JOIN products p ON p.id = d.product_id
         WHERE d.user_id = $1
         ORDER BY d.downloaded_at DESC, d.id DESC
         LIMIT 50`,
        [userId]
      ),
      db.query(
        `SELECT id, status, pricing_model, supports_multiple_licenses FROM products`
      ),
    ]);

  const downloads: CustomerDownloadRecord[] = downloadsRes.rows.map((r) => ({
    id: Number(r.id),
    productId: Number(r.product_id),
    productSlug: String(r.product_slug ?? ""),
    productName: String(r.product_name ?? ""),
    versionDownloaded: String(r.version_downloaded ?? ""),
    downloadedAt: new Date(String(r.downloaded_at)).toISOString(),
  }));

  const lastDownloadedVersionByProduct = new Map<number, string>();
  for (const dl of downloads) {
    if (!lastDownloadedVersionByProduct.has(dl.productId) && dl.versionDownloaded) {
      lastDownloadedVersionByProduct.set(dl.productId, dl.versionDownloaded);
    }
  }

  const orders = ordersRes.rows.map(mapOrderSummaryRow);
  const licenses = licensesRes.rows.map((row) =>
    mapLicenseSummaryRow(row, lastDownloadedVersionByProduct)
  );

  const licenseByProduct = new Map<number, CustomerLicenseSummary>();
  for (const lic of licenses) {
    if (!licenseByProduct.has(lic.productId)) {
      licenseByProduct.set(lic.productId, lic);
    }
  }

  const latestOrderByProduct = new Map<number, CustomerOrderSummary>();
  for (const ord of orders) {
    if (!latestOrderByProduct.has(ord.productId)) {
      latestOrderByProduct.set(ord.productId, ord);
    }
  }

  const entitlements: Record<number, CustomerProductEntitlement> = {};
  for (const p of productsMetaRes.rows) {
    const pid = Number(p.id);
    const prodStatus = String(p.status);
    const pricingModel = String(p.pricing_model);
    const supportsMultiple = Boolean(p.supports_multiple_licenses);
    const lic = licenseByProduct.get(pid) ?? null;
    const ord = latestOrderByProduct.get(pid) ?? null;

    let state: ProductButtonState = "eligible";
    if (prodStatus !== "published") {
      state = "unavailable";
    } else if (lic) {
      if (lic.status === "suspended" || lic.status === "revoked") {
        state = "license_restricted";
      } else if (lic.status === "expired") {
        state = "license_expired";
      } else if (lic.updateAvailable) {
        state = "update_available";
      } else {
        state = "purchased";
      }
    } else if (ord) {
      if (ord.status === "pending") {
        state = "payment_pending";
      } else if (
        ord.status === "failed" ||
        ord.status === "cancelled" ||
        ord.status === "expired"
      ) {
        state = "payment_failed";
      } else if (pricingModel === "free") {
        state = "free";
      }
    } else if (pricingModel === "free") {
      state = "free";
    }

    entitlements[pid] = {
      productId: pid,
      state,
      license: lic,
      latestOrder: ord,
      canPurchaseAdditional:
        supportsMultiple && (state === "purchased" || state === "update_available"),
    };
  }

  return { licenses, orders, downloads, entitlements };
}

export async function updateCustomerProfileFields(input: {
  userId: number;
  firstName: string;
  lastName: string;
  companyOrganization: string;
  contactNo: string;
  ipAddress?: string;
}): Promise<{
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  companyOrganization: string;
  contactNo: string;
  emailVerifiedAt: string | null;
  createdAt: string;
} | null> {
  const res = await getDb().query(
    `UPDATE users
     SET first_name = $2,
         last_name = $3,
         company_organization = $4,
         contact_no = $5,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, first_name, last_name, email, company_organization, contact_no,
               email_verified_at, created_at`,
    [
      input.userId,
      input.firstName,
      input.lastName,
      input.companyOrganization,
      input.contactNo,
    ]
  );

  if (res.rows.length === 0) return null;
  const row = res.rows[0];

  await writeAuditLog({
    actorUserId: input.userId,
    action: "account.profile_updated",
    targetType: "user",
    targetId: input.userId,
    ipAddress: input.ipAddress,
  });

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

export async function updatePaymentProviderReference(
  paymentId: number,
  providerReference: string,
  provider = "paymongo"
): Promise<void> {
  await getDb().query(
    `UPDATE payments
     SET provider = $2,
         provider_reference = $3,
         updated_at = NOW()
     WHERE id = $1`,
    [paymentId, provider, providerReference.slice(0, 120)]
  );
}

export async function getCustomerOrderDetailsByReference(
  userId: number,
  orderReference: string
): Promise<{
  order: CustomerOrderSummary;
  license: CustomerLicenseSummary | null;
  product: StoreProduct | null;
  paymentProviderReference: string;
} | null> {
  await ensureStoreSchemaAndSeed();
  const normalizedRef = orderReference.trim();
  if (!normalizedRef) return null;

  const db = getDb();
  const orderRes = await db.query(
    `SELECT o.id AS order_id, o.order_reference, o.status AS order_status,
            o.subtotal_centavos, o.discount_centavos, o.tax_centavos,
            o.total_centavos, o.currency, o.billing_name, o.billing_company,
            o.billing_phone, o.paid_at, o.created_at,
            oi.id AS order_item_id, oi.product_id, oi.product_name_snapshot,
            oi.publisher_name_snapshot, oi.license_type_snapshot, oi.quantity,
            p.slug AS product_slug,
            pay.id AS payment_id, pay.provider AS payment_provider,
            pay.provider_reference,
            pay.payment_method, pay.payment_account_hint,
            pay.status AS payment_status, pay.failure_reason AS payment_failure_reason
     FROM orders o
     INNER JOIN order_items oi ON oi.order_id = o.id
     INNER JOIN products p ON p.id = oi.product_id
     LEFT JOIN LATERAL (
       SELECT * FROM payments WHERE order_id = o.id ORDER BY created_at DESC, id DESC LIMIT 1
     ) pay ON TRUE
     WHERE o.user_id = $1 AND o.order_reference = $2
     LIMIT 1`,
    [userId, normalizedRef]
  );

  if (orderRes.rows.length === 0) return null;

  const row = orderRes.rows[0];
  const order = mapOrderSummaryRow(row);
  const paymentProviderReference = String(row.provider_reference ?? "");

  const [licRes, allProducts] = await Promise.all([
    db.query(
      `SELECT l.*, o.order_reference,
              p.slug AS product_slug, p.name AS product_name,
              p.version AS product_version, p.icon_url AS product_icon_url,
              p.download_url AS product_download_url, p.publisher AS publisher_name,
              p.publisher_type, p.release_notes,
              (SELECT COUNT(*) FROM license_activations la WHERE la.license_id = l.id AND la.status = 'active') AS active_activations_count
       FROM licenses l
       INNER JOIN order_items oi ON oi.id = l.order_item_id
       INNER JOIN orders o ON o.id = oi.order_id
       INNER JOIN products p ON p.id = l.product_id
       WHERE l.user_id = $1 AND o.id = $2
       ORDER BY l.issued_at DESC
       LIMIT 1`,
      [userId, order.id]
    ),
    getAllStoreProducts(),
  ]);

  const license =
    licRes.rows.length > 0
      ? mapLicenseSummaryRow(licRes.rows[0], new Map())
      : null;

  const product =
    allProducts.find((item) => item.id === order.productId) ?? null;

  return { order, license, product, paymentProviderReference };
}

/**
 * Syncs a pending PayMongo order directly with PayMongo's Checkout Session API.
 * Safe to call on return from PayMongo or while polling on the processing page.
 */
export async function syncPayMongoOrderStatus(input: {
  userId: number;
  orderReference: string;
  ipAddress?: string;
}): Promise<{
  order: CustomerOrderSummary;
  license: CustomerLicenseSummary | null;
  product: StoreProduct | null;
  paymentProviderReference: string;
  checkoutUrl: string | null;
} | null> {
  const details = await getCustomerOrderDetailsByReference(
    input.userId,
    input.orderReference
  );
  if (!details) return null;

  if (
    details.order.status !== "pending" ||
    details.order.paymentProvider !== "paymongo" ||
    !details.order.paymentId ||
    !details.paymentProviderReference.startsWith("cs_") ||
    !isPayMongoConfigured()
  ) {
    return { ...details, checkoutUrl: null };
  }

  const sessionRes = await retrievePayMongoCheckoutSession(
    details.paymentProviderReference
  );
  if (!sessionRes.ok) {
    return { ...details, checkoutUrl: null };
  }

  const session = sessionRes.session;

  if (session.paid) {
    await verifyPaymentAndFinalizeOrder({
      paymentId: details.order.paymentId,
      actorUserId: input.userId,
      outcome: "verified",
      viaWebhook: true,
      ipAddress: input.ipAddress,
    });
    const refreshed = await getCustomerOrderDetailsByReference(
      input.userId,
      input.orderReference
    );
    return refreshed ? { ...refreshed, checkoutUrl: null } : null;
  }

  if (session.failed) {
    await verifyPaymentAndFinalizeOrder({
      paymentId: details.order.paymentId,
      actorUserId: input.userId,
      outcome: "failed",
      failureReason:
        session.failureReason ||
        "Payment was declined or failed at PayMongo.",
      viaWebhook: true,
      ipAddress: input.ipAddress,
    });
    const refreshed = await getCustomerOrderDetailsByReference(
      input.userId,
      input.orderReference
    );
    return refreshed ? { ...refreshed, checkoutUrl: null } : null;
  }

  if (session.cancelled || session.expired) {
    await verifyPaymentAndFinalizeOrder({
      paymentId: details.order.paymentId,
      actorUserId: input.userId,
      outcome: "cancelled",
      failureReason: session.expired
        ? "PayMongo checkout session expired before payment was completed."
        : "Payment was cancelled on PayMongo.",
      viaWebhook: true,
      ipAddress: input.ipAddress,
    });
    const refreshed = await getCustomerOrderDetailsByReference(
      input.userId,
      input.orderReference
    );
    return refreshed ? { ...refreshed, checkoutUrl: null } : null;
  }

  return {
    ...details,
    checkoutUrl: session.checkoutUrl || null,
  };
}

export async function findPaymentIdForPayMongoEvent(input: {
  checkoutSessionId?: string | null;
  orderReference?: string | null;
  metadataPaymentId?: number | null;
}): Promise<number | null> {
  await ensureStoreSchemaAndSeed();
  const db = getDb();

  if (
    typeof input.metadataPaymentId === "number" &&
    Number.isInteger(input.metadataPaymentId) &&
    input.metadataPaymentId > 0
  ) {
    const res = await db.query<{ id: number }>(
      "SELECT id FROM payments WHERE id = $1 LIMIT 1",
      [input.metadataPaymentId]
    );
    if (res.rows.length > 0) return Number(res.rows[0].id);
  }

  if (input.checkoutSessionId) {
    const res = await db.query<{ id: number }>(
      "SELECT id FROM payments WHERE provider_reference = $1 ORDER BY created_at DESC LIMIT 1",
      [input.checkoutSessionId.trim()]
    );
    if (res.rows.length > 0) return Number(res.rows[0].id);
  }

  if (input.orderReference) {
    const res = await db.query<{ id: number }>(
      `SELECT pay.id
       FROM payments pay
       INNER JOIN orders o ON o.id = pay.order_id
       WHERE o.order_reference = $1
       ORDER BY pay.created_at DESC, pay.id DESC
       LIMIT 1`,
      [input.orderReference.trim()]
    );
    if (res.rows.length > 0) return Number(res.rows[0].id);
  }

  return null;
}
