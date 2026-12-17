import { NextResponse } from "next/server";
import { verifyPaymentAndFinalizeOrder } from "@/lib/commerce";
import { verifySameOriginRequest } from "@/lib/csrf";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin payment verification requests are blocked." },
      { status: 403 }
    );
  }

  const limit = checkRateLimit(request, "payment-verify", 20, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many payment verification attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const ctx = await getRequestAuthContext(request);
    if (!ctx.user) {
      return NextResponse.json(
        { error: "Authentication required.", code: "AUTHENTICATION_REQUIRED" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const paymentId = Number(id);
    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return NextResponse.json(
        { error: "Invalid payment ID." },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      action?: unknown;
      failureReason?: unknown;
    } | null;

    const action = typeof body?.action === "string" ? body.action.trim() : "";
    const failureReason =
      typeof body?.failureReason === "string"
        ? body.failureReason.trim().slice(0, 300)
        : undefined;

    let outcome: "verified" | "failed" | "cancelled";
    if (action === "confirm") {
      outcome = "verified";
    } else if (action === "fail") {
      outcome = "failed";
    } else if (action === "cancel") {
      outcome = "cancelled";
    } else {
      return NextResponse.json(
        { error: "Action must be confirm, fail, or cancel." },
        { status: 400 }
      );
    }

    const result = await verifyPaymentAndFinalizeOrder({
      paymentId,
      actorUserId: ctx.user.id,
      outcome,
      failureReason,
      viaWebhook: false,
      ipAddress: getClientIp(request),
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("POST /api/payments/[id]/verify error:", error);
    return NextResponse.json(
      { error: "Unable to verify payment right now." },
      { status: 500 }
    );
  }
}
