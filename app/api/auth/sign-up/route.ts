import { NextResponse } from "next/server";
import { createUserAccount, createUserSession } from "@/lib/auth";
import { isEmailApiConfigured } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { attachSessionCookie } from "@/lib/session-cookie";

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

export async function POST(request: Request) {
  const limit = checkRateLimit(request, "auth-sign-up", 10, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!body) {
      return NextResponse.json(
        { error: "Invalid registration payload." },
        { status: 400 }
      );
    }

    const firstName = cleanString(body.firstName, 100);
    const lastName = cleanString(body.lastName, 100);
    const email = cleanString(body.email, 254).toLowerCase();
    const companyOrganization = cleanString(body.companyOrganization, 160);
    const contactNo = cleanString(body.contactNo, 40);
    const password = typeof body.password === "string" ? body.password : "";

    if (firstName.length < 1) {
      return NextResponse.json(
        { error: "Please enter your first name." },
        { status: 400 }
      );
    }
    if (lastName.length < 1) {
      return NextResponse.json(
        { error: "Please enter your last name." },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (contactNo && !/^[+\d\s().-]{6,40}$/.test(contactNo)) {
      return NextResponse.json(
        { error: "Please enter a valid contact number." },
        { status: 400 }
      );
    }
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { error: "Password must be between 8 and 128 characters." },
        { status: 400 }
      );
    }

    const created = await createUserAccount({
      firstName,
      lastName,
      email,
      password,
      companyOrganization,
      contactNo,
      ipAddress: getClientIp(request),
    });

    if ("duplicateEmail" in created) {
      return NextResponse.json(
        { error: "An account with this email address already exists." },
        { status: 409 }
      );
    }

    const session = await createUserSession(created.user.id, { days: 7 });
    const response = NextResponse.json(
      {
        user: created.user,
        emailVerificationRequired: true,
        emailApiConfigured: isEmailApiConfigured(),
      },
      { status: 201 }
    );
    attachSessionCookie(
      request,
      response,
      session.rawToken,
      session.maxAgeSeconds
    );
    return response;
  } catch (error) {
    console.error("POST /api/auth/sign-up error:", error);
    return NextResponse.json(
      { error: "Unable to create your account right now. Please try again." },
      { status: 500 }
    );
  }
}
