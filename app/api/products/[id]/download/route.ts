import fs from "node:fs";
import path from "node:path";
import { connection, NextResponse } from "next/server";
import { writeAuditLog } from "@/lib/audit";
import {
  authorizeUserProductDownload,
  recordCustomerDownload,
} from "@/lib/commerce";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";
import type { StoreProductInternal } from "@/lib/store";
import type { CustomerLicenseSummary } from "@/lib/store-types";

type Context = { params: Promise<{ id: string }> };

const SAFE_PACKAGE_FILENAME = /^[a-f0-9-]+(?:\.tar\.gz|\.[a-z0-9]{2,8})$/i;

function buildLicenseKitText(
  product: StoreProductInternal,
  license: CustomerLicenseSummary | null,
  ownerName: string | null,
  ownerEmail: string | null
): string {
  const lines = [
    "================================================================",
    "  VISUALSEC PRODUCT STORE — AUTHORIZED SOFTWARE KIT",
    "================================================================",
    "",
    `Product Name     : ${product.name}`,
    `Publisher        : ${product.publisher} (${
      product.publisherType === "official"
        ? "Official Product"
        : "Approved Third-Party Product"
    })`,
    `Category         : ${product.category}`,
    `Platform         : ${product.platform}`,
    `Version          : ${product.version}`,
    `License Type     : ${product.licenseType}`,
    `Licensing Scheme : ${product.licensingScheme}`,
    "",
  ];

  if (license) {
    lines.push(
      "----------------------------------------------------------------",
      "  LICENSE ENTITLEMENT & ACCOUNT OWNERSHIP",
      "----------------------------------------------------------------",
      `Order Reference  : ${license.orderReference}`,
      `License Key      : ${license.licenseKey}`,
      `License Status   : ${license.status.toUpperCase()}`,
      `Max Activations  : ${license.maxActivations}`,
      `Issued At (UTC)  : ${license.issuedAt}`,
      `Expires At (UTC) : ${license.expiresAt ?? "Perpetual / No Expiration"}`,
      `Account Holder   : ${ownerName ?? ""} <${ownerEmail ?? ""}>`,
      ""
    );
  } else if (product.pricingModel === "free" || product.priceCentavos <= 0) {
    lines.push(
      "----------------------------------------------------------------",
      "  DISTRIBUTION DETAILS",
      "----------------------------------------------------------------",
      `Pricing Model    : Free (No license required)`,
      `Status           : Published & Approved`,
      ""
    );
  } else {
    lines.push(
      "----------------------------------------------------------------",
      "  TRIAL & ACTIVATION DETAILS",
      "----------------------------------------------------------------",
      `License Status   : 7-Day Free Trial (Activation Required)`,
      `Activation Note  : Activate with a VisualSec license key to continue using after the 7-day trial.`,
      `Status           : Published & Approved`,
      ""
    );
  }

  lines.push(
    "----------------------------------------------------------------",
    "  PRODUCT OVERVIEW",
    "----------------------------------------------------------------",
    product.description,
    ""
  );

  if (product.features.length > 0) {
    lines.push("Key Capabilities:");
    for (const feature of product.features) {
      lines.push(`  - ${feature}`);
    }
    lines.push("");
  }

  if (product.systemRequirements) {
    lines.push("System Requirements:", product.systemRequirements, "");
  }

  if (product.releaseNotes) {
    lines.push("Release Notes:", product.releaseNotes, "");
  }

  lines.push(
    "----------------------------------------------------------------",
    "  SUPPORT & DOCUMENTATION",
    "----------------------------------------------------------------",
    product.licensingDescription ||
      `Distributed by ${product.publisher} under ${product.licenseType}.`,
    ""
  );

  if (product.documentationUrl) {
    lines.push(`Documentation    : ${product.documentationUrl}`);
  }
  if (product.websiteUrl) {
    lines.push(`Product Website  : ${product.websiteUrl}`);
  }
  if (product.supportEmail) {
    lines.push(`Support Email    : ${product.supportEmail}`);
  }
  if (product.supportWebsiteUrl) {
    lines.push(`Support Portal   : ${product.supportWebsiteUrl}`);
  }

  lines.push(
    "VisualSec Support: +63 956 188 6605 (Call / Viber / SMS)",
    "Manage licenses and future updates in My Account at /account.",
    "================================================================",
    ""
  );

  return lines.join("\n");
}

export async function GET(request: Request, context: Context) {
  await connection();

  const limit = checkRateLimit(request, "product-download", 30, 5 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many download requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    const ipAddress = getClientIp(request);
    const userAgent = request.headers.get("user-agent") || "";
    const authCtx = await getRequestAuthContext(request);

    const authz = await authorizeUserProductDownload(
      authCtx.user?.id ?? null,
      numericId
    );

    if (!authz.ok) {
      await writeAuditLog({
        actorUserId: authCtx.user?.id ?? null,
        action: `product.download_denied_${authz.code.toLowerCase()}`,
        targetType: "product",
        targetId: numericId,
        ipAddress,
        metadata: { code: authz.code },
      });
      return NextResponse.json(
        { error: authz.error, code: authz.code },
        { status: authz.statusCode }
      );
    }

    const { product, license, orderReference, releaseId } = authz;

    const downloadsCount = await recordCustomerDownload({
      userId: authCtx.user?.id ?? null,
      productId: product.id,
      releaseId,
      licenseId: license?.id ?? null,
      versionDownloaded: product.version,
      ipAddress,
      userAgent,
    });

    await writeAuditLog({
      actorUserId: authCtx.user?.id ?? null,
      action: "product.download_authorized",
      targetType: "product",
      targetId: product.id,
      ipAddress,
      metadata: {
        pricingModel: product.pricingModel,
        licenseId: license?.id ?? null,
        orderReference,
        version: product.version,
      },
    });

    // Case 1: Approved package stored privately in uploads/packages/ (NEVER reads uploads/quarantine/)
    if (product.downloadUrl.startsWith("/api/uploads/packages/")) {
      const storedFilename = product.downloadUrl.slice(
        "/api/uploads/packages/".length
      );
      if (SAFE_PACKAGE_FILENAME.test(storedFilename)) {
        const filePath = path.join(
          process.cwd(),
          "uploads",
          "packages",
          storedFilename
        );
        if (fs.existsSync(filePath)) {
          const ext = storedFilename.toLowerCase().endsWith(".tar.gz")
            ? ".tar.gz"
            : path.extname(storedFilename);
          const downloadFilename = `${product.slug}${ext}`;
          const buffer = fs.readFileSync(filePath);
          return new NextResponse(buffer, {
            status: 200,
            headers: {
              "Content-Type": "application/octet-stream",
              "Content-Disposition": `attachment; filename="${downloadFilename}"`,
              "X-Content-Type-Options": "nosniff",
              "Cache-Control": "private, no-store",
              "X-VisualSec-Downloads-Count": String(downloadsCount),
            },
          });
        }
      }
    }

    // Case 2: Approved external installer URL
    if (
      product.downloadUrl.startsWith("https://") ||
      product.downloadUrl.startsWith("http://")
    ) {
      const response = NextResponse.redirect(product.downloadUrl, 302);
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.set("X-VisualSec-Downloads-Count", String(downloadsCount));
      return response;
    }

    // Case 3: Authorized License & Deployment Kit
    const ownerName = authCtx.user
      ? `${authCtx.user.firstName} ${authCtx.user.lastName}`.trim()
      : null;
    const kitText = buildLicenseKitText(
      product,
      license,
      ownerName,
      authCtx.user?.email ?? null
    );
    return new NextResponse(kitText, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${product.slug}-license-kit.txt"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
        "X-VisualSec-Downloads-Count": String(downloadsCount),
      },
    });
  } catch (error) {
    console.error("GET /api/products/[id]/download error:", error);
    return NextResponse.json(
      { error: "Unable to process software download." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    const authCtx = await getRequestAuthContext(request);
    const authz = await authorizeUserProductDownload(
      authCtx.user?.id ?? null,
      numericId
    );
    if (!authz.ok) {
      return NextResponse.json(
        { error: authz.error, code: authz.code },
        { status: authz.statusCode }
      );
    }

    return NextResponse.json({
      ok: true,
      downloadEndpoint: `/api/products/${numericId}/download`,
      orderReference: authz.orderReference,
      downloadsCount: authz.product.downloadsCount,
    });
  } catch (error) {
    console.error("POST /api/products/[id]/download error:", error);
    return NextResponse.json(
      { error: "Unable to verify download authorization." },
      { status: 500 }
    );
  }
}
