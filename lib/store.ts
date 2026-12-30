import "server-only";

import { writeAuditLog } from "./audit";
import { grantUserRole, revokeUserRole } from "./auth";
import { getDb } from "./db";
import {
  promoteQuarantinedPackage,
  quarantineApprovedPackage,
  type StoredSoftwareArtifact,
} from "./file-security";
import { products as officialSeedProducts } from "./products";
import { mapSellerProfileRow } from "./rbac";
import {
  STORE_CATEGORIES,
  type DeliveryType,
  type PricingModel,
  type ProductMediaItem,
  type ProductReleaseSummary,
  type ProductStatus,
  type ProductSubmissionRecord,
  type PublisherType,
  type ScanStatus,
  type SellerAccountType,
  type SellerProfile,
  type StoreCategory,
  type StoreProduct,
} from "./store-types";

export { STORE_CATEGORIES, type StoreCategory, type StoreProduct };

export interface StoreProductInternal extends StoreProduct {
  downloadUrl: string;
}

const OFFICIAL_META: Record<
  string,
  {
    category: StoreCategory;
    platform: string;
    licenseType: string;
    priceCentavos: number;
    supportedOs: string[];
  }
> = {
  "starstream-iptv": {
    category: "IPTV & Media",
    platform: "Android TV / Mobile",
    licenseType: "Authorized License",
    priceCentavos: 499900,
    supportedOs: ["Android", "Android TV"],
  },
  "starstream-server": {
    category: "IPTV & Media",
    platform: "Linux Bootable ISO",
    licenseType: "Authorized License",
    priceCentavos: 1499900,
    supportedOs: ["Linux", "Bootable ISO / Appliance"],
  },
  radiust: {
    category: "ISP & Billing",
    platform: "Web / ISP Server",
    licenseType: "Authorized License",
    priceCentavos: 999900,
    supportedOs: ["Linux", "Web / Cloud"],
  },
  "ai-swarm": {
    category: "AI & Automation",
    platform: "NVIDIA Jetson Nodes",
    licenseType: "Consultancy & License",
    priceCentavos: 1999900,
    supportedOs: ["Linux", "NVIDIA Jetson / Edge"],
  },
  visiondns: {
    category: "Network Security",
    platform: "Linux / DNS Server",
    licenseType: "Authorized License",
    priceCentavos: 1249900,
    supportedOs: ["Linux"],
  },
};

let initPromise: Promise<void> | null = null;

export async function ensureStoreSchemaAndSeed(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const db = getDb();

      // Ensure official company-controlled seller profile exists
      const officialProfileRes = await db.query<{ id: number }>(
        `SELECT id FROM seller_profiles WHERE is_official_company = TRUE LIMIT 1`
      );
      let officialProfileId = officialProfileRes.rows[0]?.id ?? null;

      if (!officialProfileId) {
        const inserted = await db.query<{ id: number }>(
          `INSERT INTO seller_profiles (
             user_id, publisher_name, account_type, company_name, contact_email,
             contact_number, country_region, website_url, description,
             agreement_accepted_at, status, is_official_company
           )
           VALUES (
             NULL, 'VisualSec', 'business',
             'Visual Security System Information Technology Solutions',
             'support@visualsec.solutions', '+63 956 188 6605', 'Philippines',
             'https://visualsec.solutions',
             'Official software products developed and maintained by VisualSec.',
             NOW(), 'approved', TRUE
           )
           RETURNING id`
        );
        officialProfileId = inserted.rows[0].id;
      }

      for (const product of officialSeedProducts) {
        const meta = OFFICIAL_META[product.slug] ?? {
          category: "Other" as StoreCategory,
          platform: "Linux / Web",
          licenseType: "Authorized License",
          priceCentavos: 499900,
          supportedOs: ["Linux"],
        };

        await db.query(
          `INSERT INTO products (
             slug, name, publisher, is_official, publisher_type, status,
             seller_profile_id, category, category_id, platform, version,
             subtitle, description, features, icon_url, license_type,
             cta_label, licensing_heading, licensing_description,
             pricing_model, price_centavos, currency, supported_os,
             support_email, published_at
           )
           VALUES (
             $1, $2, 'VisualSec', TRUE, 'official', 'published',
             $3, $4::text, (SELECT id FROM product_categories WHERE name = $4::text LIMIT 1),
             $5, 'Official', $6, $7, $8::jsonb, $9, $10, $11, $12, $13,
             'paid', $14, 'PHP', $15::jsonb, 'support@visualsec.solutions', NOW()
           )
           ON CONFLICT (slug) DO UPDATE
             SET supported_os = CASE
                   WHEN jsonb_array_length(products.supported_os) = 0 THEN EXCLUDED.supported_os
                   ELSE products.supported_os
                 END,
                 seller_profile_id = COALESCE(products.seller_profile_id, EXCLUDED.seller_profile_id)`,
          [
            product.slug,
            product.name,
            officialProfileId,
            meta.category,
            meta.platform,
            product.subtitle,
            product.description,
            JSON.stringify(product.features),
            `/images/products/${product.image}`,
            meta.licenseType,
            product.cta,
            product.licensing.heading,
            product.licensing.description,
            meta.priceCentavos,
            JSON.stringify(meta.supportedOs),
          ]
        );
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }

  return initPromise;
}

function getDeliveryType(downloadUrl: string): DeliveryType {
  if (!downloadUrl) return "license-kit";
  if (downloadUrl.startsWith("/api/uploads/packages/")) return "package";
  return "external";
}

function parseJsonStringArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String).filter(Boolean);
  return [];
}

function mapReleaseRow(row: Record<string, unknown>): ProductReleaseSummary {
  const zoneRaw = String(row.storage_zone ?? "quarantine");
  const storageZone =
    zoneRaw === "approved" ||
    zoneRaw === "external" ||
    zoneRaw === "license_kit"
      ? zoneRaw
      : "quarantine";

  const scanRaw = String(row.scan_status ?? "pending_scan");
  const scanStatus: ScanStatus =
    scanRaw === "clean" ||
    scanRaw === "flagged" ||
    scanRaw === "scanner_unavailable"
      ? scanRaw
      : "pending_scan";

  return {
    id: Number(row.id),
    version: String(row.version ?? "1.0.0"),
    releaseNotes: String(row.release_notes ?? ""),
    originalFilename: String(row.original_filename ?? ""),
    storageZone,
    fileSizeBytes: Number(row.file_size_bytes ?? 0),
    sha256Hash: String(row.sha256_hash ?? "").trim(),
    scanStatus,
    scanDetails: String(row.scan_details ?? ""),
    releaseStatus: String(row.release_status ?? "draft") as ProductStatus,
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

function mapInternalProduct(
  row: Record<string, unknown>,
  media: ProductMediaItem[] = [],
  latestRelease: ProductReleaseSummary | null = null
): StoreProductInternal {
  const downloadUrl = String(row.download_url ?? "");
  const isOfficial =
    Boolean(row.is_official) || String(row.publisher_type) === "official";
  const publisherType: PublisherType = isOfficial ? "official" : "third_party";
  const pricingModel: PricingModel =
    row.pricing_model === "free" ? "free" : "paid";
  const status = String(row.status ?? "published") as ProductStatus;

  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    publisher: String(row.publisher),
    isOfficial,
    publisherType,
    status,
    ownerUserId:
      row.owner_user_id === null || row.owner_user_id === undefined
        ? null
        : Number(row.owner_user_id),
    sellerProfileId:
      row.seller_profile_id === null || row.seller_profile_id === undefined
        ? null
        : Number(row.seller_profile_id),
    category: String(row.category),
    platform: String(row.platform),
    version: String(row.version),
    subtitle: String(row.subtitle ?? ""),
    description: String(row.description),
    features: parseJsonStringArray(row.features),
    iconUrl: String(row.icon_url ?? ""),
    coverImageUrl: String(row.cover_image_url ?? ""),
    media,
    downloadUrl,
    websiteUrl: String(row.website_url ?? ""),
    contactEmail: String(row.contact_email ?? ""),
    supportEmail: String(row.support_email ?? row.contact_email ?? ""),
    supportWebsiteUrl: String(row.support_website_url ?? ""),
    documentationUrl: String(row.documentation_url ?? ""),
    documentationNotes: String(row.documentation_notes ?? ""),
    supportedOs: parseJsonStringArray(row.supported_os),
    systemRequirements: String(row.system_requirements ?? ""),
    releaseNotes: String(row.release_notes ?? ""),
    licenseType: String(row.license_type ?? "Authorized License"),
    licensingScheme: String(row.licensing_scheme ?? "visualsec_standard"),
    billingInterval:
      row.billing_interval === "annual" || row.billing_interval === "monthly"
        ? row.billing_interval
        : "one_time",
    supportsMultipleLicenses: Boolean(row.supports_multiple_licenses),
    maxActivations: Math.max(1, Number(row.max_activations ?? 1)),
    ctaLabel: String(row.cta_label ?? "Inquire About Solution"),
    licensingHeading: String(row.licensing_heading ?? "Software licensing"),
    licensingDescription: String(row.licensing_description ?? ""),
    pricingModel,
    priceCentavos:
      pricingModel === "free" ? 0 : Math.max(100, Number(row.price_centavos ?? 49900)),
    currency: String(row.currency ?? "PHP"),
    deliveryType: getDeliveryType(downloadUrl),
    downloadsCount: Number(row.downloads_count ?? 0),
    reviewFeedback: String(row.review_feedback ?? ""),
    reviewedAt: row.reviewed_at
      ? new Date(String(row.reviewed_at)).toISOString()
      : null,
    publishedAt: row.published_at
      ? new Date(String(row.published_at)).toISOString()
      : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
    latestRelease,
  };
}

function toPublicProduct(internal: StoreProductInternal): StoreProduct {
  const { downloadUrl: _omitted, ...publicProduct } = internal;
  void _omitted;
  return publicProduct;
}

async function attachMediaAndReleases(
  rows: Record<string, unknown>[],
  includeReleases = false
): Promise<StoreProduct[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => Number(r.id));
  const db = getDb();

  const mediaRes = await db.query(
    `SELECT id, product_id, media_type, file_url, alt_text, sort_order
     FROM product_media
     WHERE product_id = ANY($1::int[])
     ORDER BY sort_order ASC, id ASC`,
    [ids]
  );

  const mediaByProduct = new Map<number, ProductMediaItem[]>();
  for (const m of mediaRes.rows) {
    const pid = Number(m.product_id);
    const list = mediaByProduct.get(pid) ?? [];
    list.push({
      id: Number(m.id),
      mediaType: String(m.media_type) as ProductMediaItem["mediaType"],
      fileUrl: String(m.file_url),
      altText: String(m.alt_text ?? ""),
      sortOrder: Number(m.sort_order ?? 0),
    });
    mediaByProduct.set(pid, list);
  }

  const releaseByProduct = new Map<number, ProductReleaseSummary>();
  if (includeReleases) {
    const relRes = await db.query(
      `SELECT DISTINCT ON (product_id) *
       FROM product_releases
       WHERE product_id = ANY($1::int[])
       ORDER BY product_id, created_at DESC, id DESC`,
      [ids]
    );
    for (const rel of relRes.rows) {
      releaseByProduct.set(Number(rel.product_id), mapReleaseRow(rel));
    }
  }

  return rows.map((row) => {
    const pid = Number(row.id);
    return toPublicProduct(
      mapInternalProduct(
        row,
        mediaByProduct.get(pid) ?? [],
        releaseByProduct.get(pid) ?? null
      )
    );
  });
}

/** Public catalog: ONLY returns `status = 'published'` products. */
export async function getAllStoreProducts(): Promise<StoreProduct[]> {
  await ensureStoreSchemaAndSeed();
  const result = await getDb().query(
    `SELECT *
     FROM products
     WHERE status = 'published'
     ORDER BY is_official DESC, CASE WHEN is_official THEN id ELSE -id END ASC`
  );
  return attachMediaAndReleases(result.rows, true);
}

/** Seller's own submissions & products across all lifecycle statuses. */
export async function getSellerOwnedProducts(
  userId: number
): Promise<{
  products: StoreProduct[];
  submissions: ProductSubmissionRecord[];
}> {
  await ensureStoreSchemaAndSeed();
  const db = getDb();

  const prodRes = await db.query(
    `SELECT *
     FROM products
     WHERE owner_user_id = $1
     ORDER BY updated_at DESC, id DESC`,
    [userId]
  );
  const products = await attachMediaAndReleases(prodRes.rows, true);

  const subRes = await db.query(
    `SELECT ps.*
     FROM product_submissions ps
     INNER JOIN products p ON p.id = ps.product_id
     WHERE p.owner_user_id = $1
     ORDER BY ps.created_at DESC, ps.id DESC
     LIMIT 60`,
    [userId]
  );

  const submissions: ProductSubmissionRecord[] = subRes.rows.map((row) => ({
    id: Number(row.id),
    productId: Number(row.product_id),
    submissionType: String(
      row.submission_type
    ) as ProductSubmissionRecord["submissionType"],
    status: String(row.status) as ProductStatus,
    adminFeedback: String(row.admin_feedback ?? ""),
    reviewedAt: row.reviewed_at
      ? new Date(String(row.reviewed_at)).toISOString()
      : null,
    sellerNotifiedAt: row.seller_notified_at
      ? new Date(String(row.seller_notified_at)).toISOString()
      : null,
    sellerReadAt: row.seller_read_at
      ? new Date(String(row.seller_read_at)).toISOString()
      : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
  }));

  return { products, submissions };
}

export async function markSellerNotificationsRead(
  userId: number
): Promise<void> {
  await getDb().query(
    `UPDATE product_submissions ps
     SET seller_read_at = NOW()
     FROM products p
     WHERE p.id = ps.product_id
       AND p.owner_user_id = $1
       AND ps.seller_notified_at IS NOT NULL
       AND ps.seller_read_at IS NULL`,
    [userId]
  );
}

export async function getAllProductsForAdmin(): Promise<StoreProduct[]> {
  await ensureStoreSchemaAndSeed();
  const result = await getDb().query(
    `SELECT *
     FROM products
     ORDER BY
       CASE status
         WHEN 'pending_review' THEN 0
         WHEN 'changes_requested' THEN 1
         WHEN 'draft' THEN 2
         WHEN 'approved' THEN 3
         WHEN 'published' THEN 4
         ELSE 5
       END ASC,
       updated_at DESC,
       id DESC`
  );
  return attachMediaAndReleases(result.rows, true);
}

export async function getAllSellerApplicationsForAdmin(pendingOnly = false): Promise<
  SellerProfile[]
> {
  await ensureStoreSchemaAndSeed();
  const result = await getDb().query(
    `SELECT sp.*, u.first_name, u.last_name, u.email AS applicant_email,
            u.email_verified_at AS applicant_email_verified_at
     FROM seller_profiles sp
     LEFT JOIN users u ON u.id = sp.user_id
     WHERE sp.is_official_company = FALSE
       AND (NOT $1::boolean OR sp.status = 'pending')
     ORDER BY
       CASE sp.status
         WHEN 'pending' THEN 0
         WHEN 'approved' THEN 1
         WHEN 'rejected' THEN 2
         WHEN 'suspended' THEN 3
       END ASC,
       sp.updated_at DESC`,
    [pendingOnly]
  );
  return result.rows.map(mapSellerProfileRow);
}

export async function getOfficialSellerProfile(): Promise<SellerProfile> {
  await ensureStoreSchemaAndSeed();
  const res = await getDb().query(
    "SELECT * FROM seller_profiles WHERE is_official_company = TRUE LIMIT 1"
  );
  return mapSellerProfileRow(res.rows[0]);
}

export async function submitSellerApplication(input: {
  userId: number;
  publisherName: string;
  accountType: SellerAccountType;
  companyName: string;
  contactEmail: string;
  contactNumber: string;
  countryRegion: string;
  websiteUrl: string;
  description: string;
  ipAddress?: string;
}): Promise<{ profile: SellerProfile } | { error: string; statusCode: number }> {
  await ensureStoreSchemaAndSeed();
  const db = getDb();

  const existingRes = await db.query(
    "SELECT * FROM seller_profiles WHERE user_id = $1 LIMIT 1",
    [input.userId]
  );

  if (existingRes.rows.length > 0) {
    const existing = mapSellerProfileRow(existingRes.rows[0]);
    if (existing.status === "approved") {
      return {
        error: "Your seller account is already approved.",
        statusCode: 409,
      };
    }
    if (existing.status === "pending") {
      return {
        error: "Your seller application is already pending review.",
        statusCode: 409,
      };
    }
    if (existing.status === "suspended") {
      return {
        error:
          "Your seller account is currently suspended. Contact VisualSec support for assistance.",
        statusCode: 403,
      };
    }

    // Rejected applicant may update & reapply -> resets to pending
    const updated = await db.query(
      `UPDATE seller_profiles
       SET publisher_name = $2,
           account_type = $3,
           company_name = $4,
           contact_email = $5,
           contact_number = $6,
           country_region = $7,
           website_url = $8,
           description = $9,
           agreement_accepted_at = NOW(),
           status = 'pending',
           review_feedback = '',
           reviewed_by = NULL,
           reviewed_at = NULL,
           updated_at = NOW()
       WHERE user_id = $1
       RETURNING *`,
      [
        input.userId,
        input.publisherName,
        input.accountType,
        input.companyName,
        input.contactEmail,
        input.contactNumber,
        input.countryRegion,
        input.websiteUrl,
        input.description,
      ]
    );
    const profile = mapSellerProfileRow(updated.rows[0]);
    await writeAuditLog({
      actorUserId: input.userId,
      action: "seller.reapplied",
      targetType: "seller_profile",
      targetId: profile.id,
      ipAddress: input.ipAddress,
      metadata: { publisherName: profile.publisherName },
    });
    return { profile };
  }

  const inserted = await db.query(
    `INSERT INTO seller_profiles (
       user_id, publisher_name, account_type, company_name,
       contact_email, contact_number, country_region, website_url,
       description, agreement_accepted_at, status, is_official_company
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), 'pending', FALSE)
     RETURNING *`,
    [
      input.userId,
      input.publisherName,
      input.accountType,
      input.companyName,
      input.contactEmail,
      input.contactNumber,
      input.countryRegion,
      input.websiteUrl,
      input.description,
    ]
  );

  const profile = mapSellerProfileRow(inserted.rows[0]);
  await writeAuditLog({
    actorUserId: input.userId,
    action: "seller.applied",
    targetType: "seller_profile",
    targetId: profile.id,
    ipAddress: input.ipAddress,
    metadata: {
      publisherName: profile.publisherName,
      accountType: profile.accountType,
    },
  });
  return { profile };
}

export async function reviewSellerApplication(input: {
  sellerProfileId: number;
  adminUserId: number;
  action: "approve" | "reject" | "suspend";
  feedback: string;
  pendingOnly?: boolean;
  ipAddress?: string;
}): Promise<SellerProfile | null> {
  await ensureStoreSchemaAndSeed();
  const db = getDb();

  const nextStatus =
    input.action === "approve"
      ? "approved"
      : input.action === "reject"
      ? "rejected"
      : "suspended";

  const updated = await db.query(
    `UPDATE seller_profiles
     SET status = $2,
         review_feedback = $3,
         reviewed_by = $4,
         reviewed_at = NOW(),
         updated_at = NOW()
     WHERE id = $1 AND NOT is_official_company
       AND user_id <> $4
       AND (NOT $5::boolean OR status = 'pending')
     RETURNING *`,
    [input.sellerProfileId, nextStatus, input.feedback, input.adminUserId, input.pendingOnly ?? false]
  );

  if (!updated.rows.length) return null;
  const profile = mapSellerProfileRow(updated.rows[0]);

  if (profile.userId) {
    if (nextStatus === "approved") {
      await grantUserRole(profile.userId, "seller", input.adminUserId);
    } else {
      await revokeUserRole(profile.userId, "seller");
    }
  }

  await writeAuditLog({
    actorUserId: input.adminUserId,
    action: `seller.${nextStatus}`,
    targetType: "seller_profile",
    targetId: profile.id,
    ipAddress: input.ipAddress,
    metadata: {
      sellerUserId: profile.userId,
      publisherName: profile.publisherName,
      feedback: input.feedback,
    },
  });

  return profile;
}

export async function getStoreProductInternalById(
  id: number
): Promise<StoreProductInternal | null> {
  await ensureStoreSchemaAndSeed();
  const result = await getDb().query(
    "SELECT * FROM products WHERE id = $1 LIMIT 1",
    [id]
  );
  if (result.rows.length === 0) return null;
  return mapInternalProduct(result.rows[0]);
}

export async function createMarketplaceProduct(input: {
  slug: string;
  ownerUserId: number;
  sellerProfileId: number;
  publisherType: PublisherType;
  status: ProductStatus;
  name: string;
  publisher: string;
  category: string;
  platform: string;
  version: string;
  subtitle: string;
  description: string;
  features: string[];
  iconUrl: string;
  coverImageUrl: string;
  screenshotUrls: string[];
  externalDownloadUrl: string;
  softwareArtifact: StoredSoftwareArtifact | null;
  websiteUrl: string;
  supportEmail: string;
  supportWebsiteUrl: string;
  documentationUrl: string;
  documentationNotes: string;
  supportedOs: string[];
  systemRequirements: string;
  releaseNotes: string;
  licenseType: string;
  licensingDescription: string;
  pricingModel: PricingModel;
  priceCentavos: number;
  currency: string;
  ipAddress?: string;
}): Promise<StoreProduct> {
  await ensureStoreSchemaAndSeed();
  const db = getDb();

  const isOfficial = input.publisherType === "official";
  const isPublished = input.status === "published";

  // Only link downloadable URL if approved/published; quarantined packages stay hidden until admin approves
  let activeDownloadUrl = "";
  if (input.softwareArtifact) {
    if (input.softwareArtifact.storageZone === "approved") {
      activeDownloadUrl = `/api/uploads/packages/${input.softwareArtifact.storageFilename}`;
    }
  } else if (input.externalDownloadUrl) {
    activeDownloadUrl = input.externalDownloadUrl;
  }

  const productRes = await db.query(
    `INSERT INTO products (
       slug, name, publisher, is_official, publisher_type, status,
       owner_user_id, seller_profile_id, category,
       category_id, platform, version, subtitle, description, features,
       icon_url, cover_image_url, download_url, website_url,
       contact_email, support_email, support_website_url,
       documentation_url, documentation_notes, supported_os,
       system_requirements, release_notes, license_type, cta_label,
       licensing_heading, licensing_description, pricing_model,
       price_centavos, currency, published_at, copyright_confirmed_at
     )
     VALUES (
       $1, $2, $3, $4, $5, $6,
       $7, $8, $9::text,
       (SELECT id FROM product_categories WHERE name = $9::text LIMIT 1),
       $10, $11, $12, $13, $14::jsonb,
       $15, $16, $17, $18,
       $19::text, $19::text, $20,
       $21, $22, $23::jsonb,
       $24, $25, $26, $27,
       'Licensing & distribution', $28, $29,
       $30, $31, $32, NOW()
     )
     RETURNING *`,
    [
      input.slug,
      input.name,
      input.publisher,
      isOfficial,
      input.publisherType,
      input.status,
      input.ownerUserId,
      input.sellerProfileId,
      input.category,
      input.platform,
      input.version,
      input.subtitle,
      input.description,
      JSON.stringify(input.features),
      input.iconUrl,
      input.coverImageUrl,
      activeDownloadUrl,
      input.websiteUrl,
      input.supportEmail,
      input.supportWebsiteUrl,
      input.documentationUrl,
      input.documentationNotes,
      JSON.stringify(input.supportedOs),
      input.systemRequirements,
      input.releaseNotes,
      input.licenseType,
      input.pricingModel === "free" ? "Download Free" : "Pay & Download",
      input.licensingDescription ||
        `Distributed by ${input.publisher} under ${input.licenseType}.`,
      input.pricingModel,
      input.pricingModel === "free" ? 0 : input.priceCentavos,
      input.currency,
      isPublished ? new Date().toISOString() : null,
    ]
  );

  const productRow = productRes.rows[0];
  const productId = Number(productRow.id);

  // Insert product media rows
  if (input.iconUrl) {
    await db.query(
      `INSERT INTO product_media (product_id, media_type, file_url, alt_text, sort_order)
       VALUES ($1, 'logo', $2, $3, 0)`,
      [productId, input.iconUrl, `${input.name} logo`]
    );
  }
  if (input.coverImageUrl) {
    await db.query(
      `INSERT INTO product_media (product_id, media_type, file_url, alt_text, sort_order)
       VALUES ($1, 'cover', $2, $3, 0)`,
      [productId, input.coverImageUrl, `${input.name} cover image`]
    );
  }
  for (let i = 0; i < input.screenshotUrls.length; i++) {
    await db.query(
      `INSERT INTO product_media (product_id, media_type, file_url, alt_text, sort_order)
       VALUES ($1, 'screenshot', $2, $3, $4)`,
      [productId, input.screenshotUrls[i], `${input.name} screenshot ${i + 1}`, i]
    );
  }

  // Create initial product_releases row
  const storageZone = input.softwareArtifact
    ? input.softwareArtifact.storageZone
    : input.externalDownloadUrl
    ? "external"
    : "license_kit";

  const releaseRes = await db.query<{ id: number }>(
    `INSERT INTO product_releases (
       product_id, version, release_notes, original_filename,
       storage_zone, storage_filename, external_url,
       file_size_bytes, sha256_hash, scan_status, scan_details,
       release_status, uploaded_by, approved_by, approved_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
     RETURNING id`,
    [
      productId,
      input.version,
      input.releaseNotes,
      input.softwareArtifact?.originalFilename ?? "",
      storageZone,
      input.softwareArtifact?.storageFilename ?? "",
      input.externalDownloadUrl,
      input.softwareArtifact?.fileSizeBytes ?? 0,
      input.softwareArtifact?.sha256Hash ?? "",
      input.softwareArtifact?.scanStatus ?? "clean",
      input.softwareArtifact?.scanDetails ??
        (input.externalDownloadUrl
          ? "External installer link pending review."
          : "License & deployment kit delivery."),
      input.status,
      input.ownerUserId,
      isPublished ? input.ownerUserId : null,
      isPublished ? new Date().toISOString() : null,
    ]
  );

  const releaseId = releaseRes.rows[0].id;

  // Record submission history
  await db.query(
    `INSERT INTO product_submissions (
       product_id, release_id, submitted_by, submission_type, status,
       reviewed_by, reviewed_at
     )
     VALUES ($1, $2, $3, 'initial', $4, $5, $6)`,
    [
      productId,
      releaseId,
      input.ownerUserId,
      input.status,
      isPublished ? input.ownerUserId : null,
      isPublished ? new Date().toISOString() : null,
    ]
  );

  await writeAuditLog({
    actorUserId: input.ownerUserId,
    action:
      input.status === "draft"
        ? "product.draft_saved"
        : input.status === "published"
        ? "product.official_published"
        : "product.submitted_for_review",
    targetType: "product",
    targetId: productId,
    ipAddress: input.ipAddress,
    metadata: {
      name: input.name,
      publisherType: input.publisherType,
      status: input.status,
      hasArtifact: Boolean(input.softwareArtifact),
      storageZone,
      scanStatus: input.softwareArtifact?.scanStatus ?? null,
    },
  });

  const [hydrated] = await attachMediaAndReleases([productRow], true);
  return hydrated;
}

export async function updateMarketplaceProduct(input: {
  productId: number;
  actorUserId: number;
  isAdmin: boolean;
  action: "draft" | "submit" | "publish";
  name: string;
  category: string;
  platform: string;
  version: string;
  subtitle: string;
  description: string;
  features: string[];
  iconUrl?: string;
  coverImageUrl?: string;
  newScreenshotUrls?: string[];
  externalDownloadUrl?: string;
  softwareArtifact?: StoredSoftwareArtifact | null;
  websiteUrl: string;
  supportEmail: string;
  supportWebsiteUrl: string;
  documentationUrl: string;
  documentationNotes: string;
  supportedOs: string[];
  systemRequirements: string;
  releaseNotes: string;
  licenseType: string;
  licensingDescription: string;
  pricingModel: PricingModel;
  priceCentavos: number;
  currency: string;
  ipAddress?: string;
}): Promise<{ product: StoreProduct } | { error: string; statusCode: number }> {
  await ensureStoreSchemaAndSeed();
  const db = getDb();

  const existingRes = await db.query("SELECT * FROM products WHERE id = $1 LIMIT 1", [
    input.productId,
  ]);
  if (existingRes.rows.length === 0) {
    return { error: "Product not found.", statusCode: 404 };
  }

  const existing = mapInternalProduct(existingRes.rows[0]);
  if (!input.isAdmin && existing.ownerUserId !== input.actorUserId) {
    return { error: "You do not have permission to edit this product.", statusCode: 403 };
  }

  if (!input.isAdmin && existing.status === "suspended") {
    return {
      error: "Suspended products cannot be edited. Contact VisualSec support.",
      statusCode: 403,
    };
  }

  // Enforce review workflow: non-admin sellers can NEVER self-publish
  let nextStatus: ProductStatus = existing.status;
  let submissionType: "resubmission" | "new_release" | "security_update" =
    "resubmission";

  const hasNewRelease =
    Boolean(input.softwareArtifact) ||
    input.version !== existing.version ||
    (input.externalDownloadUrl &&
      input.externalDownloadUrl !== existing.downloadUrl);

  const hasSecuritySensitiveChange =
    input.websiteUrl !== existing.websiteUrl ||
    input.documentationUrl !== existing.documentationUrl ||
    input.supportEmail !== existing.supportEmail ||
    input.supportWebsiteUrl !== existing.supportWebsiteUrl ||
    input.pricingModel !== existing.pricingModel ||
    input.priceCentavos !== existing.priceCentavos;

  if (input.isAdmin) {
    nextStatus =
      input.action === "publish"
        ? "published"
        : input.action === "draft"
        ? "draft"
        : "pending_review";
  } else {
    if (input.action === "draft" && existing.status === "draft") {
      nextStatus = "draft";
    } else {
      // Submitting draft/changes_requested/rejected OR updating published product -> pending_review
      nextStatus = "pending_review";
      if (existing.status === "published") {
        submissionType = hasNewRelease ? "new_release" : "security_update";
      } else if (hasNewRelease) {
        submissionType = "new_release";
      } else if (hasSecuritySensitiveChange) {
        submissionType = "security_update";
      }
    }
  }

  const nextIconUrl = input.iconUrl || existing.iconUrl;
  const nextCoverUrl = input.coverImageUrl || existing.coverImageUrl;

  let nextDownloadUrl = existing.downloadUrl;
  if (input.softwareArtifact) {
    if (input.softwareArtifact.storageZone === "approved") {
      nextDownloadUrl = `/api/uploads/packages/${input.softwareArtifact.storageFilename}`;
    } else if (nextStatus !== "published") {
      // Clear active download URL while quarantined update awaits review
      nextDownloadUrl = "";
    }
  } else if (input.externalDownloadUrl !== undefined && input.externalDownloadUrl !== "") {
    nextDownloadUrl = input.externalDownloadUrl;
  }

  const updatedRes = await db.query(
    `UPDATE products
     SET name = $2,
         category = $3::text,
         category_id = (SELECT id FROM product_categories WHERE name = $3::text LIMIT 1),
         platform = $4,
         version = $5,
         subtitle = $6,
         description = $7,
         features = $8::jsonb,
         icon_url = $9,
         cover_image_url = $10,
         download_url = $11,
         website_url = $12,
         contact_email = $13::text,
         support_email = $13::text,
         support_website_url = $14,
         documentation_url = $15,
         documentation_notes = $16,
         supported_os = $17::jsonb,
         system_requirements = $18,
         release_notes = $19,
         license_type = $20,
         licensing_description = $21,
         pricing_model = $22,
         price_centavos = $23,
         currency = $24,
         status = $25::text,
         published_at = CASE WHEN $25::text = 'published' THEN COALESCE(published_at, NOW()) ELSE published_at END,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      input.productId,
      input.name,
      input.category,
      input.platform,
      input.version,
      input.subtitle,
      input.description,
      JSON.stringify(input.features),
      nextIconUrl,
      nextCoverUrl,
      nextDownloadUrl,
      input.websiteUrl,
      input.supportEmail,
      input.supportWebsiteUrl,
      input.documentationUrl,
      input.documentationNotes,
      JSON.stringify(input.supportedOs),
      input.systemRequirements,
      input.releaseNotes,
      input.licenseType,
      input.licensingDescription || existing.licensingDescription,
      input.pricingModel,
      input.pricingModel === "free" ? 0 : input.priceCentavos,
      input.currency,
      nextStatus,
    ]
  );

  if (input.newScreenshotUrls && input.newScreenshotUrls.length > 0) {
    const countRes = await db.query<{ cnt: string }>(
      "SELECT COUNT(*)::text AS cnt FROM product_media WHERE product_id = $1 AND media_type = 'screenshot'",
      [input.productId]
    );
    const startIdx = Number(countRes.rows[0]?.cnt ?? 0);
    for (let i = 0; i < input.newScreenshotUrls.length; i++) {
      await db.query(
        `INSERT INTO product_media (product_id, media_type, file_url, alt_text, sort_order)
         VALUES ($1, 'screenshot', $2, $3, $4)`,
        [
          input.productId,
          input.newScreenshotUrls[i],
          `${input.name} screenshot ${startIdx + i + 1}`,
          startIdx + i,
        ]
      );
    }
  }

  let releaseId: number | null = null;
  if (input.softwareArtifact || hasNewRelease) {
    const relRes = await db.query<{ id: number }>(
      `INSERT INTO product_releases (
         product_id, version, release_notes, original_filename,
         storage_zone, storage_filename, external_url,
         file_size_bytes, sha256_hash, scan_status, scan_details,
         release_status, uploaded_by, approved_by, approved_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING id`,
      [
        input.productId,
        input.version,
        input.releaseNotes,
        input.softwareArtifact?.originalFilename ?? "",
        input.softwareArtifact
          ? input.softwareArtifact.storageZone
          : input.externalDownloadUrl
          ? "external"
          : "license_kit",
        input.softwareArtifact?.storageFilename ?? "",
        input.externalDownloadUrl ?? "",
        input.softwareArtifact?.fileSizeBytes ?? 0,
        input.softwareArtifact?.sha256Hash ?? "",
        input.softwareArtifact?.scanStatus ?? "clean",
        input.softwareArtifact?.scanDetails ?? "Updated release metadata.",
        nextStatus,
        input.actorUserId,
        nextStatus === "published" ? input.actorUserId : null,
        nextStatus === "published" ? new Date().toISOString() : null,
      ]
    );
    releaseId = relRes.rows[0].id;
  }

  if (nextStatus === "pending_review") {
    await db.query(
      `INSERT INTO product_submissions (product_id, release_id, submitted_by, submission_type, status)
       VALUES ($1, $2, $3, $4, 'pending_review')`,
      [input.productId, releaseId, input.actorUserId, submissionType]
    );
  }

  await writeAuditLog({
    actorUserId: input.actorUserId,
    action:
      nextStatus === "pending_review"
        ? `product.${submissionType}`
        : `product.updated_${nextStatus}`,
    targetType: "product",
    targetId: input.productId,
    ipAddress: input.ipAddress,
    metadata: {
      previousStatus: existing.status,
      nextStatus,
      version: input.version,
    },
  });

  const [hydrated] = await attachMediaAndReleases([updatedRes.rows[0]], true);
  return { product: hydrated };
}

export type AdminReviewAction =
  | "approve"
  | "publish"
  | "request_changes"
  | "reject"
  | "unpublish"
  | "suspend"
  | "archive";

export async function reviewProductSubmission(input: {
  productId: number;
  adminUserId: number;
  action: AdminReviewAction;
  feedback: string;
  ipAddress?: string;
}): Promise<StoreProduct | null> {
  await ensureStoreSchemaAndSeed();
  const db = getDb();

  const existingRes = await db.query(
    "SELECT * FROM products WHERE id = $1 LIMIT 1",
    [input.productId]
  );
  if (existingRes.rows.length === 0) return null;

  const statusMap: Record<AdminReviewAction, ProductStatus> = {
    approve: "approved",
    publish: "published",
    request_changes: "changes_requested",
    reject: "rejected",
    unpublish: "draft",
    suspend: "suspended",
    archive: "archived",
  };
  const nextStatus = statusMap[input.action];

  // Fetch latest release to promote from quarantine on approve/publish, or quarantine on suspend
  const latestRelRes = await db.query(
    `SELECT * FROM product_releases
     WHERE product_id = $1
     ORDER BY created_at DESC, id DESC
     LIMIT 1`,
    [input.productId]
  );

  let updatedDownloadUrl: string | null = null;
  let releaseId: number | null = null;

  if (latestRelRes.rows.length > 0) {
    const rel = latestRelRes.rows[0];
    releaseId = Number(rel.id);
    const storageZone = String(rel.storage_zone);
    const storageFilename = String(rel.storage_filename ?? "");
    const externalUrl = String(rel.external_url ?? "");

    if (input.action === "approve" || input.action === "publish") {
      if (storageZone === "quarantine" && storageFilename) {
        const promoted = promoteQuarantinedPackage(storageFilename);
        if (promoted) {
          await db.query(
            `UPDATE product_releases
             SET storage_zone = 'approved',
                 release_status = $2,
                 approved_by = $3,
                 approved_at = NOW()
             WHERE id = $1`,
            [releaseId, nextStatus, input.adminUserId]
          );
          updatedDownloadUrl = `/api/uploads/packages/${storageFilename}`;
        }
      } else {
        await db.query(
          `UPDATE product_releases
           SET release_status = $2,
               approved_by = $3,
               approved_at = NOW()
           WHERE id = $1`,
          [releaseId, nextStatus, input.adminUserId]
        );
        if (storageZone === "approved" && storageFilename) {
          updatedDownloadUrl = `/api/uploads/packages/${storageFilename}`;
        } else if (storageZone === "external" && externalUrl) {
          updatedDownloadUrl = externalUrl;
        }
      }
    } else if (input.action === "suspend") {
      if (storageZone === "approved" && storageFilename) {
        quarantineApprovedPackage(storageFilename);
        await db.query(
          `UPDATE product_releases
           SET storage_zone = 'quarantine', release_status = 'suspended'
           WHERE id = $1`,
          [releaseId]
        );
      }
      updatedDownloadUrl = "";
    } else {
      await db.query(
        `UPDATE product_releases SET release_status = $2 WHERE id = $1`,
        [releaseId, nextStatus]
      );
    }
  }

  const updatedProductRes = await db.query(
    `UPDATE products
     SET status = $2::text,
         review_feedback = $3,
         reviewed_by = $4,
         reviewed_at = NOW(),
         download_url = COALESCE($5, download_url),
         published_at = CASE WHEN $2::text = 'published' THEN COALESCE(published_at, NOW()) ELSE published_at END,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      input.productId,
      nextStatus,
      input.feedback,
      input.adminUserId,
      updatedDownloadUrl,
    ]
  );

  // Record review notification in product_submissions so seller sees feedback
  await db.query(
    `INSERT INTO product_submissions (
       product_id, release_id, submitted_by, submission_type, status,
       admin_feedback, reviewed_by, reviewed_at, seller_notified_at
     )
     VALUES ($1, $2, $3, 'resubmission', $4, $5, $6, NOW(), NOW())`,
    [
      input.productId,
      releaseId,
      updatedProductRes.rows[0].owner_user_id ?? null,
      nextStatus,
      input.feedback,
      input.adminUserId,
    ]
  );

  await writeAuditLog({
    actorUserId: input.adminUserId,
    action: `product.admin_${input.action}`,
    targetType: "product",
    targetId: input.productId,
    ipAddress: input.ipAddress,
    metadata: {
      nextStatus,
      feedback: input.feedback,
      releasePromoted: Boolean(updatedDownloadUrl),
    },
  });

  const [hydrated] = await attachMediaAndReleases(
    [updatedProductRes.rows[0]],
    true
  );
  return hydrated;
}

export async function findUniqueSlug(baseSlug: string): Promise<string> {
  await ensureStoreSchemaAndSeed();
  const db = getDb();
  let candidate = baseSlug || "app";
  let suffix = 2;
  while (true) {
    const check = await db.query(
      "SELECT 1 FROM products WHERE slug = $1 LIMIT 1",
      [candidate]
    );
    if (check.rows.length === 0) return candidate;
    candidate = `${baseSlug}-${suffix++}`.slice(0, 140);
  }
}
