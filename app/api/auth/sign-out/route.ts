import { NextResponse } from "next/server";
import { revokeUserSession } from "@/lib/auth";
import {
  clearSessionCookie,
  extractSessionTokenFromRequest,
} from "@/lib/session-cookie";

export async function POST(request: Request) {
  try {
    const token = extractSessionTokenFromRequest(request);
    if (token) {
      await revokeUserSession(token);
    }

    const response = NextResponse.json({ ok: true }, { status: 200 });
    clearSessionCookie(request, response);
    return response;
  } catch (error) {
    console.error("POST /api/auth/sign-out error:", error);
    const response = NextResponse.json({ ok: true }, { status: 200 });
    clearSessionCookie(request, response);
    return response;
  }
}
