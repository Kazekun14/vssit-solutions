"use client";

import { useState } from "react";
import Link from "../../top-navigation-link";
import {
  buildCliInstallCommand,
  formatBillingInterval,
  formatLicenseStatus,
  formatPaymentMethod,
  formatPrice,
  getProductInstallMethod,
  type CustomerLicenseSummary,
  type CustomerOrderSummary,
  type StoreProduct,
} from "@/lib/store-types";
import { ProductIcon } from "../../products/_components/product-icon";

interface ReceiptClientProps {
  order: CustomerOrderSummary;
  license: CustomerLicenseSummary | null;
  product: StoreProduct | null;
  accountEmail: string;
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
      // Fallback below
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

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-PH", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ReceiptClient({
  order,
  license,
  product,
  accountEmail,
}: ReceiptClientProps) {
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const isCliInstall = product
    ? getProductInstallMethod(product) === "cli"
    : getProductInstallMethod({
        slug: order.productSlug,
        platform: "",
      }) === "cli";

  const cliCommand = buildCliInstallCommand(order.productSlug, {
    origin:
      typeof window !== "undefined"
        ? window.location.origin
        : "https://visualsec.solutions",
    licenseKey: license?.licenseKey ?? null,
  });

  const formattedSubtotal = formatPrice(
    order.subtotalCentavos,
    order.currency,
    "paid"
  );
  const formattedTotal = formatPrice(order.totalCentavos, order.currency, "paid");
  const billingCaption = product
    ? formatBillingInterval(product.billingInterval, product.pricingModel)
    : "Software license";
  const gatewayLabel =
    order.paymentProvider === "paymongo"
      ? "PayMongo"
      : order.paymentProvider === "local_sandbox"
        ? "VisualSec Sandbox"
        : order.paymentProvider;

  async function handleCopyLicenseKey() {
    if (!license) return;
    if (await copyTextToClipboard(license.licenseKey)) {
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

  async function handleAuthorizedDownload() {
    setDownloadError(null);
    setDownloading(true);
    try {
      const checkRes = await fetch(`/api/products/${order.productId}/download`, {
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
            "Your download could not be started right now. Please try again."
        );
        return;
      }

      if (product?.deliveryType === "external") {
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
      setDownloadError("Network error while starting your download.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section
      aria-labelledby="receipt-heading"
      className="mx-auto w-full max-w-[960px]"
    >
      {/* 3-Step Flow Indicator (Hidden on Print) */}
      <nav aria-label="Checkout progress" className="mb-6 print:hidden">
        <ol className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0d6b4b]">
          <li className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#0d6b4b] text-[11px] text-white">
              ✓
            </span>
            <span>Checkout</span>
          </li>
          <li aria-hidden="true" className="text-black/25">
            /
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#0d6b4b] text-[11px] text-white">
              ✓
            </span>
            <span>Payment Processing</span>
          </li>
          <li aria-hidden="true" className="text-black/25">
            /
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#0d6b4b] text-[11px] text-white">
              ✓
            </span>
            <span>Receipt &amp; License</span>
          </li>
        </ol>
      </nav>

      {/* Success Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-emerald-200 bg-emerald-50/75 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#0d6b4b] text-white">
            <svg
              className="size-4"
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
          <div>
            <h1
              id="receipt-heading"
              className="text-[24px] font-semibold leading-8 tracking-[-0.02em] text-emerald-950 sm:text-[28px]"
            >
              Payment successful
            </h1>
            <p className="mt-1 text-sm leading-6 text-emerald-900/90">
              Thank you for your purchase. Your order{" "}
              <span className="font-mono font-semibold text-emerald-950">
                {order.orderReference}
              </span>{" "}
              is paid and your software license is active.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded border border-emerald-300 bg-white px-4 text-xs font-semibold text-emerald-950 transition-colors hover:bg-emerald-100/60 print:hidden"
        >
          Print / Save Receipt
        </button>
      </div>

      {downloadError ? (
        <div
          role="alert"
          className="mt-5 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 print:hidden"
        >
          {downloadError}
        </div>
      ) : null}

      {/* Main 2-Column Layout */}
      <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
        {/* Left Column: License & Delivery */}
        <div className="min-w-0 space-y-6">
          {/* License Key Card */}
          <div className="rounded-md border border-black/10 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#526477]">
                Software license
              </p>
              {license ? (
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0d6b4b] ring-1 ring-inset ring-emerald-200">
                  {formatLicenseStatus(license.status)}
                </span>
              ) : null}
            </div>

            {license ? (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#526477]">
                    License key
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                    <code className="break-all rounded border border-emerald-200 bg-emerald-50/50 px-3.5 py-2 font-mono text-sm font-bold text-emerald-950">
                      {license.licenseKey}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyLicenseKey()}
                      className="cursor-pointer rounded border border-[#333333]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#333333] transition-colors hover:border-[#0064e0] hover:text-[#0064e0] print:hidden"
                    >
                      {copiedKey ? "Copied!" : "Copy key"}
                    </button>
                  </div>
                </div>

                <dl className="grid gap-3 border-t border-black/[0.08] pt-4 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-[#526477]">License type</dt>
                    <dd className="mt-0.5 font-semibold text-[#333333]">
                      {license.licenseType}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#526477]">Activations</dt>
                    <dd className="mt-0.5 font-semibold text-[#333333]">
                      {license.activeActivationsCount} / {license.maxActivations}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#526477]">Validity</dt>
                    <dd className="mt-0.5 font-semibold text-[#333333]">
                      {license.expiresAt
                        ? `Renews ${formatDateTime(license.expiresAt)}`
                        : "Perpetual / One-time"}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#526477]">
                Your license record is available anytime under{" "}
                <Link
                  href="/account?tab=licenses"
                  className="font-semibold text-[#0064e0] underline underline-offset-4"
                >
                  My Licenses
                </Link>
                .
              </p>
            )}
          </div>

          {/* Software Delivery / Installation Card */}
          <div className="rounded-md border border-black/10 bg-white p-6 print:hidden">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#526477]">
              Get started
            </p>
            <h2 className="mt-2 text-base font-semibold text-[#333333]">
              {isCliInstall
                ? `Install ${order.productName} via CLI`
                : `Download ${order.productName}`}
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#526477]">
              {isCliInstall
                ? "Run the command below on your target Linux server. Your active license key is embedded automatically."
                : "Download the verified software package directly. Keep your license key handy during activation."}
            </p>

            {isCliInstall ? (
              <div className="mt-4 space-y-3">
                <div className="rounded border border-black/15 bg-[#1e293b] p-3.5">
                  <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs leading-5 text-slate-100">
                    <code>{cliCommand}</code>
                  </pre>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyCliCommand()}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded bg-[#0d6b4b] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#09553b]"
                >
                  {copiedCli
                    ? "Copied CLI Command!"
                    : "Copy CLI Install Command"}
                </button>
              </div>
            ) : (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => void handleAuthorizedDownload()}
                  disabled={downloading}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded bg-[#0d6b4b] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#09553b] disabled:opacity-60"
                >
                  {downloading ? "Preparing download..." : "Download Software"}
                </button>
              </div>
            )}
          </div>

          {/* Navigation Actions */}
          <div className="flex flex-wrap gap-3 print:hidden">
            <Link
              href="/account?tab=licenses"
              className="inline-flex h-11 items-center justify-center rounded bg-[#0064e0] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8]"
            >
              Manage in My Account
            </Link>
            <Link
              href="/account?tab=orders"
              className="inline-flex h-11 items-center justify-center rounded border border-[#333333]/25 bg-white px-5 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333]"
            >
              Order History
            </Link>
            <Link
              href="/products"
              className="inline-flex h-11 items-center justify-center rounded border border-transparent px-4 text-sm font-semibold text-[#526477] transition-colors hover:text-[#333333]"
            >
              Browse Products
            </Link>
          </div>
        </div>

        {/* Right Column: Official Receipt Card */}
        <aside
          aria-label="Official payment receipt"
          className="rounded-md border border-black/10 bg-[#f8fafc] p-6"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#526477]">
            Official receipt
          </p>

          <div className="mt-3.5 flex items-start gap-3.5">
            {product ? (
              <div className="relative size-14 shrink-0 overflow-hidden rounded border border-black/[0.08] bg-[#EEF4FD]">
                <ProductIcon
                  name={product.name}
                  category={product.category}
                  iconUrl={product.iconUrl || product.coverImageUrl}
                  variant="tile"
                />
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#333333]">
                {order.productName}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#526477]">
                {order.publisherName} &middot; {order.licenseType}
              </p>
              <p className="mt-1 text-xs text-[#64748b]">
                Qty {order.quantity} &middot; {billingCaption}
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-black/10 pt-4 text-xs">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#526477]">Order reference</dt>
              <dd className="font-mono font-semibold text-[#333333]">
                {order.orderReference}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#526477]">Paid on</dt>
              <dd className="font-semibold text-[#333333]">
                {formatDateTime(order.paidAt || order.createdAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#526477]">Payment method</dt>
              <dd className="font-semibold text-[#333333]">
                {order.paymentMethod
                  ? formatPaymentMethod(order.paymentMethod)
                  : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#526477]">Gateway</dt>
              <dd className="font-semibold text-[#333333]">{gatewayLabel}</dd>
            </div>
            {order.paymentAccountHint ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#526477]">Account / Ref</dt>
                <dd className="truncate font-mono text-[11px] font-medium text-[#333333]">
                  {order.paymentAccountHint}
                </dd>
              </div>
            ) : null}
          </dl>

          <dl className="mt-4 space-y-2 border-t border-black/10 pt-4 text-xs">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#526477]">Billed to</dt>
              <dd className="min-w-0 text-right">
                <p className="truncate font-semibold text-[#333333]">
                  {order.billingName}
                </p>
                <p className="truncate text-[11px] text-[#64748b]">
                  {accountEmail}
                </p>
                {order.billingCompany ? (
                  <p className="truncate text-[11px] text-[#64748b]">
                    {order.billingCompany}
                  </p>
                ) : null}
              </dd>
            </div>
          </dl>

          <dl className="mt-4 space-y-2 border-t border-black/10 pt-4 text-xs">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#526477]">Subtotal</dt>
              <dd className="font-medium text-[#333333] tabular-nums">
                {formattedSubtotal}
              </dd>
            </div>
            {order.discountCentavos > 0 ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#526477]">Discount</dt>
                <dd className="font-medium text-[#0d6b4b] tabular-nums">
                  -{formatPrice(order.discountCentavos, order.currency, "paid")}
                </dd>
              </div>
            ) : null}
            {order.taxCentavos > 0 ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#526477]">Tax</dt>
                <dd className="font-medium text-[#333333] tabular-nums">
                  {formatPrice(order.taxCentavos, order.currency, "paid")}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-4 flex items-baseline justify-between border-t border-black/10 pt-4">
            <span className="text-sm font-semibold text-[#333333]">
              Amount paid
            </span>
            <p className="text-xl font-bold tracking-[-0.02em] text-[#0d6b4b] tabular-nums">
              {formattedTotal}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
