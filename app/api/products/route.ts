import { connection, NextResponse } from "next/server";
import {
  MAX_SCREENSHOTS,
  savePublicProductImage,
  storeUploadedSoftwarePackage,
  type StoredSoftwareArtifact,
} from "@/lib/file-security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getRequestAuthContext } from "@/lib/rbac";
import {
  createMarketplaceProduct,
  findUniqueSlug,
  getAllStoreProducts,
  getOfficialSellerProfile,
} from "@/lib/store";
import {
  STORE_CATEGORIES,
  STORE_CURRENCIES,
  STORE_LICENSE_TYPES,
  STORE_SUPPORTED_OS,
  type PricingModel,
  type ProductStatus,
} from "@/lib/store-types";

const MIN_PRICE_CENTAVOS = 100;
const MAX_PRICE_CENTAVOS = 1_000_000_000;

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

function toSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 110) || "product"
  );
}

function parseListField(raw: unknown, maxItems = 12, maxLen = 140): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => cleanString(item, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => cleanString(item, maxLen))
            .filter(Boolean)
            .slice(0, maxItems);
        }
      } catch {
        // fall through to line/comma split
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

function parsePriceCentavos(fields: Record<string, unknown>): number | null {
  if (fields.priceCentavos !== undefined && fields.priceCentavos !== "") {
    const num = Number(fields.priceCentavos);
    if (Number.isFinite(num)) {
      const rounded = Math.round(num);
      if (rounded >= MIN_PRICE_CENTAVOS && rounded <= MAX_PRICE_CENTAVOS) {
        return rounded;
      }
      return null;
    }
  }

  const rawPrice =
    typeof fields.pricePhp === "number"
      ? String(fields.pricePhp)
      : cleanString(fields.pricePhp ?? fields.price, 32);

  if (!rawPrice) return null;
  const normalized = rawPrice.replace(/[₱$,\s]/g, "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;

  const centavos = Math.round(Number(normalized) * 100);
  if (
    !Number.isFinite(centavos) ||
    centavos < MIN_PRICE_CENTAVOS ||
    centavos > MAX_PRICE_CENTAVOS
  ) {
    return null;
  }
  return centavos;
}

export async function GET() {
  await connection();

  try {
    const products = await getAllStoreProducts();
    return NextResponse.json({ products });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "Unable to load store products." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const limit = checkRateLimit(request, "product-submit", 15, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many product submissions. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    // 1. Server-side Authentication & RBAC Enforcement
    const ctx = await getRequestAuthContext(request);
    if (!ctx.user) {
      return NextResponse.json(
        { error: "Sign in is required to submit a product." },
        { status: 401 }
      );
    }

    if (!ctx.isAdmin && !ctx.isApprovedSeller) {
      return NextResponse.json(
        {
          error:
            "An approved seller account or administrator role is required to submit products.",
          code: "SELLER_APPROVAL_REQUIRED",
        },
        { status: 403 }
      );
    }

    if (!ctx.isAdmin && !ctx.emailVerified) {
      return NextResponse.json(
        {
          error: "Please verify your email address before submitting products.",
          code: "EMAIL_NOT_VERIFIED",
        },
        { status: 403 }
      );
    }

    // 2. Parse multipart/form-data or JSON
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
          if (key === "iconFile" || key === "logoFile") {
            logoFile = value;
          } else if (key === "coverFile") {
            coverFile = value;
          } else if (key === "screenshots" || key === "screenshotFiles") {
            if (screenshotFiles.length < MAX_SCREENSHOTS) {
              screenshotFiles.push(value);
            }
          } else if (key === "packageFile") {
            packageFile = value;
          }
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
        return NextResponse.json(
          { error: "Invalid request payload." },
          { status: 400 }
        );
      }
      fields = json;
    }

    // 3. Determine allowed lifecycle action by role
    const requestedAction = cleanString(fields.action, 24) || (ctx.isAdmin ? "publish" : "submit");
    if (!ctx.isAdmin && requestedAction === "publish") {
      return NextResponse.json(
        {
          error:
            "Third-party sellers cannot publish directly. Save as Draft or Submit for Review.",
        },
        { status: 403 }
      );
    }

    let status: ProductStatus = "pending_review";
    if (ctx.isAdmin) {
      status = requestedAction === "draft" ? "draft" : "published";
    } else {
      status = requestedAction === "draft" ? "draft" : "pending_review";
    }

    // 4. Validate General, Technical, Pricing, Licensing & Support fields
    const name = cleanString(fields.name, 160);
    const subtitle = cleanString(fields.subtitle ?? fields.shortDescription, 220);
    const description = cleanString(fields.description ?? fields.fullDescription, 5000);
    const categoryRaw = cleanString(fields.category, 80);
    const category = (STORE_CATEGORIES as readonly string[]).includes(categoryRaw)
      ? categoryRaw
      : "Other";

    const supportedOsRaw = parseListField(fields.supportedOs, 10, 60);
    const supportedOs = supportedOsRaw.filter((os) =>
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

    const rawWebsite = cleanString(fields.websiteUrl, 500);
    const websiteUrl = cleanHttpUrl(rawWebsite);
    const rawDocUrl = cleanString(fields.documentationUrl, 500);
    const documentationUrl = cleanHttpUrl(rawDocUrl);
    const rawSupportWeb = cleanString(fields.supportWebsiteUrl, 500);
    const supportWebsiteUrl = cleanHttpUrl(rawSupportWeb);
    const rawExternalDownload = cleanString(fields.downloadUrl, 500);
    const externalDownloadUrl = cleanHttpUrl(rawExternalDownload);

    const supportEmail = cleanString(
      fields.supportEmail ?? fields.contactEmail,
      254
    ).toLowerCase();

    const pricingRaw = cleanString(fields.pricingModel, 16).toLowerCase();
    const pricingModel: PricingModel = pricingRaw === "free" ? "free" : "paid";
    const currencyRaw = cleanString(fields.currency, 8).toUpperCase();
    const currency = (STORE_CURRENCIES as readonly string[]).includes(currencyRaw)
      ? currencyRaw
      : "PHP";

    const licenseRaw = cleanString(fields.licenseType, 80);
    const licenseType = (STORE_LICENSE_TYPES as readonly string[]).includes(licenseRaw)
      ? licenseRaw
      : pricingModel === "free"
      ? "Freeware"
      : "Commercial License";
    const licensingDescription = cleanString(fields.licensingDescription, 1500);

    const copyrightConfirmed =
      fields.copyrightConfirmed === true ||
      fields.copyrightConfirmed === "true" ||
      fields.copyrightConfirmed === "on";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Product name must be at least 2 characters." },
        { status: 400 }
      );
    }
    if (description.length < 10) {
      return NextResponse.json(
        { error: "Please provide a full description of at least 10 characters." },
        { status: 400 }
      );
    }
    if (rawWebsite && !websiteUrl) {
      return NextResponse.json(
        { error: "Product website must start with http:// or https://." },
        { status: 400 }
      );
    }
    if (rawDocUrl && !documentationUrl) {
      return NextResponse.json(
        { error: "Documentation URL must start with http:// or https://." },
        { status: 400 }
      );
    }
    if (rawSupportWeb && !supportWebsiteUrl) {
      return NextResponse.json(
        { error: "Support website must start with http:// or https://." },
        { status: 400 }
      );
    }
    if (rawExternalDownload && !externalDownloadUrl) {
      return NextResponse.json(
        { error: "Download URL must start with http:// or https://." },
        { status: 400 }
      );
    }
    if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid support email address." },
        { status: 400 }
      );
    }
    if (!ctx.isAdmin && !supportEmail) {
      return NextResponse.json(
        { error: "A support email address is required for third-party submissions." },
        { status: 400 }
      );
    }

    let priceCentavos = 0;
    if (pricingModel === "paid") {
      const parsed = parsePriceCentavos(fields);
      if (parsed === null) {
        return NextResponse.json(
          {
            error: `Please enter a valid price in ${currency} (minimum 1.00).`,
          },
          { status: 400 }
        );
      }
      priceCentavos = parsed;
    }

    if (status !== "draft" && !copyrightConfirmed && !ctx.isAdmin) {
      return NextResponse.json(
        {
          error:
            "Please confirm copyright ownership and compliance before submitting for review.",
        },
        { status: 400 }
      );
    }

    // 5. Publisher profile attribution (official vs approved third-party seller)
    let sellerProfileId: number;
    let publisherName: string;
    let publisherType: "official" | "third_party";

    if (ctx.isAdmin) {
      const officialProfile = await getOfficialSellerProfile();
      sellerProfileId = officialProfile.id;
      publisherName =
        cleanString(fields.publisher, 120) || officialProfile.publisherName;
      publisherType = "official";
    } else {
      // ctx.isApprovedSeller guarantees ctx.sellerProfile is non-null and approved
      sellerProfileId = ctx.sellerProfile!.id;
      publisherName = ctx.sellerProfile!.publisherName;
      publisherType = "third_party";
    }

    // 6. Validate & save product media (logo, cover, screenshots)
    let iconUrl = "";
    if (logoFile) {
      const saved = await savePublicProductImage(logoFile);
      if ("error" in saved) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      iconUrl = saved.fileUrl;
    }

    let coverImageUrl = "";
    if (coverFile) {
      const saved = await savePublicProductImage(coverFile);
      if ("error" in saved) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      coverImageUrl = saved.fileUrl;
    }

    const screenshotUrls: string[] = [];
    for (const sFile of screenshotFiles) {
      const saved = await savePublicProductImage(sFile);
      if ("error" in saved) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      screenshotUrls.push(saved.fileUrl);
    }

    // 7. Validate, hash, scan & store installation file (quarantined unless admin publishing directly)
    let softwareArtifact: StoredSoftwareArtifact | null = null;
    if (packageFile) {
      const savedPkg = await storeUploadedSoftwarePackage(packageFile, {
        directApproveForAdmin: ctx.isAdmin && status === "published",
      });
      if ("error" in savedPkg) {
        return NextResponse.json({ error: savedPkg.error }, { status: 400 });
      }
      softwareArtifact = savedPkg.artifact;
    }

    const slug = await findUniqueSlug(toSlug(name));
    const product = await createMarketplaceProduct({
      slug,
      ownerUserId: ctx.user.id,
      sellerProfileId,
      publisherType,
      status,
      name,
      publisher: publisherName,
      category,
      platform,
      version,
      subtitle,
      description,
      features,
      iconUrl,
      coverImageUrl,
      screenshotUrls,
      externalDownloadUrl: softwareArtifact ? "" : externalDownloadUrl,
      softwareArtifact,
      websiteUrl,
      supportEmail:
        supportEmail ||
        (ctx.isAdmin ? "support@visualsec.solutions" : ctx.user.email),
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

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "Unable to save product submission right now." },
      { status: 500 }
    );
  }
}
