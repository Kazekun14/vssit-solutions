import "server-only";

import crypto from "node:crypto";
import type { PaymentMethod } from "./store-types";

const PAYMONGO_API_BASE = "https://api.paymongo.com/v1";

export function getPayMongoSecretKey(): string {
  return process.env.PAYMONGO_SECRET_KEY?.trim() || "";
}

export function isPayMongoConfigured(): boolean {
  return Boolean(getPayMongoSecretKey());
}

export function isPayMongoLiveMode(): boolean {
  return getPayMongoSecretKey().startsWith("sk_live_");
}

function getPayMongoAuthHeader(): string {
  const secretKey = getPayMongoSecretKey();
  const encoded = Buffer.from(`${secretKey}:`, "utf8").toString("base64");
  return `Basic ${encoded}`;
}

export function mapPaymentMethodToPayMongoTypes(
  method: PaymentMethod
): string[] {
  switch (method) {
    case "gcash":
      return ["gcash"];
    case "card":
      return ["card"];
    case "bank_transfer":
      return ["dob", "qrph"];
  }
}

export interface PayMongoCheckoutSessionResult {
  id: string;
  checkoutUrl: string;
  referenceNumber: string;
  status: string;
  paymentIntentStatus: string | null;
  paid: boolean;
  failed: boolean;
  cancelled: boolean;
  expired: boolean;
  failureReason: string;
}

function parseCheckoutSessionPayload(
  raw: Record<string, unknown>
): PayMongoCheckoutSessionResult {
  const data = (raw.data ?? {}) as Record<string, unknown>;
  const attrs = (data.attributes ?? {}) as Record<string, unknown>;

  const id = String(data.id ?? "");
  const checkoutUrl = String(attrs.checkout_url ?? "");
  const referenceNumber = String(attrs.reference_number ?? "");
  const sessionStatus = String(attrs.status ?? "active").toLowerCase();

  const paymentIntent = (attrs.payment_intent ?? null) as Record<
    string,
    unknown
  > | null;
  const piAttrs = (paymentIntent?.attributes ?? null) as Record<
    string,
    unknown
  > | null;
  const paymentIntentStatus = piAttrs?.status
    ? String(piAttrs.status).toLowerCase()
    : null;

  const payments = Array.isArray(attrs.payments)
    ? (attrs.payments as Record<string, unknown>[])
    : [];

  let hasPaidPayment = false;
  let hasFailedPayment = false;
  let failureReason = "";

  for (const p of payments) {
    const pAttrs = (p.attributes ?? {}) as Record<string, unknown>;
    const pStatus = String(pAttrs.status ?? "").toLowerCase();
    if (pStatus === "paid") {
      hasPaidPayment = true;
    } else if (pStatus === "failed") {
      hasFailedPayment = true;
      if (typeof pAttrs.failed_message === "string" && pAttrs.failed_message) {
        failureReason = pAttrs.failed_message;
      }
    }
  }

  const paid =
    hasPaidPayment ||
    paymentIntentStatus === "succeeded" ||
    Boolean(attrs.paid_at);
  const expired = !paid && sessionStatus === "expired";
  const cancelled =
    !paid &&
    (paymentIntentStatus === "cancelled" || sessionStatus === "cancelled");
  const failed =
    !paid &&
    (hasFailedPayment ||
      paymentIntentStatus === "failed" ||
      paymentIntentStatus === "payment_failed");

  return {
    id,
    checkoutUrl,
    referenceNumber,
    status: sessionStatus,
    paymentIntentStatus,
    paid,
    failed,
    cancelled,
    expired,
    failureReason,
  };
}

function extractPayMongoErrorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "errors" in body) {
    const errors = (body as { errors?: unknown }).errors;
    if (Array.isArray(errors) && errors.length > 0) {
      const first = errors[0] as Record<string, unknown>;
      if (typeof first.detail === "string" && first.detail.trim()) {
        return first.detail.trim();
      }
    }
  }
  return fallback;
}

export async function createPayMongoCheckoutSession(input: {
  orderReference: string;
  paymentId: number;
  productName: string;
  productDescription: string;
  amountCentavos: number;
  currency: string;
  paymentMethod: PaymentMethod;
  billingName: string;
  billingEmail: string;
  billingPhone: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<
  | { ok: true; session: PayMongoCheckoutSessionResult }
  | { ok: false; error: string; statusCode: number }
> {
  if (!isPayMongoConfigured()) {
    return {
      ok: false,
      error: "PayMongo is not configured on this server.",
      statusCode: 503,
    };
  }

  const paymentMethodTypes = mapPaymentMethodToPayMongoTypes(
    input.paymentMethod
  );

  const buildPayload = (includeMethodTypes: boolean) => ({
    data: {
      attributes: {
        billing: {
          name: input.billingName,
          email: input.billingEmail,
          ...(input.billingPhone ? { phone: input.billingPhone } : {}),
        },
        description: `${input.productName} (${input.orderReference})`.slice(
          0,
          255
        ),
        line_items: [
          {
            amount: input.amountCentavos,
            currency: input.currency.toUpperCase(),
            description:
              input.productDescription.slice(0, 255) || input.productName,
            name: input.productName.slice(0, 120),
            quantity: 1,
          },
        ],
        ...(includeMethodTypes
          ? { payment_method_types: paymentMethodTypes }
          : {}),
        reference_number: input.orderReference,
        send_email_receipt: true,
        show_description: true,
        show_line_items: true,
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        metadata: {
          order_reference: input.orderReference,
          payment_id: String(input.paymentId),
          preferred_method: input.paymentMethod,
        },
      },
    },
  });

  async function sendCreateRequest(includeMethodTypes: boolean) {
    const response = await fetch(`${PAYMONGO_API_BASE}/checkout_sessions`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: getPayMongoAuthHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildPayload(includeMethodTypes)),
      cache: "no-store",
    });
    const json = (await response.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    return { response, json };
  }

  try {
    let { response, json } = await sendCreateRequest(true);

    // If a merchant account hasn't activated a specific requested method (e.g., dob/qrph),
    // retry once letting PayMongo show all enabled merchant payment methods.
    if (!response.ok && response.status === 400 && input.paymentMethod === "bank_transfer") {
      const retry = await sendCreateRequest(false);
      if (retry.response.ok) {
        response = retry.response;
        json = retry.json;
      }
    }

    if (!response.ok) {
      return {
        ok: false,
        error: extractPayMongoErrorMessage(
          json,
          "PayMongo could not create a checkout session. Please try again."
        ),
        statusCode: response.status >= 400 && response.status < 500 ? 400 : 502,
      };
    }

    const session = parseCheckoutSessionPayload(json);
    if (!session.id || !session.checkoutUrl) {
      return {
        ok: false,
        error: "PayMongo returned an incomplete checkout session.",
        statusCode: 502,
      };
    }

    return { ok: true, session };
  } catch (err) {
    console.error("PayMongo createCheckoutSession error:", err);
    return {
      ok: false,
      error: "Unable to reach PayMongo payment gateway right now.",
      statusCode: 502,
    };
  }
}

export async function retrievePayMongoCheckoutSession(
  sessionId: string
): Promise<
  | { ok: true; session: PayMongoCheckoutSessionResult }
  | { ok: false; error: string; statusCode: number }
> {
  if (!isPayMongoConfigured()) {
    return {
      ok: false,
      error: "PayMongo is not configured on this server.",
      statusCode: 503,
    };
  }

  const trimmedId = sessionId.trim();
  if (!trimmedId) {
    return {
      ok: false,
      error: "Missing PayMongo checkout session ID.",
      statusCode: 400,
    };
  }

  try {
    const response = await fetch(
      `${PAYMONGO_API_BASE}/checkout_sessions/${encodeURIComponent(trimmedId)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: getPayMongoAuthHeader(),
        },
        cache: "no-store",
      }
    );

    const json = (await response.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    if (!response.ok) {
      return {
        ok: false,
        error: extractPayMongoErrorMessage(
          json,
          "Unable to verify PayMongo checkout session status."
        ),
        statusCode: response.status === 404 ? 404 : 502,
      };
    }

    return { ok: true, session: parseCheckoutSessionPayload(json) };
  } catch (err) {
    console.error("PayMongo retrieveCheckoutSession error:", err);
    return {
      ok: false,
      error: "Unable to reach PayMongo right now.",
      statusCode: 502,
    };
  }
}

/**
 * Verifies the `Paymongo-Signature` header (`t=<ts>,te=<test_sig>,li=<live_sig>`).
 * Uses constant-time comparison and checks a 5-minute timestamp tolerance window.
 */
export function verifyPayMongoWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string
): boolean {
  if (!signatureHeader || !webhookSecret) return false;

  const parts: Record<string, string> = {};
  for (const segment of signatureHeader.split(",")) {
    const idx = segment.indexOf("=");
    if (idx === -1) continue;
    const key = segment.slice(0, idx).trim();
    const val = segment.slice(idx + 1).trim();
    if (key && val) {
      parts[key] = val;
    }
  }

  const timestamp = parts.t;
  const expectedSig = isPayMongoLiveMode()
    ? parts.li || parts.te
    : parts.te || parts.li;

  if (!timestamp || !expectedSig) return false;

  // Optional replay-attack protection (10-minute window)
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - tsNum);
  if (ageSeconds > 600) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const computed = crypto
    .createHmac("sha256", webhookSecret)
    .update(signedPayload, "utf8")
    .digest("hex");

  if (computed.length !== expectedSig.length) return false;

  try {
    return crypto.timingSafeEqual(
      Buffer.from(computed, "hex"),
      Buffer.from(expectedSig, "hex")
    );
  } catch {
    return false;
  }
}
