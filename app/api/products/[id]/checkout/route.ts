import { NextResponse } from "next/server";
import { createPendingCheckoutOrder } from "@/lib/commerce";
import { verifySameOriginRequest } from "@/lib/csrf";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";
import type { PaymentMethod } from "@/lib/store-types";

type Context = { params: Promise<{ id: string }> };

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function validateCardExpiry(expiry: string): boolean {
  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(expiry);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

export async function POST(request: Request, context: Context) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin checkout requests are not permitted." },
      { status: 403 }
    );
  }

  const limit = checkRateLimit(request, "product-checkout", 20, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many checkout requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    // Strictly require authenticated user (no guest checkout)
    const ctx = await getRequestAuthContext(request);
    if (!ctx.user) {
      return NextResponse.json(
        {
          error: "Please sign in to purchase software and manage your licenses.",
          code: "AUTHENTICATION_REQUIRED",
        },
        { status: 401 }
      );
    }

    if (!ctx.emailVerified && !ctx.isAdmin) {
      return NextResponse.json(
        {
          error:
            "Please verify your email address before completing checkout so your license can be issued.",
          code: "EMAIL_NOT_VERIFIED",
        },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) {
      return NextResponse.json(
        { error: "Invalid checkout payload." },
        { status: 400 }
      );
    }

    const methodRaw = cleanString(body.paymentMethod, 32);
    if (
      methodRaw !== "gcash" &&
      methodRaw !== "card" &&
      methodRaw !== "bank_transfer"
    ) {
      return NextResponse.json(
        { error: "Please select a supported payment method." },
        { status: 400 }
      );
    }

    const paymentMethod: PaymentMethod = methodRaw;
    let paymentAccountHint = "";

    if (paymentMethod === "gcash") {
      const mobileDigits = cleanString(body.gcashNumber, 32).replace(
        /[\s()-]/g,
        ""
      );
      if (!/^(?:\+?63|0)9\d{9}$/.test(mobileDigits)) {
        return NextResponse.json(
          {
            error:
              "Please enter a valid Philippine GCash mobile number (e.g., 09171234567).",
          },
          { status: 400 }
        );
      }
      paymentAccountHint = `GCash •••• ${mobileDigits.slice(-4)}`;
    } else if (paymentMethod === "card") {
      const cardholder = cleanString(body.cardholderName, 120);
      const cardDigits = cleanString(body.cardNumber, 32).replace(/\D/g, "");
      const expiry = cleanString(body.cardExpiry, 10);
      const cvv = cleanString(body.cardCvv, 8).replace(/\D/g, "");

      if (cardholder.length < 2) {
        return NextResponse.json(
          { error: "Please enter the cardholder name." },
          { status: 400 }
        );
      }
      if (cardDigits.length < 13 || cardDigits.length > 19) {
        return NextResponse.json(
          { error: "Please enter a valid 13–19 digit card number." },
          { status: 400 }
        );
      }
      if (!validateCardExpiry(expiry)) {
        return NextResponse.json(
          { error: "Please enter a valid card expiry date (MM/YY)." },
          { status: 400 }
        );
      }
      if (cvv.length < 3 || cvv.length > 4) {
        return NextResponse.json(
          { error: "Please enter a valid 3 or 4 digit security code (CVV)." },
          { status: 400 }
        );
      }
      // Never store raw card number or CVV
      paymentAccountHint = `Card •••• ${cardDigits.slice(-4)}`;
    } else {
      const bankName = cleanString(body.bankName, 60);
      const transferRef = cleanString(body.transferReference, 60);
      if (bankName.length < 2) {
        return NextResponse.json(
          { error: "Please select your bank." },
          { status: 400 }
        );
      }
      if (transferRef.length < 6) {
        return NextResponse.json(
          {
            error:
              "Please enter a valid bank transfer reference number (at least 6 characters).",
          },
          { status: 400 }
        );
      }
      paymentAccountHint = `${bankName} · Ref ${transferRef.slice(-6).toUpperCase()}`;
    }

    const accountFullName =
      `${ctx.user.firstName} ${ctx.user.lastName}`.trim() || ctx.user.email;
    const billingName = cleanString(body.billingName, 120) || accountFullName;
    const billingCompany =
      cleanString(body.billingCompany, 160) || ctx.user.companyOrganization;
    const billingPhone =
      cleanString(body.billingPhone, 40) || ctx.user.contactNo;

    const idempotencyKey = cleanString(
      request.headers.get("idempotency-key") || body.idempotencyKey,
      128
    );

    const created = await createPendingCheckoutOrder({
      userId: ctx.user.id,
      productId,
      paymentMethod,
      paymentAccountHint,
      billingName,
      billingCompany,
      billingPhone,
      idempotencyKey: idempotencyKey || undefined,
      isRenewal: Boolean(body.isRenewal),
      additionalLicense: Boolean(body.additionalLicense),
      ipAddress: getClientIp(request),
    });

    if ("error" in created) {
      return NextResponse.json(
        { error: created.error, code: created.code },
        { status: created.statusCode }
      );
    }

    return NextResponse.json(
      {
        order: created.order,
        sandboxMode: created.sandboxMode,
        reusedExisting: created.reusedExisting,
      },
      { status: created.reusedExisting ? 200 : 201 }
    );
  } catch (error) {
    console.error("POST /api/products/[id]/checkout error:", error);
    return NextResponse.json(
      { error: "Unable to initiate checkout right now. Please try again." },
      { status: 500 }
    );
  }
}
