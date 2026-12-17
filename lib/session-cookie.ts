import "server-only";

import type { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "visualsec_session";
const SESSION_TOKEN_PATTERN = /^[a-f0-9]{64}$/i;

export function isValidSessionToken(token: string | undefined): token is string {
  return typeof token === "string" && SESSION_TOKEN_PATTERN.test(token);
}

export function extractSessionTokenFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${SESSION_COOKIE_NAME}=`)) continue;
    const raw = trimmed.slice(SESSION_COOKIE_NAME.length + 1);
    const decoded = (() => {
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    })();
    return isValidSessionToken(decoded) ? decoded : null;
  }
  return null;
}

function isHttpsRequest(request: Request): boolean {
  return (
    request.headers.get("x-forwarded-proto") === "https" ||
    request.url.startsWith("https://")
  );
}

export function attachSessionCookie(
  request: Request,
  response: NextResponse,
  rawToken: string,
  maxAgeSeconds: number
): void {
  response.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttpsRequest(request),
    maxAge: maxAgeSeconds,
  });
}

export function clearSessionCookie(
  request: Request,
  response: NextResponse
): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttpsRequest(request),
    maxAge: 0,
  });
}
