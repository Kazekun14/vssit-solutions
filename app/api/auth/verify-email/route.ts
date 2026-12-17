import { connection, NextResponse } from "next/server";
import {
  issueEmailVerificationToken,
  verifyEmailWithToken,
} from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";

export async function GET(request: Request) {
  await connection();

  const url = new URL(request.url);
  const token = url.searchParams.get("token") || "";
  if (!token) {
    return NextResponse.json(
      { error: "Missing verification token." },
      { status: 400 }
    );
  }

  const verified = await verifyEmailWithToken(
    token,
    undefined,
    getClientIp(request)
  );
  if (!verified) {
    return NextResponse.json(
      { error: "Verification token is invalid or has expired." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, user: verified });
}

export async function POST(request: Request) {
  const limit = checkRateLimit(request, "verify-email", 10, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many verification requests. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const ctx = await getRequestAuthContext(request);
  if (!ctx.user) {
    return NextResponse.json(
      { error: "Sign in is required to verify your email address." },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    action?: unknown;
    token?: unknown;
  } | null;

  if (body?.action === "request") {
    if (ctx.emailVerified) {
      return NextResponse.json({
        ok: true,
        alreadyVerified: true,
        user: ctx.user,
      });
    }

    const issued = await issueEmailVerificationToken(ctx.user.id);
    const delivery = await sendVerificationEmail({
      to: ctx.user.email,
      firstName: ctx.user.firstName,
      token: issued.rawToken,
      expiresAt: issued.expiresAt,
    });

    if (delivery.configured && !delivery.ok) {
      console.error("Verification email JSON API error:", delivery.error);
      return NextResponse.json(
        {
          error:
            "Unable to deliver the verification email right now. Please try again.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      emailApiConfigured: delivery.configured,
      delivered: delivery.delivered,
      expiresAt: issued.expiresAt,
      // Transparently expose token ONLY when no outbound JSON email API is configured
      // so local verification can be tested without an external mail endpoint.
      ...(delivery.configured ? {} : { verificationToken: issued.rawToken }),
    });
  }

  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (!token) {
    return NextResponse.json(
      { error: "Please provide a verification token." },
      { status: 400 }
    );
  }

  const verifiedUser = await verifyEmailWithToken(
    token,
    ctx.user.id,
    getClientIp(request)
  );
  if (!verifiedUser) {
    return NextResponse.json(
      { error: "Invalid or expired verification token." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, user: verifiedUser });
}
