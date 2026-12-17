import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { verifyPaymentAndFinalizeOrder } from "@/lib/commerce";
import { getClientIp } from "@/lib/rate-limit";

function verifyHmacSignature(
  rawBody: string,
  headerSig: string | null,
  secret: string
): boolean {
  if (!headerSig) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  const normalized = headerSig.replace(/^sha256=/i, "").trim();
  if (normalized.length !== expected.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(normalized, "utf8"),
    Buffer.from(expected, "utf8")
  );
}

/**
 * Signed payment gateway webhook receiver.
 * Requires PAYMENT_WEBHOOK_SECRET in environment variables and verifies HMAC-SHA256
 * on the raw request body via `X-VisualSec-Signature`.
 */
export async function POST(request: Request) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      {
        error:
          "Payment webhook secret is not configured on this server yet.",
      },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const sig =
    request.headers.get("x-visualsec-signature") ??
    request.headers.get("x-vssit-signature");
  if (!verifyHmacSignature(rawBody, sig, secret)) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 401 }
    );
  }

  let payload: {
    event?: unknown;
    paymentId?: unknown;
    reason?: unknown;
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON webhook body." },
      { status: 400 }
    );
  }

  const paymentId = Number(payload.paymentId);
  if (!Number.isInteger(paymentId) || paymentId <= 0) {
    return NextResponse.json({ error: "Invalid paymentId." }, { status: 400 });
  }

  const event = typeof payload.event === "string" ? payload.event : "";
  const outcomeMap: Record<
    string,
    "verified" | "failed" | "cancelled" | "refunded"
  > = {
    "payment.succeeded": "verified",
    "payment.failed": "failed",
    "payment.cancelled": "cancelled",
    "payment.refunded": "refunded",
  };

  const outcome = outcomeMap[event];
  if (!outcome) {
    return NextResponse.json(
      { error: "Unsupported webhook event." },
      { status: 400 }
    );
  }

  const result = await verifyPaymentAndFinalizeOrder({
    paymentId,
    actorUserId: null,
    outcome,
    failureReason:
      typeof payload.reason === "string"
        ? payload.reason.slice(0, 300)
        : undefined,
    viaWebhook: true,
    ipAddress: getClientIp(request),
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.statusCode }
    );
  }

  return NextResponse.json({ received: true, ...result }, { status: 200 });
}
