import { NextResponse } from "next/server";
import {
  MAX_SCREENSHOTS,
  savePublicProductImage,
  storeUploadedSoftwarePackage,
  type StoredSoftwareArtifact,
} from "@/lib/file-security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";
import { updateMarketplaceProduct } from "@/lib/store";
import {
  STORE_CATEGORIES,
  STORE_CURRENCIES,
  STORE_LICENSE_TYPES,
  STORE_SUPPORTED_OS,
  type PricingModel,
} from "@/lib/store-types";

type Context = { params: Promise<{ id: string }> };

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function cleanHttpUrl(value: unknown): string {
  const str = cleanString(value, 500);
  if (!str) return "";
  try {
    const parsed = new URL(str);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return "";
  } catch {
    return "";
  }
}

function parseListField(raw: unknown, maxItems = 12, maxLen = 140): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => cleanString(item, maxLen)).filter(Boolean).slice(0, maxItems);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => cleanString(item, maxLen)).filter(Boolean).slice(0, maxItems);
        }
      } catch {
        // fall through
      }
    }
    return trimmed
      .split(/\r?\n|,/)
      .map((item) => item.trim().slice(0, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  return [];
}

export async function PATCH(request: Request, context: Context) {
  const limit = checkRateLimit(request, "product-update", 20, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many update attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    const ctx = await getRequestAuthContext(request);
    if (!ctx.user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    if (!ctx.isAdmin && !ctx.isApprovedSeller) {
      return NextResponse.json(
        { error: "Approved seller or administrator access required." },
        { status: 403 }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let fields: Record<string, unknown> = {};
    let logoFile: File | null = null;
    let coverFile: File | null = null;
    const screenshotFiles: File[] = [];
    let packageFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      for (const [key, value] of formData.entries()) {
        if (value instanceof File) {
          if (value.size <= 0) continue;
          if (key === "iconFile" || key === "logoFile") logoFile = value;
          else if (key === "coverFile") coverFile = value;
          else if (key === "screenshots" || key === "screenshotFiles") {
            if (screenshotFiles.length < MAX_SCREENSHOTS) screenshotFiles.push(value);
          } else if (key === "packageFile") packageFile = value;
        } else {
          fields[key] = value;
        }
      }
    } else {
      const json = (await request.json().catch(() => null)) as Record<
        string,
        unknown
      > | null;
      if (!json) {
        return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
      }
      fields = json;
    }

    const rawAction = cleanString(fields.action, 24) || "submit";
    if (!ctx.isAdmin && rawAction === "publish") {
      return NextResponse.json(
        { error: "Third-party sellers cannot publish directly without admin review." },
        { status: 403 }
      );
    }
    const action: "draft" | "submit" | "publish" =
      rawAction === "draft"
        ? "draft"
        : rawAction === "publish" && ctx.isAdmin
        ? "publish"
        : "submit";

    const name = cleanString(fields.name, 160);
    const subtitle = cleanString(fields.subtitle ?? fields.shortDescription, 220);
    const description = cleanString(fields.description ?? fields.fullDescription, 5000);
    const categoryRaw = cleanString(fields.category, 80);
    const category = (STORE_CATEGORIES as readonly string[]).includes(categoryRaw)
      ? categoryRaw
      : "Other";
    const supportedOs = parseListField(fields.supportedOs, 10, 60).filter((os) =>
      (STORE_SUPPORTED_OS as readonly string[]).includes(os)
    );
    const platform =
      cleanString(fields.platform, 100) ||
      (supportedOs.length > 0 ? supportedOs.slice(0, 2).join(" / ") : "Cross-Platform");
    const version = cleanString(fields.version, 40) || "1.0.0";
    const systemRequirements = cleanString(fields.systemRequirements, 1500);
    const releaseNotes = cleanString(fields.releaseNotes, 2500);
    const documentationNotes = cleanString(fields.documentationNotes, 2500);
    const features = parseListField(fields.features, 12, 140);

    const websiteUrl = cleanHttpUrl(fields.websiteUrl);
    const documentationUrl = cleanHttpUrl(fields.documentationUrl);
    const supportWebsiteUrl = cleanHttpUrl(fields.supportWebsiteUrl);
    const externalDownloadUrl = cleanHttpUrl(fields.downloadUrl);
    const supportEmail = cleanString(
      fields.supportEmail ?? fields.contactEmail,
      254
    ).toLowerCase();

    const pricingModel: PricingModel =
      cleanString(fields.pricingModel, 16).toLowerCase() === "free"
        ? "free"
        : "paid";
    const currencyRaw = cleanString(fields.currency, 8).toUpperCase();
    const currency = (STORE_CURRENCIES as readonly string[]).includes(currencyRaw)
      ? currencyRaw
      : "PHP";
    const licenseRaw = cleanString(fields.licenseType, 80);
    const licenseType = (STORE_LICENSE_TYPES as readonly string[]).includes(licenseRaw)
      ? licenseRaw
      : "Commercial License";
    const licensingDescription = cleanString(fields.licensingDescription, 1500);

    if (name.length < 2 || description.length < 10) {
      return NextResponse.json(
        { error: "Product name (2+ chars) and full description (10+ chars) are required." },
        { status: 400 }
      );
    }

    let priceCentavos = 0;
    if (pricingModel === "paid") {
      const rawPrice = cleanString(fields.pricePhp ?? fields.price, 32).replace(
        /[₱$,\s]/g,
        ""
      );
      const centavos = Math.round(Number(rawPrice) * 100);
      if (!Number.isFinite(centavos) || centavos < 100 || centavos > 1_000_000_000) {
        return NextResponse.json(
          { error: `Please enter a valid price in ${currency} (minimum 1.00).` },
          { status: 400 }
        );
      }
      priceCentavos = centavos;
    }

    let iconUrl: string | undefined;
    if (logoFile) {
      const saved = await savePublicProductImage(logoFile);
      if ("error" in saved) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      iconUrl = saved.fileUrl;
    }

    let coverImageUrl: string | undefined;
    if (coverFile) {
      const saved = await savePublicProductImage(coverFile);
      if ("error" in saved) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      coverImageUrl = saved.fileUrl;
    }

    const newScreenshotUrls: string[] = [];
    for (const sFile of screenshotFiles) {
      const saved = await savePublicProductImage(sFile);
      if ("error" in saved) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      newScreenshotUrls.push(saved.fileUrl);
    }

    let softwareArtifact: StoredSoftwareArtifact | null = null;
    if (packageFile) {
      const savedPkg = await storeUploadedSoftwarePackage(packageFile, {
        directApproveForAdmin: ctx.isAdmin && action === "publish",
      });
      if ("error" in savedPkg) {
        return NextResponse.json({ error: savedPkg.error }, { status: 400 });
      }
      softwareArtifact = savedPkg.artifact;
    }

    const result = await updateMarketplaceProduct({
      productId,
      actorUserId: ctx.user.id,
      isAdmin: ctx.isAdmin,
      action,
      name,
      category,
      platform,
      version,
      subtitle,
      description,
      features,
      iconUrl,
      coverImageUrl,
      newScreenshotUrls,
      externalDownloadUrl: softwareArtifact ? "" : externalDownloadUrl,
      softwareArtifact,
      websiteUrl,
      supportEmail: supportEmail || ctx.user.email,
      supportWebsiteUrl,
      documentationUrl,
      documentationNotes,
      supportedOs,
      systemRequirements,
      releaseNotes,
      licenseType,
      licensingDescription,
      pricingModel,
      priceCentavos,
      currency,
      ipAddress: getClientIp(request),
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.statusCode });
    }

    return NextResponse.json({ product: result.product }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to update product right now." },
      { status: 500 }
    );
  }
}
