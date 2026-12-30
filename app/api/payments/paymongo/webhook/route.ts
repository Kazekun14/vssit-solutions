import { NextResponse } from "next/server";
import {
  findPaymentIdForPayMongoEvent,
  verifyPaymentAndFinalizeOrder,
} from "@/lib/commerce";
import {
  isPayMongoLiveMode,
  verifyPayMongoWebhookSignature,
} from "@/lib/paymongo";
import { getClientIp } from "@/lib/rate-limit";

function getPayMongoWebhookSecret(): string {
  if (isPayMongoLiveMode()) {
    return (
      process.env.PAYMONGO_LIVE_WEBHOOK_SECRET?.trim() ||
      process.env.PAYMONGO_WEBHOOK_SECRET?.trim() ||
      ""
    );
  }
  return (
    process.env.PAYMONGO_TEST_WEBHOOK_SECRET?.trim() ||
    process.env.PAYMONGO_WEBHOOK_SECRET?.trim() ||
    ""
  );
}

/**
 * PayMongo Webhook Receiver.
 * Configure this URL in PayMongo Dashboard -> Developers -> Webhooks:
 *   POST https://<your-domain>/api/payments/paymongo/webhook
 * Recommended events:
 *   - checkout_session.payment.paid
 *   - payment.paid
 *   - payment.failed
 *   - payment.refunded
 */
export async function POST(request: Request) {
  const webhookSecret = getPayMongoWebhookSecret();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "PAYMONGO_WEBHOOK_SECRET is not configured on this server." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signatureHeader = request.headers.get("paymongo-signature");

  if (!verifyPayMongoWebhookSignature(rawBody, signatureHeader, webhookSecret)) {
    return NextResponse.json(
      { error: "Invalid PayMongo webhook signature." },
      { status: 401 }
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON webhook body." },
      { status: 400 }
    );
  }

  const eventData = (payload.data ?? {}) as Record<string, unknown>;
  const eventAttrs = (eventData.attributes ?? {}) as Record<string, unknown>;
  const eventType = String(eventAttrs.type ?? "").toLowerCase();
  const resource = (eventAttrs.data ?? {}) as Record<string, unknown>;
  const resourceId = typeof resource.id === "string" ? resource.id : null;
  const resourceAttrs = (resource.attributes ?? {}) as Record<string, unknown>;
  const metadata = (resourceAttrs.metadata ?? {}) as Record<string, unknown>;

  let outcome: "verified" | "failed" | "cancelled" | "refunded" | null = null;
  if (
    eventType === "checkout_session.payment.paid" ||
    eventType === "payment.paid"
  ) {
    outcome = "verified";
  } else if (eventType === "payment.failed") {
    outcome = "failed";
  } else if (eventType === "payment.refunded") {
    outcome = "refunded";
  } else if (eventType === "checkout_session.expired") {
    outcome = "cancelled";
  }

  if (!outcome) {
    // Acknowledge unsupported PayMongo event types gracefully so PayMongo does not retry forever
    return NextResponse.json(
      { received: true, ignored: true, eventType },
      { status: 200 }
    );
  }

  const checkoutSessionId =
    resourceId && resourceId.startsWith("cs_") ? resourceId : null;
  const orderReference =
    (typeof resourceAttrs.reference_number === "string"
      ? resourceAttrs.reference_number
      : null) ||
    (typeof metadata.order_reference === "string"
      ? metadata.order_reference
      : null);
  const metadataPaymentId = metadata.payment_id
    ? Number(metadata.payment_id)
    : null;

  const paymentId = await findPaymentIdForPayMongoEvent({
    checkoutSessionId,
    orderReference,
    metadataPaymentId,
  });

  if (!paymentId) {
    return NextResponse.json(
      { received: true, matched: false },
      { status: 200 }
    );
  }

  const failureReason =
    typeof resourceAttrs.failed_message === "string" &&
    resourceAttrs.failed_message.trim()
      ? resourceAttrs.failed_message.trim().slice(0, 300)
      : undefined;

  const result = await verifyPaymentAndFinalizeOrder({
    paymentId,
    actorUserId: null,
    outcome,
    failureReason,
    viaWebhook: true,
    ipAddress: getClientIp(request),
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.statusCode }
    );
  }

  return NextResponse.json(
    {
      received: true,
      matched: true,
      eventType,
      orderReference: result.order.orderReference,
      orderStatus: result.order.status,
    },
    { status: 200 }
  );
}
