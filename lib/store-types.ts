export const STORE_CATEGORIES = [
  "IPTV & Media",
  "ISP & Billing",
  "AI & Automation",
  "Network Security",
  "Developer Tools",
  "Utilities",
  "Other",
] as const;

export type StoreCategory = (typeof STORE_CATEGORIES)[number];

export const STORE_LICENSE_TYPES = [
  "Authorized License",
  "Commercial License",
  "Single-User License",
  "Enterprise License",
  "Consultancy & License",
  "Open Source (MIT / Apache / GPL)",
  "Freeware",
] as const;

export const STORE_PLATFORMS = [
  "Web / Cloud",
  "Android / TV / Mobile",
  "Linux / Server",
  "Linux Bootable ISO",
  "Windows / macOS",
  "NVIDIA Jetson / Edge",
  "Cross-Platform",
] as const;

export const STORE_SUPPORTED_OS = [
  "Windows",
  "macOS",
  "Linux",
  "Android",
  "Android TV",
  "iOS",
  "Web / Cloud",
  "Bootable ISO / Appliance",
  "NVIDIA Jetson / Edge",
] as const;

export const STORE_CURRENCIES = ["PHP", "USD"] as const;

export type RoleName = "customer" | "seller" | "admin" | "staff" | "superadmin";
export type SellerStatus = "pending" | "approved" | "rejected" | "suspended";
export type SellerAccountType = "individual" | "business";
export type PublisherType = "official" | "third_party";
export type PricingModel = "free" | "paid";
export type BillingInterval = "one_time" | "annual" | "monthly";
export type ProductStatus =
  | "draft"
  | "pending_review"
  | "changes_requested"
  | "approved"
  | "published"
  | "rejected"
  | "suspended"
  | "archived";

export type ScanStatus =
  | "pending_scan"
  | "clean"
  | "flagged"
  | "scanner_unavailable";

export type PaymentMethod = "gcash" | "card" | "bank_transfer";
export type DeliveryType = "package" | "external" | "license-kit";

export type OrderStatus =
  | "pending"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded"
  | "expired";

export type PaymentStatus =
  | "pending"
  | "verified"
  | "failed"
  | "cancelled"
  | "refunded"
  | "expired";

export type LicenseStatus = "active" | "expired" | "suspended" | "revoked";

export type ProductButtonState =
  | "unauthenticated"
  | "eligible"
  | "free"
  | "payment_pending"
  | "payment_failed"
  | "purchased"
  | "update_available"
  | "license_expired"
  | "license_restricted"
  | "unavailable";

export interface SellerProfile {
  id: number;
  userId: number | null;
  publisherName: string;
  accountType: SellerAccountType;
  companyName: string;
  contactEmail: string;
  contactNumber: string;
  countryRegion: string;
  websiteUrl: string;
  description: string;
  agreementAcceptedAt: string;
  status: SellerStatus;
  reviewFeedback: string;
  reviewedAt: string | null;
  isOfficialCompany: boolean;
  createdAt: string;
  updatedAt: string;
  applicantName?: string;
  applicantEmail?: string;
  applicantEmailVerified?: boolean;
}

export interface ProductMediaItem {
  id: number;
  mediaType: "logo" | "cover" | "screenshot";
  fileUrl: string;
  altText: string;
  sortOrder: number;
}

export interface ProductReleaseSummary {
  id: number;
  version: string;
  releaseNotes: string;
  originalFilename: string;
  storageZone: "quarantine" | "approved" | "external" | "license_kit";
  fileSizeBytes: number;
  sha256Hash: string;
  scanStatus: ScanStatus;
  scanDetails: string;
  releaseStatus: ProductStatus;
  createdAt: string;
}

export interface ProductSubmissionRecord {
  id: number;
  productId: number;
  submissionType:
    | "initial"
    | "resubmission"
    | "new_release"
    | "security_update";
  status: ProductStatus;
  adminFeedback: string;
  reviewedAt: string | null;
  sellerNotifiedAt: string | null;
  sellerReadAt: string | null;
  createdAt: string;
}

export interface StoreProduct {
  id: number;
  slug: string;
  name: string;
  publisher: string;
  isOfficial: boolean;
  publisherType: PublisherType;
  status: ProductStatus;
  ownerUserId: number | null;
  sellerProfileId: number | null;
  category: string;
  platform: string;
  version: string;
  subtitle: string;
  description: string;
  features: string[];
  iconUrl: string;
  coverImageUrl: string;
  media: ProductMediaItem[];
  websiteUrl: string;
  contactEmail: string;
  supportEmail: string;
  supportWebsiteUrl: string;
  documentationUrl: string;
  documentationNotes: string;
  supportedOs: string[];
  systemRequirements: string;
  releaseNotes: string;
  licenseType: string;
  licensingScheme: string;
  billingInterval: BillingInterval;
  supportsMultipleLicenses: boolean;
  maxActivations: number;
  ctaLabel: string;
  licensingHeading: string;
  licensingDescription: string;
  pricingModel: PricingModel;
  priceCentavos: number;
  currency: string;
  deliveryType: DeliveryType;
  downloadsCount: number;
  reviewFeedback: string;
  reviewedAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  latestRelease?: ProductReleaseSummary | null;
}

export interface CustomerOrderSummary {
  id: number;
  orderReference: string;
  status: OrderStatus;
  subtotalCentavos: number;
  discountCentavos: number;
  taxCentavos: number;
  totalCentavos: number;
  currency: string;
  billingName: string;
  billingCompany: string;
  billingPhone: string;
  paidAt: string | null;
  createdAt: string;
  productId: number;
  productSlug: string;
  productName: string;
  publisherName: string;
  licenseType: string;
  quantity: number;
  paymentId: number | null;
  paymentProvider: string;
  paymentMethod: PaymentMethod | null;
  paymentAccountHint: string;
  paymentStatus: PaymentStatus | null;
  paymentFailureReason: string;
}

export interface CustomerLicenseSummary {
  id: number;
  productId: number;
  productSlug: string;
  productName: string;
  productVersion: string;
  productIconUrl: string;
  productDeliveryType: DeliveryType;
  publisherName: string;
  publisherType: PublisherType;
  orderReference: string;
  licenseKey: string;
  licenseType: string;
  licensingScheme: string;
  status: LicenseStatus;
  maxActivations: number;
  activeActivationsCount: number;
  issuedVersion: string;
  issuedAt: string;
  expiresAt: string | null;
  restrictionReason: string;
  releaseNotes: string;
  updateAvailable: boolean;
}

export interface CustomerDownloadRecord {
  id: number;
  productId: number;
  productSlug: string;
  productName: string;
  versionDownloaded: string;
  downloadedAt: string;
}

export interface CustomerProductEntitlement {
  productId: number;
  state: ProductButtonState;
  license: CustomerLicenseSummary | null;
  latestOrder: CustomerOrderSummary | null;
  canPurchaseAdditional: boolean;
}

export interface AuditLogEntry {
  id: number;
  actorUserId: number | null;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId: string;
  ipAddress: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export function isProductFree(
  product: Pick<StoreProduct, "pricingModel" | "priceCentavos">
): boolean {
  return product.pricingModel === "free" || product.priceCentavos <= 0;
}

export function formatPrice(
  centavos: number,
  currency = "PHP",
  pricingModel: PricingModel = "paid"
): string {
  if (pricingModel === "free" || centavos <= 0) {
    return "Free";
  }
  const amount = Math.max(0, centavos) / 100;
  const locale = currency === "USD" ? "en-US" : "en-PH";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency === "USD" ? "$" : "₱"}${amount.toFixed(2)}`;
  }
}

export function formatBillingInterval(
  interval: BillingInterval,
  pricingModel: PricingModel = "paid"
): string {
  if (pricingModel === "free") return "No license required";
  switch (interval) {
    case "one_time":
      return "One-time payment";
    case "annual":
      return "Annual renewable license";
    case "monthly":
      return "Monthly renewable license";
  }
}

export function formatShortBillingLabel(
  interval: BillingInterval,
  isFree = false
): string {
  if (isFree) return "";
  switch (interval) {
    case "monthly":
      return "/mo";
    case "annual":
      return "/yr";
    case "one_time":
    default:
      return "one-time";
  }
}

export function formatPaymentMethod(method: PaymentMethod): string {
  switch (method) {
    case "gcash":
      return "GCash";
    case "card":
      return "Credit / Debit Card";
    case "bank_transfer":
      return "Bank Transfer";
  }
}

export function formatProductStatus(status: ProductStatus): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "pending_review":
      return "Pending Review";
    case "changes_requested":
      return "Changes Requested";
    case "approved":
      return "Approved";
    case "published":
      return "Published";
    case "rejected":
      return "Rejected";
    case "suspended":
      return "Suspended";
    case "archived":
      return "Archived";
  }
}

export function formatSellerStatus(status: SellerStatus): string {
  switch (status) {
    case "pending":
      return "Pending Review";
    case "approved":
      return "Approved Seller";
    case "rejected":
      return "Application Rejected";
    case "suspended":
      return "Account Suspended";
  }
}

export function formatOrderStatus(status: OrderStatus): string {
  switch (status) {
    case "pending":
      return "Payment Pending";
    case "paid":
      return "Paid";
    case "failed":
      return "Payment Failed";
    case "cancelled":
      return "Cancelled";
    case "refunded":
      return "Refunded";
    case "expired":
      return "Expired";
  }
}

export function formatLicenseStatus(status: LicenseStatus): string {
  switch (status) {
    case "active":
      return "Active";
    case "expired":
      return "Expired";
    case "suspended":
      return "Suspended";
    case "revoked":
      return "Revoked";
  }
}

export type ProductInstallMethod = "cli" | "download";

const CLI_INSTALL_SLUGS = new Set(["visiondns", "radiust", "ai-swarm"]);

/**
 * Determines whether a product is installed via CLI (Linux/server tools)
 * or via direct file download (apps, installers, bootable ISOs).
 */
export function getProductInstallMethod(
  product: Pick<StoreProduct, "slug" | "platform">
): ProductInstallMethod {
  if (CLI_INSTALL_SLUGS.has(product.slug.toLowerCase())) {
    return "cli";
  }
  if (/\bcli\b/i.test(product.platform)) {
    return "cli";
  }
  return "download";
}

export function buildCliInstallCommand(
  slug: string,
  options?: { origin?: string; licenseKey?: string | null }
): string {
  const baseOrigin = (
    options?.origin || "https://visualsec.solutions"
  ).replace(/\/+$/, "");
  const encodedSlug = encodeURIComponent(slug);
  if (options?.licenseKey) {
    const encodedKey = encodeURIComponent(options.licenseKey);
    return `curl -fsSL "${baseOrigin}/api/install/${encodedSlug}?license=${encodedKey}" | sudo bash`;
  }
  return `curl -fsSL "${baseOrigin}/api/install/${encodedSlug}" | sudo bash`;
}
