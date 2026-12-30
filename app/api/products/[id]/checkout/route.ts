import { NextResponse } from "next/server";
import {
  createPendingCheckoutOrder,
  updatePaymentProviderReference,
} from "@/lib/commerce";
import { verifySameOriginRequest } from "@/lib/csrf";
import {
  createPayMongoCheckoutSession,
  isPayMongoConfigured,
} from "@/lib/paymongo";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";
import type { PaymentMethod } from "@/lib/store-types";

type Context = { params: Promise<{ id: string }> };

function resolveRequestOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const headerOrigin = request.headers.get("origin")?.trim();
  if (headerOrigin) return headerOrigin.replace(/\/+$/, "");
  try {
    return new URL(request.url).origin;
  } catch {
    return "https://visualsec.solutions";
  }
}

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
    const paymongoActive = isPayMongoConfigured();
    let paymentAccountHint = "";

    if (paymentMethod === "gcash") {
      const rawMobile = cleanString(body.gcashNumber, 32);
      if (rawMobile) {
        const mobileDigits = rawMobile.replace(/[\s()-]/g, "");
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
      } else {
        paymentAccountHint = paymongoActive ? "PayMongo · GCash" : "GCash";
      }
    } else if (paymentMethod === "card") {
      const rawCardNumber = cleanString(body.cardNumber, 32);
      if (rawCardNumber) {
        const cardholder = cleanString(body.cardholderName, 120);
        const cardDigits = rawCardNumber.replace(/\D/g, "");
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
        paymentAccountHint = paymongoActive
          ? "PayMongo · Card"
          : "Credit / Debit Card";
      }
    } else {
      const bankName = cleanString(body.bankName, 60);
      const transferRef = cleanString(body.transferReference, 60);
      if (transferRef) {
        if (transferRef.length < 6) {
          return NextResponse.json(
            {
              error:
                "Please enter a valid bank transfer reference number (at least 6 characters).",
            },
            { status: 400 }
          );
        }
        paymentAccountHint = `${bankName || "Bank"} · Ref ${transferRef.slice(-6).toUpperCase()}`;
      } else {
        paymentAccountHint = paymongoActive
          ? "PayMongo · Online Banking / QR Ph"
          : "Bank Transfer";
      }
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

    let checkoutUrl: string | null = null;

    if (isPayMongoConfigured() && created.order.paymentId) {
      const origin = resolveRequestOrigin(request);
      const encodedOrderRef = encodeURIComponent(created.order.orderReference);
      const sessionRes = await createPayMongoCheckoutSession({
        orderReference: created.order.orderReference,
        paymentId: created.order.paymentId,
        productName: created.order.productName,
        productDescription: `${created.order.licenseType} — ${created.order.publisherName}`,
        amountCentavos: created.order.totalCentavos,
        currency: created.order.currency,
        paymentMethod,
        billingName,
        billingEmail: ctx.user.email,
        billingPhone,
        successUrl: `${origin}/checkout/processing?order=${encodedOrderRef}&gateway=paymongo&result=success`,
        cancelUrl: `${origin}/checkout/processing?order=${encodedOrderRef}&gateway=paymongo&result=cancelled`,
      });

      if (!sessionRes.ok) {
        return NextResponse.json(
          { error: sessionRes.error, code: "PAYMONGO_SESSION_FAILED" },
          { status: sessionRes.statusCode }
        );
      }

      await updatePaymentProviderReference(
        created.order.paymentId,
        sessionRes.session.id,
        "paymongo"
      );
      checkoutUrl = sessionRes.session.checkoutUrl;
    }

    return NextResponse.json(
      {
        order: created.order,
        sandboxMode: created.sandboxMode,
        reusedExisting: created.reusedExisting,
        checkoutUrl,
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
