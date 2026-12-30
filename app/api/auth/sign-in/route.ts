import { NextResponse } from "next/server";
import { writeAuditLog } from "@/lib/audit";
import { authenticateUser, createUserSession, getUserRoles } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { attachSessionCookie } from "@/lib/session-cookie";

export async function POST(request: Request) {
  const limit = checkRateLimit(request, "auth-sign-in", 15, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      email?: unknown;
      password?: unknown;
      rememberMe?: unknown;
      teamLogin?: boolean;
    } | null;

    if (!body) {
      return NextResponse.json(
        { error: "Invalid sign-in payload." },
        { status: 400 }
      );
    }

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const rememberMe = Boolean(body.rememberMe);
    const ipAddress = getClientIp(request);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { error: "Please enter your password." },
        { status: 400 }
      );
    }

    const user = await authenticateUser(email, password);
    const teamLogin = body.teamLogin === true;
    if (!user || (teamLogin && !(await getUserRoles(user.id)).some(role =>
      role === "staff" || role === "admin" || role === "superadmin"
    ))) {
      await writeAuditLog({
        actorUserId: null,
        action: "auth.sign_in_failed",
        targetType: "user",
        targetId: email,
        ipAddress,
      });
      return NextResponse.json(
        { error: "Invalid email address or password." },
        { status: 401 }
      );
    }

    const session = await createUserSession(user.id, teamLogin ? { teamLogin, days: 1 / 3 } : { rememberMe });
    await writeAuditLog({
      actorUserId: user.id,
      action: teamLogin ? "admin.login" : "auth.sign_in_succeeded",
      targetType: "user",
      targetId: user.id,
      ipAddress,
      metadata: { rememberMe },
    });

    const response = NextResponse.json({ user }, { status: 200 });
    attachSessionCookie(
      request,
      response,
      session.rawToken,
      session.maxAgeSeconds
    );
    return response;
  } catch (error) {
    console.error("POST /api/auth/sign-in error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
