"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Link from "../../top-navigation-link";
import {
  buildCliInstallCommand,
  formatBillingInterval,
  formatLicenseStatus,
  formatOrderStatus,
  formatPaymentMethod,
  formatPrice,
  getProductInstallMethod,
  isProductFree,
  type CustomerProductEntitlement,
  type ProductButtonState,
  type StoreProduct,
} from "@/lib/store-types";
import { ProductIcon } from "./product-icon";

export type ProductDetailAction =
  | "purchase"
  | "view_pending"
  | "retry_payment"
  | "renew"
  | "additional_license";

interface ProductDetailModalProps {
  product: StoreProduct;
  entitlement: CustomerProductEntitlement | null;
  isAuthenticated: boolean;
  disableEscape?: boolean;
  onClose: () => void;
  onAction: (action: ProductDetailAction) => void;
  onDownloadStarted: (productId: number) => void;
}

export function ProductDetailModal({
  product,
  entitlement,
  isAuthenticated,
  disableEscape = false,
  onClose,
  onAction,
  onDownloadStarted,
}: ProductDetailModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [showLicenseNotice, setShowLicenseNotice] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !disableEscape) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [disableEscape, onClose]);

  const isFree = isProductFree(product);
  const formattedPrice = formatPrice(
    product.priceCentavos,
    product.currency,
    product.pricingModel
  );
  const billingCaption = formatBillingInterval(
    product.billingInterval,
    isFree ? "free" : product.pricingModel
  );

  const buttonState: ProductButtonState = (() => {
    if (product.status !== "published") return "unavailable";
    if (entitlement) return entitlement.state;
    if (isFree) return "free";
    return isAuthenticated ? "eligible" : "unauthenticated";
  })();

  const activeLicense = entitlement?.license ?? null;
  const latestOrder = entitlement?.latestOrder ?? null;
  const isOwnedActive =
    buttonState === "purchased" || buttonState === "update_available";
  const isCliInstall = getProductInstallMethod(product) === "cli";
  const isAvailable = product.status === "published";

  const cliCommand = buildCliInstallCommand(product.slug, {
    origin:
      typeof window !== "undefined"
        ? window.location.origin
        : "https://visualsec.solutions",
    licenseKey: isOwnedActive ? activeLicense?.licenseKey ?? null : null,
  });

  const screenshots = product.media.filter((m) => m.mediaType === "screenshot");
  const supportEmail = product.supportEmail || product.contactEmail;
  const publisherName = product.isOfficial ? "VisualSec" : product.publisher;

  const descriptionParagraphs = product.description
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  async function handleAuthorizedDownload() {
    if (downloading) return;
    setDownloadError(null);
    setDownloading(true);
    try {
      const checkRes = await fetch(`/api/products/${product.id}/download`, {
        method: "POST",
      });
      const checkData = (await checkRes.json().catch(() => ({}))) as {
        ok?: boolean;
        downloadEndpoint?: string;
        error?: string;
      };

      if (!checkRes.ok || !checkData.ok || !checkData.downloadEndpoint) {
        setDownloadError(
          checkData.error ||
            "You are not currently authorized to download this software."
        );
        return;
      }

      onDownloadStarted(product.id);

      if (product.deliveryType === "external") {
        window.open(checkData.downloadEndpoint, "_blank", "noopener,noreferrer");
        return;
      }

      const link = document.createElement("a");
      link.href = checkData.downloadEndpoint;
      link.download = "";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setDownloadError("Network error while verifying download access.");
    } finally {
      setDownloading(false);
    }
  }

  async function copyTextToClipboard(text: string): Promise<boolean> {
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to legacy textarea copy fallback (works on HTTP / LAN origins)
      }
    }

    if (typeof document === "undefined") return false;
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      textarea.style.left = "-9999px";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      const copied = document.execCommand("copy");
      textarea.remove();
      return copied;
    } catch {
      return false;
    }
  }

  async function handleShare() {
    const shareUrl = `${window.location.origin}/products?app=${encodeURIComponent(
      product.slug
    )}`;
    if (await copyTextToClipboard(shareUrl)) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    }
  }

  async function handleCopyLicenseKey() {
    if (!activeLicense) return;
    if (await copyTextToClipboard(activeLicense.licenseKey)) {
      setCopiedKey(true);
      window.setTimeout(() => setCopiedKey(false), 2000);
    }
  }

  async function handleCopyCliCommand() {
    if (await copyTextToClipboard(cliCommand)) {
      setCopiedCli(true);
      window.setTimeout(() => setCopiedCli(false), 2000);
    }
  }

  function renderInstallAction() {
    if (!isAvailable) {
      return (
        <button
          type="button"
          disabled
          className="inline-flex h-11 w-full cursor-not-allowed items-center justify-center rounded border border-black/10 bg-[#f3f5f8] px-4 text-sm font-semibold text-[#647a90]"
        >
          Currently Unavailable
        </button>
      );
    }

    if (isCliInstall) {
      return (
        <div className="space-y-2">
          <div className="rounded border border-black/15 bg-[#1e293b] p-3 text-left">
            <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-300">
              <span>Install via CLI</span>
              <span>{product.version}</span>
            </div>
            <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11.5px] leading-5 text-slate-100">
              <code>{cliCommand}</code>
            </pre>
          </div>
          <button
            type="button"
            onClick={handleCopyCliCommand}
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#0d6b4b] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#09553b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6b4b]"
          >
            <svg
              className="size-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </svg>
            {copiedCli ? "Copied CLI Command" : "Copy CLI Command"}
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={handleAuthorizedDownload}
        disabled={downloading}
        className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#0d6b4b] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#09553b] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6b4b]"
      >
        <svg
          className="size-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" x2="12" y1="15" y2="3" />
        </svg>
        {downloading
          ? "Preparing download..."
          : buttonState === "update_available"
            ? `Download Update (${product.version})`
            : "Download"}
      </button>
    );
  }

  function renderLicenseAction() {
    if (!isAvailable || isFree || isOwnedActive) return null;

    const baseBtn =
      "inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2";

    switch (buttonState) {
      case "payment_pending":
        return (
          <button
            type="button"
            onClick={() => onAction("view_pending")}
            className={`${baseBtn} bg-amber-600 text-white hover:bg-amber-700 focus-visible:outline-amber-600`}
          >
            View Payment Status
          </button>
        );

      case "payment_failed":
        return (
          <button
            type="button"
            onClick={() => onAction("retry_payment")}
            className={`${baseBtn} bg-[#0064e0] text-white hover:bg-[#0052b8] focus-visible:outline-[#0064e0]`}
          >
            Retry Payment
          </button>
        );

      case "license_expired":
        return (
          <button
            type="button"
            onClick={() => onAction("renew")}
            className={`${baseBtn} bg-[#0064e0] text-white hover:bg-[#0052b8] focus-visible:outline-[#0064e0]`}
          >
            Renew License
          </button>
        );

      case "license_restricted":
        return (
          <button
            type="button"
            onClick={() => setShowLicenseNotice(true)}
            className={`${baseBtn} border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 focus-visible:outline-rose-600`}
          >
            View License Status
          </button>
        );

      case "unauthenticated":
      case "eligible":
      default:
        return (
          <button
            type="button"
            onClick={() => onAction("purchase")}
            className={`${baseBtn} bg-[#0064e0] text-white hover:bg-[#0052b8] focus-visible:outline-[#0064e0]`}
          >
            Purchase License
          </button>
        );
    }
  }

  const hasResourceLinks = Boolean(
    product.isOfficial ||
      product.documentationUrl ||
      product.websiteUrl ||
      supportEmail ||
      product.supportWebsiteUrl
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="flex max-h-[92dvh] w-full max-w-[920px] flex-col overflow-hidden rounded-t-md border border-black/15 bg-white shadow-[0_24px_60px_-16px_rgba(0,35,75,0.32)] sm:rounded-md"
      >
        {/* Scrollable Modal Container (Zocdoc-style #d6e5f3 Hero Band + White 2-Column Body) */}
        <div className="overflow-y-auto">
          {/* Zocdoc-Inspired #d6e5f3 Hero Band */}
          <header className="relative bg-[#d6e5f3] px-5 pb-6 pt-4 sm:px-8 sm:pb-7 sm:pt-5">
            {/* Top Utility Row */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/85 px-3 py-1 text-xs font-semibold text-[#333333]">
                  {product.isOfficial ? (
                    <>
                      <svg
                        className="size-3.5 text-[#0064e0]"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.403 12.652a3 3 0 0 0 0-5.304 3 3 0 0 0-3.75-3.751 3 3 0 0 0-5.305 0 3 3 0 0 0-3.751 3.75 3 3 0 0 0 0 5.305 3 3 0 0 0 3.75 3.751 3 3 0 0 0 5.305 0 3 3 0 0 0 3.751-3.75Zm-2.546-4.46a.75.75 0 0 0-1.214-.883l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Official VisualSec
                    </>
                  ) : (
                    "Verified Third-Party"
                  )}
                </span>
                <span className="truncate text-xs font-semibold text-[#333333]/75">
                  {product.category}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded border border-[#333333]/20 bg-white/85 px-3 text-xs font-semibold text-[#333333] transition-colors hover:border-[#333333] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                >
                  <svg
                    className="size-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                  </svg>
                  {copiedLink ? "Link copied" : "Share"}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close product details"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded border border-[#333333]/20 bg-white/85 text-[#333333] transition-colors hover:border-[#333333] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                >
                  <svg
                    className="size-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Product Identity Row */}
            <div className="mt-5 flex items-start gap-4 sm:gap-5">
              <div className="relative size-[68px] shrink-0 overflow-hidden rounded border border-black/10 bg-white shadow-[0_2px_10px_rgba(0,35,75,0.08)] sm:size-[78px]">
                <ProductIcon
                  name={product.name}
                  category={product.category}
                  iconUrl={product.iconUrl || product.coverImageUrl}
                  variant="tile"
                />
              </div>

              <div className="min-w-0 flex-1">
                <h2
                  id="product-modal-title"
                  className="text-xl font-semibold leading-7 tracking-[-0.02em] text-[#333333] sm:text-[26px] sm:leading-[34px]"
                >
                  {product.name}
                </h2>

                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-medium text-[#333333]/80">
                  <span>Published by {publisherName}</span>
                  {product.isOfficial ? (
                    <svg
                      className="size-4 text-[#0064e0]"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-label="Official VisualSec software"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.403 12.652a3 3 0 0 0 0-5.304 3 3 0 0 0-3.75-3.751 3 3 0 0 0-5.305 0 3 3 0 0 0-3.751 3.75 3 3 0 0 0 0 5.305 3 3 0 0 0 3.75 3.751 3 3 0 0 0 5.305 0 3 3 0 0 0 3.751-3.75Zm-2.546-4.46a.75.75 0 0 0-1.214-.883l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : null}
                </p>

                {product.subtitle ? (
                  <p className="mt-2 max-w-[620px] text-sm font-medium leading-6 text-[#333333]/80">
                    {product.subtitle}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Zocdoc-Style White Segmented Fact Bar */}
            <dl className="mt-5 grid grid-cols-2 divide-y divide-black/10 rounded-md bg-white shadow-[0_2px_12px_rgba(0,35,75,0.08)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-4 py-3">
                <dt className="text-[11px] font-semibold leading-4 text-[#526477]">
                  Version
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#333333] tabular-nums">
                  {product.version}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="text-[11px] font-semibold leading-4 text-[#526477]">
                  Platform
                </dt>
                <dd className="mt-0.5 truncate text-sm font-semibold text-[#333333]">
                  {product.platform}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="text-[11px] font-semibold leading-4 text-[#526477]">
                  Install method
                </dt>
                <dd className="mt-0.5 truncate text-sm font-semibold text-[#333333]">
                  {isCliInstall ? "CLI Command" : "Direct Download"}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="text-[11px] font-semibold leading-4 text-[#526477]">
                  Downloads
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#333333] tabular-nums">
                  {product.downloadsCount.toLocaleString()}
                </dd>
              </div>
            </dl>
          </header>

          {/* Crisp White 2-Column Body (Editorial Details Left + Action Card Right) */}
          <div className="grid gap-7 bg-white px-5 py-6 sm:px-8 sm:py-7 lg:grid-cols-[1fr_288px] lg:items-start">
            {/* Left Column: Main Software Details */}
            <div className="min-w-0 space-y-6">
              {/* Download Error */}
              {downloadError ? (
                <div
                  role="alert"
                  className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
                >
                  {downloadError}
                </div>
              ) : null}

              {/* Contextual Entitlement / Payment Notices */}
              {activeLicense && isOwnedActive ? (
                <section
                  aria-label="Active software license"
                  className="rounded-md border border-emerald-200 bg-emerald-50/70 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#0d6b4b] text-white">
                        <svg
                          className="size-3"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </span>
                      <p className="text-sm font-semibold text-emerald-950">
                        {buttonState === "update_available"
                          ? `Active License · Update v${product.version} Ready`
                          : "You own an active license"}
                      </p>
                    </div>
                    <Link
                      href="/account?tab=licenses"
                      onClick={onClose}
                      className="text-xs font-semibold text-[#0d6b4b] underline underline-offset-2 hover:text-emerald-950"
                    >
                      Manage in My Account
                    </Link>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-200/70 pt-3 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="font-medium text-emerald-900/75">
                        License key:
                      </span>
                      <code className="truncate font-mono font-semibold text-emerald-950">
                        {activeLicense.licenseKey}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyLicenseKey}
                        className="shrink-0 cursor-pointer rounded border border-emerald-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0d6b4b] transition-colors hover:bg-emerald-100/60"
                      >
                        {copiedKey ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <span className="text-[11px] font-medium text-emerald-900/80">
                      {formatLicenseStatus(activeLicense.status)} &middot;{" "}
                      {activeLicense.activeActivationsCount}/
                      {activeLicense.maxActivations} activations
                      {activeLicense.expiresAt
                        ? ` · Expires ${new Date(
                            activeLicense.expiresAt
                          ).toLocaleDateString()}`
                        : " · Perpetual"}
                    </span>
                  </div>
                </section>
              ) : null}

              {buttonState === "payment_pending" && latestOrder ? (
                <section
                  aria-label="Pending payment status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-amber-950">
                      {formatOrderStatus(latestOrder.status)} (
                      {latestOrder.orderReference})
                    </p>
                    <p className="mt-0.5 text-xs text-amber-900/85">
                      Payment via{" "}
                      {latestOrder.paymentMethod
                        ? formatPaymentMethod(latestOrder.paymentMethod)
                        : "selected method"}{" "}
                      is awaiting verification. Downloads unlock automatically
                      once verified.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAction("view_pending")}
                    className="cursor-pointer rounded border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    Check status
                  </button>
                </section>
              ) : null}

              {buttonState === "payment_failed" && latestOrder ? (
                <section
                  aria-label="Failed payment notice"
                  className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3.5"
                >
                  <p className="text-sm font-semibold text-rose-900">
                    Previous payment did not complete (
                    {latestOrder.orderReference})
                  </p>
                  <p className="mt-0.5 text-xs text-rose-800">
                    {latestOrder.paymentFailureReason ||
                      "Your previous checkout attempt was failed or cancelled. You can retry payment anytime."}
                  </p>
                </section>
              ) : null}

              {buttonState === "license_expired" && activeLicense ? (
                <section
                  aria-label="Expired license notice"
                  className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3.5"
                >
                  <p className="text-sm font-semibold text-amber-950">
                    Your software license has expired
                  </p>
                  <p className="mt-0.5 text-xs text-amber-900/85">
                    License{" "}
                    <span className="font-mono font-semibold">
                      {activeLicense.licenseKey}
                    </span>
                    {activeLicense.expiresAt
                      ? ` expired on ${new Date(
                          activeLicense.expiresAt
                        ).toLocaleDateString()}`
                      : " has expired"}
                    . Renew to restore downloads and updates.
                  </p>
                </section>
              ) : null}

              {(buttonState === "license_restricted" || showLicenseNotice) &&
              activeLicense &&
              (activeLicense.status === "suspended" ||
                activeLicense.status === "revoked") ? (
                <section
                  role="alert"
                  aria-label="Restricted license status"
                  className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-rose-900">
                      License {formatLicenseStatus(activeLicense.status)} (
                      {activeLicense.licenseKey})
                    </p>
                    <Link
                      href="/account?tab=licenses"
                      onClick={onClose}
                      className="text-xs font-semibold text-rose-800 underline underline-offset-2 hover:text-rose-950"
                    >
                      Open My Licenses
                    </Link>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-rose-800">
                    {activeLicense.restrictionReason ||
                      "Downloads for this license are currently restricted. Please contact VisualSec support for assistance."}
                  </p>
                </section>
              ) : null}

              {/* About this software */}
              {descriptionParagraphs.length > 0 ? (
                <section>
                  <h3 className="text-base font-semibold tracking-[-0.015em] text-[#333333]">
                    About {product.name}
                  </h3>
                  <div className="mt-2.5 space-y-3 text-sm leading-6 text-[#526477]">
                    {descriptionParagraphs.map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* Screenshots Gallery (only when screenshots exist) */}
              {screenshots.length > 0 ? (
                <section className="border-t border-black/10 pt-5">
                  <h3 className="text-base font-semibold tracking-[-0.015em] text-[#333333]">
                    Screenshots
                  </h3>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {screenshots.map((shot) => (
                      <div
                        key={shot.id}
                        className="relative aspect-[16/10] overflow-hidden rounded-md border border-black/10 bg-[#EEF4FD]"
                      >
                        <Image
                          src={shot.fileUrl}
                          alt={shot.altText || `${product.name} screenshot`}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* Key Capabilities */}
              {product.features.length > 0 ? (
                <section className="border-t border-black/10 pt-5">
                  <h3 className="text-base font-semibold tracking-[-0.015em] text-[#333333]">
                    Key capabilities
                  </h3>
                  <ul className="mt-3 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                    {product.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-sm leading-6 text-[#333333]"
                      >
                        <svg
                          className="mt-1 size-4 shrink-0 text-[#0064e0]"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {/* Supported Operating Systems */}
              {product.supportedOs.length > 0 ? (
                <section className="border-t border-black/10 pt-5">
                  <h3 className="text-base font-semibold tracking-[-0.015em] text-[#333333]">
                    Supported environments
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {product.supportedOs.map((os) => (
                      <span
                        key={os}
                        className="rounded-full border border-black/10 bg-[#EEF4FD] px-3 py-1 text-xs font-semibold text-[#333333]"
                      >
                        {os}
                      </span>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* System Requirements & Release Notes */}
              {product.systemRequirements || product.releaseNotes ? (
                <div className="grid gap-5 border-t border-black/10 pt-5 sm:grid-cols-2">
                  {product.systemRequirements ? (
                    <section>
                      <h3 className="text-sm font-semibold text-[#333333]">
                        System requirements
                      </h3>
                      <p className="mt-2 whitespace-pre-line text-xs leading-6 text-[#526477]">
                        {product.systemRequirements}
                      </p>
                    </section>
                  ) : null}
                  {product.releaseNotes ? (
                    <section>
                      <h3 className="text-sm font-semibold text-[#333333]">
                        Release notes (v{product.version})
                      </h3>
                      <p className="mt-2 whitespace-pre-line text-xs leading-6 text-[#526477]">
                        {product.releaseNotes}
                      </p>
                    </section>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Right Column: Zocdoc-Style Sticky License & Action Card */}
            <aside
              aria-label="Software license and actions"
              className="rounded-md border border-black/12 bg-white p-5 shadow-[0_2px_12px_rgba(0,35,75,0.06)] lg:sticky lg:top-6"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#526477]">
                  {isFree ? "Community access" : "Software license"}
                </p>
                {isOwnedActive ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0d6b4b]">
                    {buttonState === "update_available"
                      ? "Update ready"
                      : "Licensed"}
                  </span>
                ) : null}
              </div>

              <div className="mt-1.5 flex items-baseline gap-2">
                <p
                  className={`text-2xl font-semibold tracking-[-0.02em] tabular-nums ${
                    isFree || isOwnedActive ? "text-[#0d6b4b]" : "text-[#333333]"
                  }`}
                >
                  {formattedPrice}
                </p>
                <span className="text-xs font-medium text-[#526477]">
                  {billingCaption}
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {renderInstallAction()}
                {renderLicenseAction()}

                {entitlement?.canPurchaseAdditional ? (
                  <button
                    type="button"
                    onClick={() => onAction("additional_license")}
                    className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded border border-[#333333]/25 bg-white px-4 text-xs font-semibold text-[#333333] transition-colors hover:border-[#333333] hover:bg-black/[0.02]"
                  >
                    Buy Additional License
                  </button>
                ) : null}
              </div>

              {!isFree &&
              (buttonState === "unauthenticated" ||
                buttonState === "eligible") ? (
                <p className="mt-2.5 text-[11.5px] leading-5 text-[#526477]">
                  Includes a 7-day free trial. Purchase a license key to
                  activate full access.
                </p>
              ) : null}

              {/* Trust & Licensing Highlights */}
              <ul className="mt-5 space-y-2.5 border-t border-black/10 pt-4 text-xs text-[#333333]">
                <li className="flex items-start gap-2">
                  <svg
                    className="mt-0.5 size-4 shrink-0 text-[#0064e0]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  <span>
                    {product.isOfficial
                      ? "Built & security-reviewed by VisualSec"
                      : "Reviewed for VisualSec Store compliance"}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <svg
                    className="mt-0.5 size-4 shrink-0 text-[#0064e0]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <span>{product.licenseType}</span>
                </li>
              </ul>

              {/* Licensing Summary & Helpful Links */}
              <div className="mt-5 border-t border-black/10 pt-4">
                <p className="text-xs font-semibold text-[#333333]">
                  {product.licensingHeading || "Licensing & support"}
                </p>
                <p className="mt-1 text-xs leading-5 text-[#526477]">
                  {product.licensingDescription ||
                    `Distributed by ${publisherName} under ${product.licenseType}.`}
                </p>

                {hasResourceLinks ? (
                  <div className="mt-3 flex flex-col gap-1.5 text-xs font-semibold">
                    {product.isOfficial ? (
                      <Link
                        href="/contact-us"
                        onClick={onClose}
                        className="inline-flex items-center justify-between rounded px-2 py-1.5 text-[#0064e0] transition-colors hover:bg-[#EEF4FD]"
                      >
                        <span>Request custom quote</span>
                        <span aria-hidden="true">&rarr;</span>
                      </Link>
                    ) : null}
                    {product.documentationUrl ? (
                      <a
                        href={product.documentationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-between rounded px-2 py-1.5 text-[#0064e0] transition-colors hover:bg-[#EEF4FD]"
                      >
                        <span>Documentation</span>
                        <span aria-hidden="true">&rarr;</span>
                      </a>
                    ) : null}
                    {product.websiteUrl ? (
                      <a
                        href={product.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-between rounded px-2 py-1.5 text-[#0064e0] transition-colors hover:bg-[#EEF4FD]"
                      >
                        <span>Publisher website</span>
                        <span aria-hidden="true">&rarr;</span>
                      </a>
                    ) : null}
                    {supportEmail ? (
                      <a
                        href={`mailto:${supportEmail}?subject=${encodeURIComponent(
                          `Support inquiry for ${product.name}`
                        )}`}
                        className="inline-flex items-center justify-between rounded px-2 py-1.5 text-[#0064e0] transition-colors hover:bg-[#EEF4FD]"
                      >
                        <span>Email support</span>
                        <span aria-hidden="true">&rarr;</span>
                      </a>
                    ) : null}
                    {product.supportWebsiteUrl ? (
                      <a
                        href={product.supportWebsiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-between rounded px-2 py-1.5 text-[#0064e0] transition-colors hover:bg-[#EEF4FD]"
                      >
                        <span>Support portal</span>
                        <span aria-hidden="true">&rarr;</span>
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
