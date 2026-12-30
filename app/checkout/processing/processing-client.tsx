"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "../../top-navigation-link";
import {
  formatBillingInterval,
  formatOrderStatus,
  formatPaymentMethod,
  formatPrice,
  type CustomerOrderSummary,
  type StoreProduct,
} from "@/lib/store-types";
import { ProductIcon } from "../../products/_components/product-icon";

interface ProcessingClientProps {
  initialOrder: CustomerOrderSummary;
  product: StoreProduct | null;
  checkoutUrl: string | null;
  gatewayResult: "success" | "cancelled" | null;
  sandboxMode: boolean;
  accountEmail: string;
}

export function ProcessingClient({
  initialOrder,
  product,
  checkoutUrl: initialCheckoutUrl,
  gatewayResult,
  sandboxMode,
  accountEmail,
}: ProcessingClientProps) {
  const router = useRouter();
  const [order, setOrder] = useState<CustomerOrderSummary>(initialOrder);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(
    initialCheckoutUrl
  );
  const [checking, setChecking] = useState(false);
  const [actionBusy, setActionBusy] = useState<
    "confirm" | "fail" | "cancel" | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [pollAttempts, setPollAttempts] = useState(0);

  const isPayMongo = order.paymentProvider === "paymongo";
  const isSandbox =
    sandboxMode || order.paymentProvider === "local_sandbox";
  const isFailedOrCancelled =
    order.status === "failed" ||
    order.status === "cancelled" ||
    order.status === "expired";

  const formattedTotal = formatPrice(order.totalCentavos, order.currency, "paid");
  const billingCaption = product
    ? formatBillingInterval(product.billingInterval, product.pricingModel)
    : "Software license";
  const retryHref = order.productSlug
    ? `/checkout?product=${encodeURIComponent(order.productSlug)}`
    : "/products";

  const syncOrderStatus = useCallback(async () => {
    setChecking(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/orders/${encodeURIComponent(order.orderReference)}?sync=1`,
        { cache: "no-store" }
      );
      const data = (await response.json().catch(() => ({}))) as {
        order?: CustomerOrderSummary;
        checkoutUrl?: string | null;
        error?: string;
      };
      if (!response.ok || !data.order) {
        setError(data.error || "Unable to refresh payment status right now.");
        return;
      }

      setOrder(data.order);
      if (data.checkoutUrl) {
        setCheckoutUrl(data.checkoutUrl);
      }

      if (data.order.status === "paid") {
        router.replace(
          `/checkout/success?order=${encodeURIComponent(data.order.orderReference)}`
        );
      }
    } catch {
      setError("Network error while checking payment status.");
    } finally {
      setChecking(false);
    }
  }, [order.orderReference, router]);

  // Automatically poll PayMongo when returning from PayMongo's success_url while still pending
  useEffect(() => {
    if (
      !isPayMongo ||
      order.status !== "pending" ||
      gatewayResult !== "success" ||
      pollAttempts >= 12
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setPollAttempts((prev) => prev + 1);
      void syncOrderStatus();
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [isPayMongo, order.status, gatewayResult, pollAttempts, syncOrderStatus]);

  async function handleSandboxAction(action: "confirm" | "fail" | "cancel") {
    if (!order.paymentId) return;
    setError(null);
    setActionBusy(action);

    try {
      const response = await fetch(`/api/payments/${order.paymentId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          failureReason:
            action === "fail"
              ? "Payment authorization was declined by the sandbox gateway."
              : action === "cancel"
                ? "Payment was cancelled before completion."
                : undefined,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        order?: CustomerOrderSummary;
        error?: string;
      };

      if (!response.ok || !data.order) {
        setError(
          data.error || "Unable to update payment status. Please try again."
        );
        return;
      }

      setOrder(data.order);
      if (data.order.status === "paid") {
        router.replace(
          `/checkout/success?order=${encodeURIComponent(data.order.orderReference)}`
        );
      }
    } catch {
      setError("Network error while verifying payment.");
    } finally {
      setActionBusy(null);
    }
  }

  const pageHeading = isFailedOrCancelled
    ? "Payment incomplete"
    : gatewayResult === "cancelled" && order.status === "pending"
      ? "Payment cancelled at PayMongo"
      : isPayMongo && gatewayResult === "success"
        ? "Verifying your payment"
        : isPayMongo
          ? "Complete payment via PayMongo"
          : "Payment processing";

  const pageSubheading = isFailedOrCancelled
    ? "No license was issued for this attempt. You can retry checkout anytime."
    : gatewayResult === "cancelled" && order.status === "pending"
      ? "You returned from PayMongo before completing payment. You can resume payment or return to checkout."
      : isPayMongo && gatewayResult === "success"
        ? "We are confirming your transaction with PayMongo and preparing your license key."
        : isPayMongo
          ? "Proceed to the secure PayMongo payment gateway to authorize your purchase."
          : "Confirm or simulate the payment gateway outcome below to complete your order.";

  return (
    <section
      aria-labelledby="processing-heading"
      className="mx-auto w-full max-w-[960px]"
    >
      {/* 3-Step Flow Indicator */}
      <nav aria-label="Checkout progress" className="mb-6">
        <ol className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#526477]">
          <li className="inline-flex items-center gap-1.5 text-[#0d6b4b]">
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#0d6b4b] text-[11px] text-white">
              ✓
            </span>
            <span>Checkout</span>
          </li>
          <li aria-hidden="true" className="text-black/25">
            /
          </li>
          <li className="inline-flex items-center gap-1.5 text-[#0064e0]">
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#0064e0] text-[11px] text-white">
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

      {/* Header */}
      <div>
        <h1
          id="processing-heading"
          className="text-[26px] font-semibold leading-8 tracking-[-0.02em] text-[#333333] sm:text-[30px] sm:leading-[38px]"
        >
          {pageHeading}
        </h1>
        <p className="mt-1 text-sm leading-6 text-[#526477]">
          {pageSubheading}
        </p>
      </div>

      {/* Error Alert */}
      {error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>{error}</span>
        </div>
      ) : null}

      {/* Main 2-Column Layout */}
      <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
        {/* Left Column: Gateway / Processing Panel */}
        <div className="min-w-0 rounded-md border border-black/10 bg-white p-6">
          {isFailedOrCancelled ? (
            <div className="space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#526477]">
                Payment status
              </p>
              <div className="rounded-md border border-rose-200 bg-rose-50 p-4">
                <p className="text-sm font-semibold text-rose-900">
                  {formatOrderStatus(order.status)} &middot;{" "}
                  <span className="font-mono">{order.orderReference}</span>
                </p>
                <p className="mt-1 text-xs leading-5 text-rose-800">
                  {order.paymentFailureReason ||
                    "Your payment did not complete. No charge was finalized and no license was issued."}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={retryHref}
                  className="inline-flex h-12 flex-1 items-center justify-center rounded bg-[#0064e0] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8]"
                >
                  Retry Payment
                </Link>
                <Link
                  href="/products"
                  className="inline-flex h-12 items-center justify-center rounded border border-[#333333]/25 bg-white px-5 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333]"
                >
                  Back to Products
                </Link>
              </div>
            </div>
          ) : isPayMongo ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#526477]">
                  PayMongo Payment Gateway
                </p>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                  {formatOrderStatus(order.status)}
                </span>
              </div>

              {gatewayResult === "success" ? (
                <div className="flex items-start gap-3.5 rounded-md border border-[#0064e0]/20 bg-[#EEF4FD]/60 p-4">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 animate-spin rounded-full border-2 border-[#0064e0]/25 border-t-[#0064e0]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#333333]">
                      Confirming transaction with PayMongo...
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#526477]">
                      Order{" "}
                      <span className="font-mono font-semibold text-[#333333]">
                        {order.orderReference}
                      </span>{" "}
                      is being verified. You will be redirected automatically to
                      your receipt and license key as soon as PayMongo confirms
                      payment.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-semibold text-amber-950">
                    Awaiting PayMongo authorization &middot;{" "}
                    <span className="font-mono">{order.orderReference}</span>
                  </p>
                  <p className="mt-1 text-xs leading-5 text-amber-900/90">
                    {gatewayResult === "cancelled"
                      ? "Your PayMongo checkout window was closed before completing payment. Resume payment below or return to checkout to pick another method."
                      : `Your order for ${formattedTotal} via ${
                          order.paymentMethod
                            ? formatPaymentMethod(order.paymentMethod)
                            : "PayMongo"
                        } is ready. Continue to PayMongo to finish paying.`}
                  </p>
                </div>
              )}

              <div className="space-y-3">
                {checkoutUrl ? (
                  <a
                    href={checkoutUrl}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold text-white transition-colors hover:bg-[#0052b8]"
                  >
                    Continue to PayMongo Checkout
                  </a>
                ) : null}

                <button
                  type="button"
                  disabled={checking}
                  onClick={() => void syncOrderStatus()}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded border border-[#0064e0]/30 bg-white px-5 text-sm font-semibold text-[#0064e0] transition-colors hover:bg-[#EEF4FD]/60 disabled:opacity-60"
                >
                  {checking ? "Checking PayMongo status..." : "Refresh Payment Status"}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#526477]">
                  <Link
                    href={retryHref}
                    className="font-semibold text-[#333333] underline underline-offset-4 hover:text-[#0064e0]"
                  >
                    Change payment method
                  </Link>
                  <Link
                    href="/account?tab=orders"
                    className="font-semibold text-[#526477] underline underline-offset-4 hover:text-[#333333]"
                  >
                    View in Order History
                  </Link>
                </div>
              </div>
            </div>
          ) : isSandbox ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#526477]">
                  Payment Gateway (Local Sandbox)
                </p>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                  {formatOrderStatus(order.status)}
                </span>
              </div>

              <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-950">
                  Order{" "}
                  <span className="font-mono">{order.orderReference}</span> is
                  awaiting confirmation
                </p>
                <p className="mt-1 text-xs leading-5 text-amber-900/90">
                  PayMongo secret key is not set in this environment, so sandbox
                  mode is active. Confirm payment below to issue the license and
                  proceed to the receipt page, or set{" "}
                  <code className="font-mono font-semibold">
                    PAYMONGO_SECRET_KEY
                  </code>{" "}
                  to use live/test PayMongo Checkout.
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  disabled={Boolean(actionBusy)}
                  onClick={() => void handleSandboxAction("confirm")}
                  className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded bg-[#0d6b4b] px-6 text-base font-semibold text-white transition-colors hover:bg-[#09553b] disabled:opacity-60"
                >
                  {actionBusy === "confirm"
                    ? "Confirming payment..."
                    : "Confirm Payment & Issue License"}
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={Boolean(actionBusy)}
                    onClick={() => void handleSandboxAction("fail")}
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded border border-rose-300 bg-white px-4 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-60"
                  >
                    {actionBusy === "fail" ? "Updating..." : "Simulate Failed"}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(actionBusy)}
                    onClick={() => void handleSandboxAction("cancel")}
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded border border-[#333333]/25 bg-white px-4 text-xs font-semibold text-[#333333] transition-colors hover:border-[#333333] disabled:opacity-60"
                  >
                    {actionBusy === "cancel" ? "Cancelling..." : "Cancel Order"}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#526477]">
                Payment verification
              </p>
              <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-950">
                  {formatOrderStatus(order.status)} &middot;{" "}
                  <span className="font-mono">{order.orderReference}</span>
                </p>
                <p className="mt-1 text-xs leading-5 text-amber-900/90">
                  Waiting for payment confirmation from the configured payment
                  provider.
                </p>
              </div>
              <button
                type="button"
                disabled={checking}
                onClick={() => void syncOrderStatus()}
                className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded bg-[#0064e0] px-6 text-base font-semibold text-white transition-colors hover:bg-[#0052b8] disabled:opacity-60"
              >
                {checking ? "Checking status..." : "Refresh Payment Status"}
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Order Summary */}
        <aside
          aria-label="Order summary"
          className="rounded-md border border-black/10 bg-[#f8fafc] p-6"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#526477]">
            Order summary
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
              <p className="mt-1 font-mono text-[11px] text-[#64748b]">
                {order.orderReference}
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-black/10 pt-4 text-xs">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#526477]">Account</dt>
              <dd className="min-w-0 text-right">
                <p className="truncate font-semibold text-[#333333]">
                  {order.billingName}
                </p>
                <p className="truncate text-[11px] text-[#64748b]">
                  {accountEmail}
                </p>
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
            {order.paymentAccountHint ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[#526477]">Details</dt>
                <dd className="truncate font-mono text-[11px] font-medium text-[#333333]">
                  {order.paymentAccountHint}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#526477]">Gateway</dt>
              <dd className="font-semibold text-[#333333]">
                {isPayMongo ? "PayMongo" : "Local Sandbox"}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex items-baseline justify-between border-t border-black/10 pt-4">
            <span className="text-sm font-semibold text-[#333333]">Total</span>
            <div className="text-right">
              <p className="text-xl font-bold tracking-[-0.02em] text-[#333333] tabular-nums">
                {formattedTotal}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#64748b]">
                {billingCaption}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
