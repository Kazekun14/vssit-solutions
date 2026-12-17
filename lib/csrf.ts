import "server-only";

/**
 * Verifies same-origin Origin/Referer on state-changing requests to mitigate CSRF.
 * Allows requests without Origin/Referer (e.g., direct server/CLI API callers) while
 * rejecting cross-site browser submissions whose Origin does not match the Host.
 */
export function verifySameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();

  if (!host) return true;

  if (origin) {
    try {
      const parsedOrigin = new URL(origin);
      return parsedOrigin.host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const parsedReferer = new URL(referer);
      return parsedReferer.host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  return true;
}
