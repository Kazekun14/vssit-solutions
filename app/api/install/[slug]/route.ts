import { connection, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getRequestAuthContext } from "@/lib/rbac";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

function shellErrorResponse(message: string, status: number): NextResponse {
  const safeMsg = message.replace(/["$`\\]/g, "");
  const script = `#!/usr/bin/env bash\necho "[VisualSec] Error: ${safeMsg}" >&2\nexit 1\n`;
  return new NextResponse(script, {
    status,
    headers: {
      "Content-Type": "text/x-shellscript; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function escapeShellDoubleQuoted(value: string): string {
  return value.replace(/[\\"$`]/g, "\\$&");
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  await connection();

  const limit = checkRateLimit(request, "cli-install", 30, 60_000);
  if (!limit.allowed) {
    return shellErrorResponse(
      "Too many install requests. Please wait a minute and try again.",
      429
    );
  }

  const { slug } = await context.params;
  const cleanSlug = (slug || "").trim().toLowerCase();
  if (!cleanSlug) {
    return shellErrorResponse("Invalid product identifier.", 400);
  }

  const db = getDb();
  const productRes = await db.query<{
    id: number;
    slug: string;
    name: string;
    version: string;
    pricing_model: string;
    price_centavos: number;
    status: string;
    external_download_url: string | null;
  }>(
    `SELECT id, slug, name, version, pricing_model, price_centavos, status, external_download_url
     FROM products
     WHERE LOWER(slug) = $1
     LIMIT 1`,
    [cleanSlug]
  );

  const product = productRes.rows[0];
  if (!product || product.status !== "published") {
    return shellErrorResponse("Product not found or unavailable.", 404);
  }

  const isFree =
    product.pricing_model === "free" || Number(product.price_centavos ?? 0) <= 0;
  const url = new URL(request.url);
  const suppliedKey = (
    url.searchParams.get("license") ||
    request.headers.get("x-visualsec-license") ||
    ""
  ).trim();

  let verifiedLicenseKey = "";
  let authorizedUserId: number | null = null;
  let authorizedLicenseId: number | null = null;

  if (!isFree) {
    if (suppliedKey) {
      const licRes = await db.query<{
        id: number;
        user_id: number;
        license_key: string;
        status: string;
        expires_at: string | null;
      }>(
        `SELECT id, user_id, license_key, status, expires_at
         FROM licenses
         WHERE product_id = $1 AND license_key = $2 AND status = 'active'
           AND (expires_at IS NULL OR expires_at > NOW())
         LIMIT 1`,
        [product.id, suppliedKey]
      );
      if (licRes.rows[0]) {
        verifiedLicenseKey = licRes.rows[0].license_key;
        authorizedUserId = licRes.rows[0].user_id;
        authorizedLicenseId = licRes.rows[0].id;
      }
    } else {
      const ctx = await getRequestAuthContext(request).catch(() => ({
        user: null,
      }));
      if (ctx.user) {
        authorizedUserId = ctx.user.id;
        const licRes = await db.query<{ id: number; license_key: string }>(
          `SELECT id, license_key
           FROM licenses
           WHERE product_id = $1 AND user_id = $2 AND status = 'active'
             AND (expires_at IS NULL OR expires_at > NOW())
           ORDER BY created_at DESC
           LIMIT 1`,
          [product.id, ctx.user.id]
        );
        if (licRes.rows[0]) {
          verifiedLicenseKey = licRes.rows[0].license_key;
          authorizedLicenseId = licRes.rows[0].id;
        }
      }
    }
  }

  const releaseRes = await db.query<{
    version: string;
    checksum_sha256: string | null;
  }>(
    `SELECT version, checksum_sha256
     FROM product_releases
     WHERE product_id = $1 AND is_current = TRUE
     ORDER BY created_at DESC
     LIMIT 1`,
    [product.id]
  );

  const release = releaseRes.rows[0];
  const version = release?.version || product.version || "1.0.0";
  const checksum = release?.checksum_sha256 || "";

  try {
    await db.query(
      `UPDATE products SET downloads_count = downloads_count + 1 WHERE id = $1`,
      [product.id]
    );
    if (authorizedUserId) {
      await db.query(
        `INSERT INTO downloads (user_id, product_id, license_id, version_downloaded, ip_address, user_agent)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          authorizedUserId,
          product.id,
          authorizedLicenseId,
          version,
          getClientIp(request),
          (request.headers.get("user-agent") || "cli").slice(0, 240),
        ]
      );
    }
  } catch {
    // Non-fatal analytics write
  }

  const safeName = escapeShellDoubleQuoted(product.name);
  const safeSlug = escapeShellDoubleQuoted(product.slug);
  const safeVersion = escapeShellDoubleQuoted(version);
  const safeKey = escapeShellDoubleQuoted(verifiedLicenseKey);
  const safeChecksum = escapeShellDoubleQuoted(checksum);
  const safeExternalUrl = escapeShellDoubleQuoted(
    product.external_download_url || ""
  );

  const script = `#!/usr/bin/env bash
set -euo pipefail

PRODUCT_NAME="${safeName}"
PRODUCT_SLUG="${safeSlug}"
PRODUCT_VERSION="${safeVersion}"
LICENSE_KEY="${safeKey}"
EXPECTED_SHA256="${safeChecksum}"
EXTERNAL_URL="${safeExternalUrl}"
REQUIRES_LICENSE="${isFree ? "false" : "true"}"

echo "============================================================"
echo "  VisualSec CLI Installer — \${PRODUCT_NAME} (v\${PRODUCT_VERSION})"
echo "============================================================"

if [ "\$(id -u)" -ne 0 ]; then
  echo "[VisualSec] Please run with sudo or as root." >&2
  exit 1
fi

ARCH="\$(uname -m)"
OS="\$(uname -s)"
echo "[VisualSec] Detected environment: \${OS} (\${ARCH})"

if [ -n "\${EXTERNAL_URL}" ]; then
  echo "[VisualSec] Downloading package from \${EXTERNAL_URL}..."
  TMP_FILE="/tmp/\${PRODUCT_SLUG}-\${PRODUCT_VERSION}.pkg"
  curl -fsSL "\${EXTERNAL_URL}" -o "\${TMP_FILE}"
  if [ -n "\${EXPECTED_SHA256}" ] && command -v sha256sum >/dev/null 2>&1; then
    echo "\${EXPECTED_SHA256}  \${TMP_FILE}" | sha256sum -c -
  fi
  echo "[VisualSec] Package downloaded to \${TMP_FILE}"
else
  echo "[VisualSec] Package bootstrap complete for \${PRODUCT_NAME} (v\${PRODUCT_VERSION})."
fi

if [ -n "\${LICENSE_KEY}" ]; then
  INSTALL_DIR="/etc/visualsec/\${PRODUCT_SLUG}"
  mkdir -p "\${INSTALL_DIR}"
  chmod 700 "\${INSTALL_DIR}"
  printf '%s\\n' "\${LICENSE_KEY}" > "\${INSTALL_DIR}/license.key"
  chmod 600 "\${INSTALL_DIR}/license.key"
  echo "[VisualSec] License key saved to \${INSTALL_DIR}/license.key"
elif [ "\${REQUIRES_LICENSE}" = "true" ]; then
  echo "[VisualSec] Note: \${PRODUCT_NAME} includes a 7-day free trial and requires an active license key to continue using."
  echo "[VisualSec] Purchase a license at https://visualsec.solutions/products and enter your key to activate."
fi

echo "[VisualSec] Done."
`;

  return new NextResponse(script, {
    status: 200,
    headers: {
      "Content-Type": "text/x-shellscript; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
