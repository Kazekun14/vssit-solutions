"use client";

import { useEffect, useState } from "react";
import Link from "../../top-navigation-link";
import {
  notifyAuthChange,
  type ClientAuthContext,
} from "@/lib/auth-client";
import {
  formatBillingInterval,
  formatOrderStatus,
  formatPaymentMethod,
  formatPrice,
  type CustomerLicenseSummary,
  type CustomerOrderSummary,
  type PaymentMethod,
  type StoreProduct,
} from "@/lib/store-types";
import { ProductIcon } from "./product-icon";

interface CheckoutModalProps {
  product: StoreProduct;
  authContext: ClientAuthContext;
  existingPendingOrder?: CustomerOrderSummary | null;
  isRenewal?: boolean;
  additionalLicense?: boolean;
  onClose: () => void;
  onEmailVerified: (updatedAuth: ClientAuthContext) => void;
  onOrderStateChanged: (payload: {
    order: CustomerOrderSummary;
    license: CustomerLicenseSummary | null;
  }) => void;
  onDownloadStarted: (productId: number) => void;
}

const BANK_OPTIONS = [
  "BDO Unibank",
  "BPI",
  "UnionBank",
  "Metrobank",
  "LandBank",
  "RCBC",
  "Security Bank",
] as const;

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `visualsec-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function deliveryLabel(deliveryType: StoreProduct["deliveryType"]): string {
  switch (deliveryType) {
    case "package":
      return "Authorized software package download + account license";
    case "external":
      return "Authorized installer link + account license";
    case "license-kit":
      return "Official License Key & Deployment Kit download";
  }
}

type CheckoutStage = "form" | "pending" | "failed" | "verified";

export function CheckoutModal({
  product,
  authContext,
  existingPendingOrder = null,
  isRenewal = false,
  additionalLicense = false,
  onClose,
  onEmailVerified,
  onOrderStateChanged,
  onDownloadStarted,
}: CheckoutModalProps) {
  const user = authContext.user;
  const needsEmailVerification =
    !authContext.emailVerified && !authContext.isAdmin && !existingPendingOrder;

  const accountFullName = user
    ? `${user.firstName} ${user.lastName}`.trim() || user.email
    : "";

  const [stage, setStage] = useState<CheckoutStage>(() =>
    existingPendingOrder && existingPendingOrder.status === "pending"
      ? "pending"
      : "form"
  );
  const [activeOrder, setActiveOrder] = useState<CustomerOrderSummary | null>(
    existingPendingOrder
  );
  const [issuedLicense, setIssuedLicense] =
    useState<CustomerLicenseSummary | null>(null);
  const [sandboxMode, setSandboxMode] = useState<boolean>(() =>
    existingPendingOrder
      ? existingPendingOrder.paymentProvider === "local_sandbox"
      : true
  );
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createIdempotencyKey()
  );

  // Separate optional billing fields (never overwrite users table)
  const [showBillingFields, setShowBillingFields] = useState(false);
  const [billingName, setBillingName] = useState(accountFullName);
  const [billingCompany, setBillingCompany] = useState(
    user?.companyOrganization ?? ""
  );
  const [billingPhone, setBillingPhone] = useState(user?.contactNo ?? "");

  // Payment method state (existing 3 methods only)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("gcash");
  const [gcashNumber, setGcashNumber] = useState(user?.contactNo ?? "");
  const [cardholderName, setCardholderName] = useState(accountFullName);
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [bankName, setBankName] = useState<string>(BANK_OPTIONS[0]);
  const [transferReference, setTransferReference] = useState("");

  // Email verification state (preserves product/checkout seamlessly)
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [verificationTokenInput, setVerificationTokenInput] = useState("");
  const [devVerificationToken, setDevVerificationToken] = useState<
    string | null
  >(null);
  const [emailVerifyMessage, setEmailVerifyMessage] = useState<string | null>(
    null
  );
  const [emailVerifyError, setEmailVerifyError] = useState<string | null>(null);

  // Submission / verification / download states
  const [submitting, setSubmitting] = useState(false);
  const [verifyingPaymentAction, setVerifyingPaymentAction] = useState<
    "confirm" | "fail" | "cancel" | "refresh" | null
  >(null);
  const [downloading, setDownloading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isBusy =
    submitting || verifyingPaymentAction !== null || verifyingEmail;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isBusy) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, isBusy]);

  if (!user) return null;

  const formattedPrice = formatPrice(
    product.priceCentavos,
    product.currency,
    product.pricingModel
  );
  const zeroAmount = formatPrice(0, product.currency, "paid");
  const billingCaption = formatBillingInterval(
    product.billingInterval,
    product.pricingModel
  );

  async function handleRequestEmailCode() {
    setEmailVerifyError(null);
    setEmailVerifyMessage(null);
    setSendingCode(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request" }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        alreadyVerified?: boolean;
        emailApiConfigured?: boolean;
        delivered?: boolean;
        verificationToken?: string;
        error?: string;
      };
      if (!res.ok) {
        setEmailVerifyError(
          data.error || "Unable to issue a verification code right now."
        );
        return;
      }
      if (data.alreadyVerified) {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (meRes.ok) {
          const updated = (await meRes.json()) as ClientAuthContext;
          onEmailVerified(updated);
          if (updated.user) notifyAuthChange(updated.user);
        }
        return;
      }
      if (data.verificationToken) {
        setDevVerificationToken(data.verificationToken);
        setVerificationTokenInput(data.verificationToken);
        setEmailVerifyMessage(
          "No outbound JSON email API is configured in this environment yet. Use the local verification code below to complete verification."
        );
      } else {
        setEmailVerifyMessage(
          `A verification code has been sent to ${user?.email}. Paste the token below to continue.`
        );
      }
    } catch {
      setEmailVerifyError("Network error while requesting verification code.");
    } finally {
      setSendingCode(false);
    }
  }

  async function handleVerifyEmailSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setEmailVerifyError(null);
    const trimmed = verificationTokenInput.trim();
    if (!trimmed) {
      setEmailVerifyError("Please enter your verification token.");
      return;
    }
    setVerifyingEmail(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: trimmed }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setEmailVerifyError(
          data.error || "Invalid or expired verification token."
        );
        return;
      }
      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      if (meRes.ok) {
        const updated = (await meRes.json()) as ClientAuthContext;
        onEmailVerified(updated);
        if (updated.user) notifyAuthChange(updated.user);
      }
    } catch {
      setEmailVerifyError("Network error while verifying email.");
    } finally {
      setVerifyingEmail(false);
    }
  }

  async function handleCreatePendingOrder(
    event: React.FormEvent<HTMLFormElement>
  ) {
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
          gcashNumber: gcashNumber.trim(),
          cardholderName: cardholderName.trim(),
          cardNumber: cardNumber.trim(),
          cardExpiry: cardExpiry.trim(),
          cardCvv: cardCvv.trim(),
          bankName,
          transferReference: transferReference.trim(),
          billingName: billingName.trim() || accountFullName,
          billingCompany: billingCompany.trim(),
          billingPhone: billingPhone.trim(),
          isRenewal,
          additionalLicense,
          idempotencyKey,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        order?: CustomerOrderSummary;
        sandboxMode?: boolean;
        error?: string;
      };

      if (!response.ok || !data.order) {
        setError(data.error || "Unable to initiate checkout. Please try again.");
        return;
      }

      setActiveOrder(data.order);
      setSandboxMode(Boolean(data.sandboxMode));
      setStage("pending");
      onOrderStateChanged({ order: data.order, license: null });
    } catch {
      setError("Network error while initiating checkout. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePaymentAction(action: "confirm" | "fail" | "cancel") {
    if (!activeOrder?.paymentId) return;
    setError(null);
    setVerifyingPaymentAction(action);

    try {
      const response = await fetch(
        `/api/payments/${activeOrder.paymentId}/verify`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            failureReason:
              action === "fail"
                ? "Payment authorization was declined by the sandbox processor."
                : action === "cancel"
                ? "Payment was cancelled before completion."
                : undefined,
          }),
        }
      );

      const data = (await response.json().catch(() => ({}))) as {
        order?: CustomerOrderSummary;
        license?: CustomerLicenseSummary | null;
        error?: string;
      };

      if (!response.ok || !data.order) {
        setError(
          data.error || "Unable to update payment status. Please try again."
        );
        return;
      }

      setActiveOrder(data.order);
      setIssuedLicense(data.license ?? null);
      onOrderStateChanged({
        order: data.order,
        license: data.license ?? null,
      });

      if (data.order.status === "paid" && data.license) {
        setStage("verified");
      } else {
        setStage("failed");
      }
    } catch {
      setError("Network error while verifying payment status.");
    } finally {
      setVerifyingPaymentAction(null);
    }
  }

  async function handleRefreshLivePaymentStatus() {
    if (!activeOrder) return;
    setError(null);
    setVerifyingPaymentAction("refresh");
    try {
      const res = await fetch("/api/account", { cache: "no-store" });
      if (!res.ok) {
        setError("Unable to refresh payment status right now.");
        return;
      }
      const data = (await res.json()) as {
        orders?: CustomerOrderSummary[];
        licenses?: CustomerLicenseSummary[];
      };
      const updatedOrder = data.orders?.find((o) => o.id === activeOrder.id);
      const matchingLicense =
        data.licenses?.find(
          (l) => l.orderReference === activeOrder.orderReference
        ) ?? null;

      if (updatedOrder) {
        setActiveOrder(updatedOrder);
        onOrderStateChanged({ order: updatedOrder, license: matchingLicense });
        if (updatedOrder.status === "paid" && matchingLicense) {
          setIssuedLicense(matchingLicense);
          setStage("verified");
        } else if (
          updatedOrder.status === "failed" ||
          updatedOrder.status === "cancelled" ||
          updatedOrder.status === "expired"
        ) {
          setStage("failed");
        }
      }
    } catch {
      setError("Network error while checking payment status.");
    } finally {
      setVerifyingPaymentAction(null);
    }
  }

  function handleRetryPayment() {
    setError(null);
    setActiveOrder(null);
    setIssuedLicense(null);
    setIdempotencyKey(createIdempotencyKey());
    setStage("form");
  }

  async function handleAuthorizedDownload() {
    setError(null);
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
        setError(
          checkData.error ||
            "Your download could not be authorized yet. Please verify your license status."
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
      setError("Network error while starting your download.");
    } finally {
      setDownloading(false);
    }
  }

  async function handleCopyLicenseKey() {
    if (!issuedLicense) return;
    try {
      await navigator.clipboard.writeText(issuedLicense.licenseKey);
      setCopiedKey(true);
      window.setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isBusy) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-modal-title"
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden bg-white ${
          needsEmailVerification
            ? "max-w-[560px] rounded-t-md border border-black/15 shadow-[0_24px_60px_-16px_rgba(0,35,75,0.32)] sm:rounded-md"
            : "max-w-[620px] rounded-t-3xl border border-[#d7e3ef] shadow-[0_32px_80px_-20px_rgba(0,23,51,0.55)] sm:rounded-3xl"
        }`}
      >
        {/* STEP 0: Zocdoc-Inspired Email Verification Gate (preserves selected product & checkout state) */}
        {needsEmailVerification ? (
          <div className="flex-1 overflow-y-auto">
            {/* #d6e5f3 Hero Band */}
            <header className="bg-[#d6e5f3] px-5 pb-5 pt-4 sm:px-7 sm:pb-6 sm:pt-5">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/85 px-3 py-1 text-xs font-semibold text-[#333333]">
                  <span className="size-1.5 rounded-full bg-[#0064e0]" />
                  Step 1 of 2 &middot; Email verification
                </span>

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isBusy}
                  aria-label="Close checkout"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded border border-[#333333]/20 bg-white/85 text-[#333333] transition-colors hover:border-[#333333] hover:bg-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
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

              <h2
                id="checkout-modal-title"
                className="mt-4 text-xl font-semibold leading-7 tracking-[-0.02em] text-[#333333] sm:text-[22px]"
              >
                Confirm your email to continue
              </h2>
              <p className="mt-1 text-sm leading-6 text-[#333333]/80">
                Verify your account email so your license key, order receipt,
                and software updates stay securely linked to you.
              </p>

              {/* Compact White Selected Product Card */}
              <div className="mt-4 flex items-center gap-3.5 rounded-md bg-white px-3.5 py-3 shadow-[0_2px_12px_rgba(0,35,75,0.08)]">
                <div className="relative size-11 shrink-0 overflow-hidden rounded border border-black/10 bg-[#EEF4FD]">
                  <ProductIcon
                    name={product.name}
                    category={product.category}
                    iconUrl={product.iconUrl || product.coverImageUrl}
                    variant="tile"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#333333]">
                    {product.name}
                  </p>
                  <p className="truncate text-xs font-medium text-[#526477]">
                    {product.isOfficial ? "VisualSec" : product.publisher}{" "}
                    &middot; {product.licenseType}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold text-[#333333] tabular-nums">
                    {formattedPrice}
                  </p>
                  <p className="text-[11px] font-medium text-[#526477]">
                    {billingCaption}
                  </p>
                </div>
              </div>
            </header>

            {/* Clean White Verification Form Body */}
            <div className="space-y-5 bg-white px-5 py-5 sm:px-7 sm:py-6">
              {/* Account Email + Inline Send Code */}
              <div>
                <p className="text-xs font-semibold text-[#333333]">
                  1. Request a verification code
                </p>
                <div className="mt-2 flex flex-col gap-2.5 rounded-md border border-black/12 bg-[#f8fafc] p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded bg-[#EEF4FD] text-[#0064e0]">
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
                        <rect width="20" height="16" x="2" y="4" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#526477]">
                        Account email
                      </p>
                      <p className="truncate text-sm font-semibold text-[#333333]">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRequestEmailCode}
                    disabled={sendingCode}
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded border border-[#333333]/25 bg-white px-3.5 text-xs font-semibold text-[#333333] transition-colors hover:border-[#333333] hover:bg-black/[0.02] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                  >
                    {sendingCode
                      ? "Sending..."
                      : emailVerifyMessage
                        ? "Resend code"
                        : "Send code"}
                  </button>
                </div>
              </div>

              {emailVerifyError ? (
                <div
                  role="alert"
                  className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
                >
                  {emailVerifyError}
                </div>
              ) : null}

              {emailVerifyMessage ? (
                <div
                  role="status"
                  className="rounded-md border border-[#0064e0]/20 bg-[#EEF4FD] px-4 py-3 text-xs leading-5 text-[#333333]"
                >
                  <p className="font-medium">{emailVerifyMessage}</p>
                  {devVerificationToken ? (
                    <p className="mt-2 break-all rounded border border-black/10 bg-white px-3 py-2 font-mono text-xs font-semibold text-[#333333]">
                      {devVerificationToken}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Verification Code Input & Actions */}
              <form onSubmit={handleVerifyEmailSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="checkout-verify-token"
                    className="block text-xs font-semibold text-[#333333]"
                  >
                    2. Enter verification code
                  </label>
                  <input
                    id="checkout-verify-token"
                    type="text"
                    required
                    value={verificationTokenInput}
                    onChange={(e) => setVerificationTokenInput(e.target.value)}
                    placeholder="Paste your verification code here"
                    className="mt-2 h-11 w-full rounded border border-[#333333]/25 bg-white px-3.5 font-mono text-xs font-medium text-[#333333] transition-[border-color,box-shadow] placeholder:font-sans placeholder:text-[#333333]/40 hover:border-[#333333]/50 focus:border-[#0064e0] focus:outline-none focus:ring-2 focus:ring-[#0064e0]/15"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-4">
                  <p className="text-xs text-[#526477]">
                    Your checkout selection stays saved.
                  </p>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex h-10 cursor-pointer items-center justify-center rounded border border-[#333333]/25 bg-white px-4 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333] hover:bg-black/[0.02]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={verifyingEmail}
                      className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded bg-[#0064e0] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                    >
                      {verifyingEmail ? "Verifying..." : "Verify & Continue"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        ) : (
          <>
            {/* Header for Checkout Stages */}
            <div className="flex items-start justify-between gap-4 border-b border-[#e8eff6] bg-white px-5 py-4 sm:px-7">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3876a8]">
                  {stage === "pending"
                    ? "Payment Status"
                    : stage === "verified"
                    ? "License Issued"
                    : stage === "failed"
                    ? "Payment Incomplete"
                    : isRenewal
                    ? "License Renewal Checkout"
                    : additionalLicense
                    ? "Additional License Checkout"
                    : "Software License Checkout"}
                </p>
                <h2
                  id="checkout-modal-title"
                  className="mt-0.5 text-lg font-semibold tracking-[-0.025em] text-[#00234b] sm:text-xl"
                >
                  {stage === "pending"
                    ? "Awaiting Payment Verification"
                    : stage === "verified"
                    ? "Payment Verified — License Active"
                    : stage === "failed"
                    ? "Payment Could Not Be Completed"
                    : "Review Order & Complete Payment"}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isBusy}
                aria-label="Close checkout"
                className="inline-flex size-8 items-center justify-center rounded-lg text-[#526477] transition-colors hover:bg-[#edf3f9] hover:text-[#00234b] disabled:opacity-50"
              >
                <svg
                  className="size-4.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {stage === "form" ? (
          /* STEP 1: Order Summary & Authenticated Payment Form */
          <form
            onSubmit={handleCreatePendingOrder}
            className="flex flex-1 flex-col overflow-hidden"
          >
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
              {/* Order Summary Card */}
              <section
                aria-label="Order summary"
                className="rounded-2xl border border-[#dce6f0] bg-[#f7fafd] p-4"
              >
                <div className="flex items-center gap-3.5">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-[#dfe7ef] bg-white">
                    <ProductIcon
                      name={product.name}
                      category={product.category}
                      iconUrl={product.iconUrl || product.coverImageUrl}
                      variant="thumb"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#00234b]">
                        {product.name}
                      </p>
                      {isRenewal ? (
                        <span className="rounded-full bg-[#e6f0fa] px-2 py-0.5 text-[10px] font-semibold text-[#245e91]">
                          Renewal
                        </span>
                      ) : additionalLicense ? (
                        <span className="rounded-full bg-[#e6f0fa] px-2 py-0.5 text-[10px] font-semibold text-[#245e91]">
                          Additional License
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-xs text-[#526477]">
                      {product.isOfficial
                        ? "VisualSec"
                        : product.publisher}{" "}
                      &middot; {product.licenseType}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#3876a8]">
                      {billingCaption} &middot;{" "}
                      {deliveryLabel(product.deliveryType)}
                    </p>
                  </div>
                </div>

                {/* Price Breakdown */}
                <dl className="mt-3.5 space-y-1.5 border-t border-[#e2ebf4] pt-3 text-xs">
                  <div className="flex items-center justify-between text-[#526477]">
                    <dt>Software License</dt>
                    <dd className="font-medium text-[#00234b]">
                      {formattedPrice}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-[#526477]">
                    <dt>Discounts &amp; Taxes</dt>
                    <dd className="font-medium text-[#526477]">{zeroAmount}</dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#e2ebf4] pt-2 text-sm font-bold text-[#00234b]">
                    <dt>Total Amount</dt>
                    <dd>{formattedPrice}</dd>
                  </div>
                </dl>
              </section>

              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                  <svg
                    className="mt-0.5 size-4 shrink-0"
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

              {/* Authenticated Customer Account Details (Auto-Populated, Email Read-Only) */}
              <section aria-label="Account information" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#3876a8]">
                    Customer Account
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowBillingFields((prev) => !prev)}
                    className="text-xs font-semibold text-[#245e91] underline underline-offset-2 hover:text-[#00234b]"
                  >
                    {showBillingFields
                      ? "Hide billing overrides"
                      : "Use different billing details"}
                  </button>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="checkout-account-name"
                      className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                    >
                      Full Name
                    </label>
                    <input
                      id="checkout-account-name"
                      type="text"
                      readOnly
                      value={accountFullName}
                      className="w-full cursor-not-allowed rounded-xl border border-[#dce6f0] bg-[#f4f8fc] px-3.5 py-2.5 text-sm font-medium text-[#1d3958]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-account-email"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#1d3958]"
                    >
                      <span>Registered Email</span>
                      <span className="rounded bg-[#e6f0fa] px-1.5 py-0.5 text-[10px] font-semibold text-[#245e91]">
                        Read-only
                      </span>
                    </label>
                    <input
                      id="checkout-account-email"
                      type="email"
                      readOnly
                      aria-readonly="true"
                      value={user.email}
                      className="w-full cursor-not-allowed rounded-xl border border-[#dce6f0] bg-[#f4f8fc] px-3.5 py-2.5 text-sm font-medium text-[#1d3958]"
                    />
                    <p className="mt-1 text-[11px] text-[#60758c]">
                      To update your email, visit{" "}
                      <Link
                        href="/account?tab=settings"
                        onClick={onClose}
                        className="font-semibold text-[#245e91] underline underline-offset-2 hover:text-[#00234b]"
                      >
                        Account Settings
                      </Link>
                      .
                    </p>
                  </div>
                </div>

                {showBillingFields ? (
                  <div className="space-y-3 rounded-2xl border border-[#e2ebf4] bg-[#fafcfe] p-4">
                    <div>
                      <p className="text-xs font-semibold text-[#00234b]">
                        Order Billing Information (Optional)
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#60758c]">
                        Applies only to this order&apos;s billing record and
                        does not modify your primary account profile.
                      </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="checkout-billing-name"
                          className="mb-1 block text-xs font-semibold text-[#1d3958]"
                        >
                          Billing Name
                        </label>
                        <input
                          id="checkout-billing-name"
                          type="text"
                          maxLength={120}
                          value={billingName}
                          onChange={(e) => setBillingName(e.target.value)}
                          placeholder={accountFullName}
                          className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3 py-2 text-xs text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="checkout-billing-company"
                          className="mb-1 block text-xs font-semibold text-[#1d3958]"
                        >
                          Company / Organization
                        </label>
                        <input
                          id="checkout-billing-company"
                          type="text"
                          maxLength={160}
                          value={billingCompany}
                          onChange={(e) => setBillingCompany(e.target.value)}
                          placeholder="Optional company name"
                          className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3 py-2 text-xs text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="checkout-billing-phone"
                          className="mb-1 block text-xs font-semibold text-[#1d3958]"
                        >
                          Billing Contact Number
                        </label>
                        <input
                          id="checkout-billing-phone"
                          type="tel"
                          maxLength={40}
                          value={billingPhone}
                          onChange={(e) => setBillingPhone(e.target.value)}
                          placeholder="Optional billing phone"
                          className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3 py-2 text-xs text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                        />
                      </div>
                    </div>
                  </div>
                ) : null}
              </section>

              {/* Payment Method Selector */}
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#3876a8]">
                  Payment Method
                </p>
                <div
                  role="radiogroup"
                  aria-label="Select payment method"
                  className="grid grid-cols-3 gap-2.5"
                >
                  {(
                    [
                      { id: "gcash", label: "GCash", sub: "PH Mobile Wallet" },
                      {
                        id: "card",
                        label: "Credit / Debit Card",
                        sub: "Visa / Mastercard",
                      },
                      {
                        id: "bank_transfer",
                        label: "Bank Transfer",
                        sub: "InstaPay / PESONet",
                      },
                    ] as const
                  ).map((option) => {
                    const selected = paymentMethod === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setPaymentMethod(option.id);
                          setError(null);
                        }}
                        className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          selected
                            ? "border-[#00234b] bg-[#edf4fc] text-[#00234b] ring-1 ring-[#00234b]"
                            : "border-[#dce6f0] bg-white text-[#465f77] hover:border-[#9ebbd7] hover:bg-[#f8fbfe]"
                        }`}
                      >
                        <p className="text-xs font-bold leading-snug">
                          {option.label}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-[#667d94]">
                          {option.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Method Fields */}
              <div className="rounded-2xl border border-[#e2ebf4] bg-[#fafcfe] p-4">
                {paymentMethod === "gcash" ? (
                  <div>
                    <label
                      htmlFor="checkout-gcash-number"
                      className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                    >
                      GCash Mobile Number{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="checkout-gcash-number"
                      type="tel"
                      required
                      maxLength={20}
                      value={gcashNumber}
                      onChange={(e) => setGcashNumber(e.target.value)}
                      placeholder="0917 123 4567"
                      className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 text-sm text-[#00234b] placeholder:text-[#8ea3b8] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                    />
                    <p className="mt-2 text-[11.5px] leading-5 text-[#60758c]">
                      Your order will be created in pending status and your
                      license will be issued once payment verification completes.
                    </p>
                  </div>
                ) : paymentMethod === "card" ? (
                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="checkout-cardholder"
                        className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                      >
                        Cardholder Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="checkout-cardholder"
                        type="text"
                        required
                        maxLength={120}
                        value={cardholderName}
                        onChange={(e) => setCardholderName(e.target.value)}
                        placeholder="Name on card"
                        className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 text-sm text-[#00234b] placeholder:text-[#8ea3b8] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="checkout-card-number"
                        className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                      >
                        Card Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="checkout-card-number"
                        type="text"
                        inputMode="numeric"
                        required
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) =>
                          setCardNumber(formatCardNumber(e.target.value))
                        }
                        placeholder="4242 4242 4242 4242"
                        className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 font-mono text-sm text-[#00234b] placeholder:text-[#8ea3b8] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="checkout-card-expiry"
                          className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                        >
                          Expiry (MM/YY) <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="checkout-card-expiry"
                          type="text"
                          inputMode="numeric"
                          required
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) =>
                            setCardExpiry(formatExpiry(e.target.value))
                          }
                          placeholder="12/28"
                          className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 font-mono text-sm text-[#00234b] placeholder:text-[#8ea3b8] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="checkout-card-cvv"
                          className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                        >
                          CVV <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="checkout-card-cvv"
                          type="password"
                          inputMode="numeric"
                          required
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) =>
                            setCardCvv(
                              e.target.value.replace(/\D/g, "").slice(0, 4)
                            )
                          }
                          placeholder="123"
                          className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 font-mono text-sm text-[#00234b] placeholder:text-[#8ea3b8] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-[#60758c]">
                      Full card numbers and CVV are never stored; only the last
                      4 digits are kept on your order record.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="checkout-bank-name"
                        className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                      >
                        Bank <span className="text-rose-500">*</span>
                      </label>
                      <select
                        id="checkout-bank-name"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 text-sm text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                      >
                        {BANK_OPTIONS.map((bank) => (
                          <option key={bank} value={bank}>
                            {bank}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="checkout-bank-ref"
                        className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                      >
                        Transfer Reference Number{" "}
                        <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="checkout-bank-ref"
                        type="text"
                        required
                        maxLength={60}
                        value={transferReference}
                        onChange={(e) => setTransferReference(e.target.value)}
                        placeholder="e.g., INSTAPAY-98451230"
                        className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 font-mono text-sm text-[#00234b] placeholder:text-[#8ea3b8] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                      />
                    </div>
                    <p className="text-[11.5px] leading-5 text-[#60758c]">
                      Enter your InstaPay or PESONet reference number for{" "}
                      <span className="font-semibold text-[#00234b]">
                        {formattedPrice}
                      </span>{" "}
                      to create your pending order for verification.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#e8eff6] bg-[#fafcfe] px-5 py-4 sm:flex-row sm:items-center sm:px-7">
              <p className="flex items-center gap-1.5 text-[11.5px] text-[#60758c]">
                <svg
                  className="size-3.5 shrink-0 text-[#245e91]"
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
                License unlocks after server payment verification.
              </p>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#d6e2ee] bg-white px-4 py-2 text-sm font-semibold text-[#3c546e] transition-colors hover:bg-[#f2f6fb] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154775] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d5592]"
                >
                  {submitting ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                      />
                      Creating Order...
                    </>
                  ) : (
                    <>Pay {formattedPrice}</>
                  )}
                </button>
              </div>
            </div>
          </form>
        ) : stage === "pending" && activeOrder ? (
          /* STEP 2: Pending Payment Verification View */
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-amber-500 text-white">
                    <svg
                      className="size-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </span>
                  <p className="text-sm font-semibold text-amber-950">
                    {formatOrderStatus(activeOrder.status)}
                  </p>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-900 ring-1 ring-amber-200">
                  {activeOrder.orderReference}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-amber-900/90">
                Your order has been recorded. Download access and your software
                license remain locked until server-side payment verification
                succeeds.
              </p>
            </div>

            <dl className="grid gap-3 rounded-2xl border border-[#dce6f0] bg-[#f7fafd] p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#667d94]">
                  Product
                </dt>
                <dd className="mt-0.5 font-semibold text-[#00234b]">
                  {activeOrder.productName}
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#667d94]">
                  Total Amount
                </dt>
                <dd className="mt-0.5 font-bold text-[#00234b]">
                  {formatPrice(
                    activeOrder.totalCentavos,
                    activeOrder.currency,
                    "paid"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#667d94]">
                  Payment Method
                </dt>
                <dd className="mt-0.5 font-medium text-[#1d3958]">
                  {activeOrder.paymentMethod
                    ? formatPaymentMethod(activeOrder.paymentMethod)
                    : "Pending"}
                  {activeOrder.paymentAccountHint
                    ? ` (${activeOrder.paymentAccountHint})`
                    : ""}
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#667d94]">
                  Account Email
                </dt>
                <dd className="mt-0.5 font-medium text-[#1d3958]">
                  {user.email}
                </dd>
              </div>
            </dl>

            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
              >
                {error}
              </div>
            ) : null}

            {sandboxMode || activeOrder.paymentProvider === "local_sandbox" ? (
              <div className="space-y-3 rounded-2xl border border-[#c7ddf1] bg-[#f1f7fd] p-4">
                <p className="text-xs font-semibold text-[#00234b]">
                  Sandbox Payment Verification Mode
                </p>
                <p className="text-xs leading-5 text-[#465f77]">
                  No live external payment gateway (PayMongo / Stripe) is
                  configured on this server yet. Use the server-verified test
                  controls below to verify, fail, or cancel this pending
                  payment.
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePaymentAction("confirm")}
                    disabled={verifyingPaymentAction !== null}
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0d6b4b] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09553b] disabled:opacity-60"
                  >
                    {verifyingPaymentAction === "confirm"
                      ? "Verifying..."
                      : "Confirm Payment (Sandbox)"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePaymentAction("fail")}
                    disabled={verifyingPaymentAction !== null}
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-60"
                  >
                    {verifyingPaymentAction === "fail"
                      ? "Updating..."
                      : "Simulate Failed Payment"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePaymentAction("cancel")}
                    disabled={verifyingPaymentAction !== null}
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#cfdceb] bg-white px-3.5 py-2 text-xs font-semibold text-[#465f77] transition-colors hover:bg-[#f2f6fb] disabled:opacity-60"
                  >
                    {verifyingPaymentAction === "cancel"
                      ? "Cancelling..."
                      : "Cancel Payment"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-[#c7ddf1] bg-[#f1f7fd] p-4">
                <p className="text-xs font-semibold text-[#00234b]">
                  Waiting for Payment Gateway Webhook Confirmation
                </p>
                <p className="text-xs leading-5 text-[#465f77]">
                  Once your payment provider confirms the transaction, your
                  software license will be issued automatically and appear in My
                  Account.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRefreshLivePaymentStatus}
                    disabled={verifyingPaymentAction !== null}
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl bg-[#00234b] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#154775] disabled:opacity-60"
                  >
                    {verifyingPaymentAction === "refresh"
                      ? "Checking..."
                      : "Refresh Payment Status"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePaymentAction("cancel")}
                    disabled={verifyingPaymentAction !== null}
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#cfdceb] bg-white px-3.5 py-2 text-xs font-semibold text-[#465f77] transition-colors hover:bg-[#f2f6fb] disabled:opacity-60"
                  >
                    Cancel Payment
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end border-t border-[#e8eff6] pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={verifyingPaymentAction !== null}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#d6e2ee] bg-white px-4 py-2 text-sm font-semibold text-[#3c546e] transition-colors hover:bg-[#f2f6fb]"
              >
                Close
              </button>
            </div>
          </div>
        ) : stage === "failed" && activeOrder ? (
          /* STEP 3A: Failed or Cancelled Payment */
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
            <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4">
              <p className="text-sm font-semibold text-rose-900">
                {formatOrderStatus(activeOrder.status)} (
                {activeOrder.orderReference})
              </p>
              <p className="mt-1.5 text-xs leading-5 text-rose-800">
                {activeOrder.paymentFailureReason ||
                  "The payment could not be verified. No license was issued and download access remains locked."}
              </p>
            </div>

            <p className="text-xs leading-6 text-[#526477]">
              You can retry payment with the same or a different payment method
              below, or review your order history in{" "}
              <Link
                href="/account?tab=orders"
                onClick={onClose}
                className="font-semibold text-[#245e91] underline underline-offset-2 hover:text-[#00234b]"
              >
                My Account
              </Link>
              .
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#e8eff6] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#d6e2ee] bg-white px-4 py-2 text-sm font-semibold text-[#3c546e] transition-colors hover:bg-[#f2f6fb]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleRetryPayment}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154775]"
              >
                Retry Payment
              </button>
            </div>
          </div>
        ) : (
          /* STEP 3B: Payment Verified & License Issued */
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-[#0d6b4b] text-white">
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
                  <p className="text-sm font-semibold text-emerald-950">
                    Payment Verified &mdash; Software License Issued
                  </p>
                  <p className="text-xs text-emerald-900/80">
                    Your license is now linked to {user.email} and ready to
                    download.
                  </p>
                </div>
              </div>

              {issuedLicense ? (
                <div className="mt-4 grid gap-3 border-t border-emerald-200/80 pt-3.5 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-emerald-800/80">
                      Order Reference
                    </span>
                    <p className="mt-0.5 font-mono font-semibold text-emerald-950">
                      {issuedLicense.orderReference}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-emerald-800/80">
                      License Key
                    </span>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="break-all font-mono font-semibold text-emerald-950">
                        {issuedLicense.licenseKey}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyLicenseKey}
                        className="shrink-0 cursor-pointer rounded-md bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#0d6b4b] ring-1 ring-emerald-200 hover:bg-emerald-100/60"
                      >
                        {copiedKey ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
              >
                {error}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e8eff6] pt-4">
              <Link
                href="/account?tab=licenses"
                onClick={onClose}
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#cfdceb] bg-white px-4 py-2 text-xs font-semibold text-[#184472] transition-colors hover:bg-[#f4f8fc]"
              >
                View in My Account
              </Link>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#d6e2ee] bg-white px-4 py-2 text-sm font-semibold text-[#3c546e] transition-colors hover:bg-[#f2f6fb]"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={handleAuthorizedDownload}
                  disabled={downloading}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0d6b4b] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#09553b] disabled:opacity-60"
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
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" x2="12" y1="15" y2="3" />
                  </svg>
                  {downloading ? "Preparing..." : "Download"}
                </button>
              </div>
            </div>
          </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
