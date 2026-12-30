"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "../top-navigation-link";
import type { ClientAuthContext } from "@/lib/auth-client";
import {
  formatBillingInterval,
  formatPrice,
  getProductInstallMethod,
  type CustomerOrderSummary,
  type PaymentMethod,
  type StoreProduct,
} from "@/lib/store-types";
import { ProductIcon } from "../products/_components/product-icon";

interface CheckoutClientProps {
  product: StoreProduct;
  initialAuthContext: ClientAuthContext;
  existingPendingOrder?: CustomerOrderSummary | null;
  paymongoEnabled?: boolean;
  isRenewal?: boolean;
  additionalLicense?: boolean;
}

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  label: string;
  description: string;
  badge?: string;
}[] = [
  {
    id: "gcash",
    label: "GCash",
    description: "Fast authorization with your Philippine GCash e-wallet",
    badge: "Popular",
  },
  {
    id: "card",
    label: "Credit / Debit Card",
    description: "Visa, Mastercard, and local debit cards via 3D Secure",
  },
  {
    id: "bank_transfer",
    label: "Online Banking / QR Ph",
    description: "Direct online banking (BPI, UnionBank) or QR Ph transfer",
  },
];

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `visualsec-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function PaymentMethodLogo({ method }: { method: PaymentMethod }) {
  if (method === "gcash") {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-[#007DFE] text-white"
      >
        <svg className="size-7" viewBox="0 0 36 36" fill="none">
          <path
            d="M14.8 16.9h7.1v2.3a7.2 7.2 0 1 1-2.0-6.3l-2.1 2.1a4.2 4.2 0 1 0 .9 4.5h-3.9v-2.6Z"
            fill="currentColor"
          />
          <path
            d="M23.6 13.8a6.2 6.2 0 0 1 0 8.4"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M26.8 11.1a9.8 9.8 0 0 1 0 13.8"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }

  if (method === "card") {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-black/10 bg-white"
      >
        <svg className="size-6" viewBox="0 0 32 20" fill="none">
          <circle cx="12" cy="10" r="7" fill="#EB001B" />
          <circle cx="20" cy="10" r="7" fill="#F79E1B" fillOpacity="0.92" />
          <path
            d="M16 4.7a6.98 6.98 0 0 0 0 10.6 6.98 6.98 0 0 0 0-10.6Z"
            fill="#FF5F00"
          />
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-[#EEF4FD] text-[#0064e0]"
    >
      <svg
        className="size-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 10h18" />
        <path d="M5 10v8" />
        <path d="M10 10v8" />
        <path d="M14 10v8" />
        <path d="M19 10v8" />
        <path d="M2 20h20" />
        <path d="M12 3 2 8v2h20V8L12 3Z" />
      </svg>
    </span>
  );
}

export function CheckoutClient({
  product,
  initialAuthContext,
  existingPendingOrder = null,
  paymongoEnabled = false,
  isRenewal = false,
  additionalLicense = false,
}: CheckoutClientProps) {
  const router = useRouter();
  const user = initialAuthContext.user!;
  const accountFullName =
    `${user.firstName} ${user.lastName}`.trim() || user.email;

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    existingPendingOrder?.paymentMethod ?? "gcash"
  );
  const [idempotencyKey] = useState<string>(createIdempotencyKey);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCliInstall = getProductInstallMethod(product) === "cli";
  const publisherName = product.isOfficial ? "VisualSec" : product.publisher;
  const formattedPrice = formatPrice(
    product.priceCentavos,
    product.currency,
    product.pricingModel
  );
  const billingCaption = formatBillingInterval(
    product.billingInterval,
    product.pricingModel
  );

  async function handleCheckoutSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch(`/api/products/${product.id}/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          paymentMethod,
          billingName: accountFullName,
          billingCompany: user.companyOrganization || "",
          billingPhone: user.contactNo || "",
          isRenewal,
          additionalLicense,
          idempotencyKey,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        order?: CustomerOrderSummary;
        checkoutUrl?: string | null;
        error?: string;
      };

      if (!response.ok || !data.order) {
        setError(data.error || "Unable to initiate checkout. Please try again.");
        setSubmitting(false);
        return;
      }

      if (data.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
        return;
      }

      router.push(
        `/checkout/processing?order=${encodeURIComponent(data.order.orderReference)}`
      );
    } catch {
      setError("Network error while initiating checkout. Please try again.");
      setSubmitting(false);
    }
  }

  const pageHeading = isRenewal
    ? "Renew software license"
    : additionalLicense
      ? "Purchase additional license"
      : "Checkout";

  const pageSubheading = paymongoEnabled
    ? "Choose your preferred payment method. You will complete payment securely on PayMongo."
    : "Choose your preferred payment method to proceed to payment processing.";

  return (
    <section
      aria-labelledby="checkout-heading"
      className="mx-auto w-full max-w-[960px]"
    >
      {/* 3-Step Flow Indicator */}
      <nav aria-label="Checkout progress" className="mb-6">
        <ol className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#526477]">
          <li className="inline-flex items-center gap-1.5 text-[#0064e0]">
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#0064e0] text-[11px] text-white">
              1
            </span>
            <span>Checkout</span>
          </li>
          <li aria-hidden="true" className="text-black/25">
            /
          </li>
          <li className="inline-flex items-center gap-1.5 text-[#64748b]">
            <span className="inline-flex size-5 items-center justify-center rounded-full border border-black/15 bg-white text-[11px] text-[#64748b]">
              2
            </span>
            <span>Payment Processing</span>
          </li>
          <li aria-hidden="true" className="text-black/25">
            /
          </li>
          <li className="inline-flex items-center gap-1.5 text-[#64748b]">
            <span className="inline-flex size-5 items-center justify-center rounded-full border border-black/15 bg-white text-[11px] text-[#64748b]">
              3
            </span>
            <span>Receipt &amp; License</span>
          </li>
        </ol>
      </nav>

      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            id="checkout-heading"
            className="text-[26px] font-semibold leading-8 tracking-[-0.02em] text-[#333333] sm:text-[30px] sm:leading-[38px]"
          >
            {pageHeading}
          </h1>
          <p className="mt-1 text-sm leading-6 text-[#526477]">
            {pageSubheading}
          </p>
        </div>

        <Link
          href={`/products?app=${encodeURIComponent(product.slug)}`}
          className="text-xs font-semibold text-[#526477] underline underline-offset-4 transition-colors hover:text-[#333333]"
        >
          Back to product
        </Link>
      </div>

      {/* Existing Pending Order Notice */}
      {existingPendingOrder ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <p>
            You have an open pending order{" "}
            <span className="font-mono font-semibold">
              {existingPendingOrder.orderReference}
            </span>{" "}
            for this product. Submitting below updates it, or you can resume
            directly.
          </p>
          <Link
            href={`/checkout/processing?order=${encodeURIComponent(existingPendingOrder.orderReference)}`}
            className="shrink-0 font-semibold text-amber-950 underline underline-offset-4 hover:text-[#0064e0]"
          >
            Resume pending order →
          </Link>
        </div>
      ) : null}

      {/* Inline Error Alert */}
      {error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <svg
            className="mt-0.5 size-4 shrink-0 text-rose-600"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
              clipRule="evenodd"
            />
          </svg>
          <span>{error}</span>
        </div>
      ) : null}

      {/* 2-Column Layout: Payment Left, Order Summary Right */}
      <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
        {/* Left Column: Streamlined Payment Method Card */}
        <form
          onSubmit={handleCheckoutSubmit}
          className="min-w-0 space-y-6 rounded-md border border-black/10 bg-white p-6"
        >
          {/* Payment Method Selection */}
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#526477]">
                Select payment method
              </p>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#526477]">
                <svg
                  className="size-3.5 text-[#0d6b4b]"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z"
                    clipRule="evenodd"
                  />
                </svg>
                {paymongoEnabled ? "Secured by PayMongo" : "Encrypted checkout"}
              </span>
            </div>

            <div className="mt-3.5 space-y-2.5" role="radiogroup" aria-label="Payment method">
              {PAYMENT_OPTIONS.map((option) => {
                const active = paymentMethod === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPaymentMethod(option.id)}
                    className={`flex w-full cursor-pointer items-center gap-3.5 rounded-md border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] ${
                      active
                        ? "border-[#0064e0] bg-[#EEF4FD]/60"
                        : "border-black/12 bg-white hover:border-[#333333]/40"
                    }`}
                  >
                    <PaymentMethodLogo method={option.id} />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#333333]">
                          {option.label}
                        </p>
                        {option.badge ? (
                          <span className="rounded-full bg-[#0064e0]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0064e0]">
                            {option.badge}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-[#526477]">
                        {option.description}
                      </p>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full border ${
                        active
                          ? "border-[#0064e0] bg-[#0064e0]"
                          : "border-[#333333]/30 bg-white"
                      }`}
                    >
                      {active ? (
                        <span className="size-1.5 rounded-full bg-white" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PayMongo Handoff Info */}
          <div className="rounded-md border border-black/[0.08] bg-[#f8fafc] px-4 py-3.5 text-xs leading-5 text-[#526477]">
            <p className="font-semibold text-[#333333]">
              {paymongoEnabled
                ? "Hosted PayMongo Checkout"
                : "Next step: Payment Processing"}
            </p>
            <p className="mt-1">
              {paymongoEnabled
                ? "Clicking continue opens PayMongo's encrypted payment page so you can authorize your GCash, card, or bank transfer without entering sensitive details on this site."
                : "You will be taken to the payment processing page to authorize and confirm your order. Your license key and receipt are issued immediately once payment succeeds."}
            </p>
          </div>

          {/* Account / Billing Info Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.08] pt-5 text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-[#333333]">
                License holder: {accountFullName}
              </p>
              <p className="mt-0.5 truncate text-[#526477]">
                {user.email}
                {user.companyOrganization
                  ? ` · ${user.companyOrganization}`
                  : ""}
              </p>
            </div>
            <Link
              href="/account?tab=profile"
              className="shrink-0 font-semibold text-[#0064e0] underline underline-offset-4 hover:text-[#0052b8]"
            >
              Edit billing info
            </Link>
          </div>

          {/* Primary Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold text-white transition-colors hover:bg-[#0052b8] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
          >
            {submitting ? (
              <>
                <span
                  aria-hidden="true"
                  className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                />
                {paymongoEnabled
                  ? "Redirecting to PayMongo..."
                  : "Creating order..."}
              </>
            ) : paymongoEnabled ? (
              `Continue to PayMongo · ${formattedPrice}`
            ) : (
              `Proceed to Payment · ${formattedPrice}`
            )}
          </button>
        </form>

        {/* Right Column: Sticky Order Summary */}
        <aside
          aria-label="Order summary"
          className="rounded-md border border-black/10 bg-[#f8fafc] p-6 lg:sticky lg:top-24"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#526477]">
            Order summary
          </p>

          {/* Product Item */}
          <div className="mt-3.5 flex items-start gap-3.5">
            <div className="relative size-14 shrink-0 overflow-hidden rounded border border-black/[0.08] bg-[#EEF4FD]">
              <ProductIcon
                name={product.name}
                category={product.category}
                iconUrl={product.iconUrl || product.coverImageUrl}
                variant="tile"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#333333]">
                {product.name}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#526477]">
                {publisherName} &middot; {product.licenseType}
              </p>
              <p className="mt-1 text-xs text-[#64748b]">
                {product.category} &middot; {product.version}
              </p>
            </div>
          </div>

          {/* License & Delivery Details */}
          <dl className="mt-5 space-y-2.5 border-t border-black/10 pt-4 text-xs">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#526477]">Billing</dt>
              <dd className="font-semibold text-[#333333]">{billingCaption}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#526477]">Delivery</dt>
              <dd className="font-semibold text-[#333333]">
                {isCliInstall ? "CLI Command + Key" : "Direct Download + Key"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#526477]">Activations</dt>
              <dd className="font-semibold text-[#333333]">
                Up to {Math.max(1, product.maxActivations)} device
                {product.maxActivations === 1 ? "" : "s"}
              </dd>
            </div>
          </dl>

          {/* Total */}
          <div className="mt-5 flex items-baseline justify-between border-t border-black/10 pt-4">
            <span className="text-sm font-semibold text-[#333333]">
              Total due
            </span>
            <div className="text-right">
              <p className="text-xl font-bold tracking-[-0.02em] text-[#333333] tabular-nums">
                {formattedPrice}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#64748b]">
                {billingCaption}
              </p>
            </div>
          </div>

          {/* Included Highlights */}
          <ul className="mt-5 space-y-2 border-t border-black/10 pt-4 text-xs text-[#526477]">
            <li className="flex items-center gap-2">
              <svg
                className="size-3.5 shrink-0 text-[#0d6b4b]"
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
              <span>Instant license key issued upon payment</span>
            </li>
            <li className="flex items-center gap-2">
              <svg
                className="size-3.5 shrink-0 text-[#0d6b4b]"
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
              <span>Official receipt &amp; license saved in My Account</span>
            </li>
            <li className="flex items-center gap-2">
              <svg
                className="size-3.5 shrink-0 text-[#0d6b4b]"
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
              <span>No raw card or banking details stored by VisualSec</span>
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
}
