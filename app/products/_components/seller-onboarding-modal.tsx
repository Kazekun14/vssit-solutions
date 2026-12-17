"use client";

import { useEffect, useState } from "react";
import Link from "../../top-navigation-link";
import type { ClientAuthContext } from "@/lib/auth-client";
import type { SellerAccountType, SellerProfile } from "@/lib/store-types";

interface SellerOnboardingModalProps {
  authContext: ClientAuthContext;
  onClose: () => void;
  onAuthRefreshed: (nextCtx: ClientAuthContext) => void;
}

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 text-sm text-[#00234b] placeholder:text-[#8ea3b8] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15";

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function SellerOnboardingModal({
  authContext,
  onClose,
  onAuthRefreshed,
}: SellerOnboardingModalProps) {
  const user = authContext.user!;
  const existingProfile = authContext.sellerProfile;

  // Step state for customer without profile (intro -> form) or rejected (feedback -> form)
  const [showApplicationForm, setShowApplicationForm] = useState(false);

  // Email verification state
  const [verifyTokenInput, setVerifyTokenInput] = useState("");
  const [devTokenNotice, setDevTokenNotice] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Seller application form state (auto-populated from user account or existing rejected profile)
  const defaultPublisher =
    existingProfile?.publisherName ||
    user.companyOrganization ||
    `${user.firstName} ${user.lastName}`.trim();

  const [publisherName, setPublisherName] = useState(defaultPublisher);
  const [accountType, setAccountType] = useState<SellerAccountType>(
    existingProfile?.accountType ||
      (user.companyOrganization ? "business" : "individual")
  );
  const [companyName, setCompanyName] = useState(
    existingProfile?.companyName || user.companyOrganization || ""
  );
  const [contactEmail, setContactEmail] = useState(
    existingProfile?.contactEmail || user.email
  );
  const [contactNumber, setContactNumber] = useState(
    existingProfile?.contactNumber || user.contactNo || ""
  );
  const [countryRegion, setCountryRegion] = useState(
    existingProfile?.countryRegion || "Philippines"
  );
  const [websiteUrl, setWebsiteUrl] = useState(
    existingProfile?.websiteUrl || ""
  );
  const [description, setDescription] = useState(
    existingProfile?.description || ""
  );
  const [agreementAccepted, setAgreementAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, submitting]);

  async function refreshMe() {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    if (res.ok) {
      const next = (await res.json()) as ClientAuthContext;
      onAuthRefreshed(next);
      return next;
    }
    return null;
  }

  async function handleRequestVerification() {
    setVerifyBusy(true);
    setVerifyError(null);
    setVerifyMessage(null);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request" }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        emailApiConfigured?: boolean;
        delivered?: boolean;
        verificationToken?: string;
        alreadyVerified?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setVerifyError(data.error || "Unable to issue verification token.");
        return;
      }
      if (data.alreadyVerified) {
        await refreshMe();
        return;
      }
      if (data.emailApiConfigured) {
        setVerifyMessage(
          `A verification code has been sent to ${user.email}. Paste it below to verify.`
        );
      } else if (data.verificationToken) {
        setDevTokenNotice(data.verificationToken);
        setVerifyTokenInput(data.verificationToken);
        setVerifyMessage(
          "No outbound JSON email API is configured in this environment yet. Use the local verification code below to confirm your email."
        );
      }
    } catch {
      setVerifyError("Network error while requesting verification.");
    } finally {
      setVerifyBusy(false);
    }
  }

  async function handleConfirmVerification(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setVerifyBusy(true);
    setVerifyError(null);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: verifyTokenInput.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setVerifyError(data.error || "Invalid or expired verification token.");
        return;
      }
      setDevTokenNotice(null);
      setVerifyTokenInput("");
      await refreshMe();
    } catch {
      setVerifyError("Network error while verifying email.");
    } finally {
      setVerifyBusy(false);
    }
  }

  async function handleApplySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (publisherName.trim().length < 2) {
      setError("Developer / Publisher Name must be at least 2 characters.");
      return;
    }
    if (accountType === "business" && companyName.trim().length < 2) {
      setError("Company / Organization Name is required for Business accounts.");
      return;
    }
    if (!agreementAccepted) {
      setError("Please accept the Seller Agreement to submit your application.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/seller/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publisherName: publisherName.trim(),
          accountType,
          companyName: companyName.trim(),
          contactEmail: contactEmail.trim(),
          contactNumber: contactNumber.trim(),
          countryRegion: countryRegion.trim(),
          websiteUrl: websiteUrl.trim(),
          description: description.trim(),
          agreementAccepted,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        sellerProfile?: SellerProfile;
        error?: string;
      };

      if (!response.ok || !data.sellerProfile) {
        setError(data.error || "Unable to submit seller application.");
        return;
      }

      setShowApplicationForm(false);
      await refreshMe();
    } catch {
      setError("Network error while submitting your application.");
    } finally {
      setSubmitting(false);
    }
  }

  const status = existingProfile?.status ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#001733]/60 p-0 backdrop-blur-[3px] sm:items-center sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="seller-onboarding-title"
        className="flex max-h-[92dvh] w-full max-w-[660px] flex-col overflow-hidden rounded-t-3xl border border-[#d7e3ef] bg-white shadow-[0_28px_72px_-20px_rgba(0,23,51,0.45)] sm:rounded-3xl"
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 border-b border-[#e8eff6] bg-white px-5 py-4 sm:px-7">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3876a8]">
              VisualSec Marketplace Publisher
            </p>
            <h2
              id="seller-onboarding-title"
              className="mt-0.5 text-lg font-semibold tracking-[-0.025em] text-[#00234b] sm:text-xl"
            >
              {status === "pending"
                ? "Seller Application Status"
                : status === "suspended"
                ? "Submission Restricted"
                : status === "rejected" && !showApplicationForm
                ? "Application Feedback"
                : showApplicationForm
                ? "Seller Application"
                : "Become a Seller"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close seller dialog"
            className="inline-flex size-8 items-center justify-center rounded-lg text-[#526477] transition-colors hover:bg-[#edf3f9] hover:text-[#00234b]"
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

        {/* Body */}
        <div className="overflow-y-auto px-5 py-6 sm:px-7">
          {/* Case A: Pending Application */}
          {status === "pending" && existingProfile ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-300">
                    Pending Review
                  </span>
                  <span className="text-xs text-amber-900/80">
                    Submitted {formatDate(existingProfile.updatedAt)}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-semibold text-[#00234b]">
                  Your seller application is under review.
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-[#526477]">
                  Our VisualSec team reviews every publisher profile
                  before enabling software submissions. You will be able to
                  submit products as soon as your account is approved.
                </p>
              </div>

              <dl className="grid gap-3 rounded-2xl border border-[#e3ecf5] bg-[#f8fbfe] p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-[#667d94]">
                    Publisher Name
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#00234b]">
                    {existingProfile.publisherName}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-[#667d94]">
                    Account Type
                  </dt>
                  <dd className="mt-0.5 capitalize font-semibold text-[#00234b]">
                    {existingProfile.accountType}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-[#667d94]">
                    Contact Email
                  </dt>
                  <dd className="mt-0.5 text-[#2d455e]">
                    {existingProfile.contactEmail}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-[#667d94]">
                    Country / Region
                  </dt>
                  <dd className="mt-0.5 text-[#2d455e]">
                    {existingProfile.countryRegion}
                  </dd>
                </div>
              </dl>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-10 items-center rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154775]"
                >
                  Back to Products
                </button>
              </div>
            </div>
          ) : status === "suspended" && existingProfile ? (
            /* Case B: Suspended Seller */
            <div className="space-y-5">
              <div className="rounded-2xl border border-rose-200 bg-rose-50/85 p-5">
                <span className="inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-900 ring-1 ring-rose-300">
                  Account Suspended
                </span>
                <h3 className="mt-3 text-base font-semibold text-rose-950">
                  Product submissions are currently restricted for your seller
                  account.
                </h3>
                {existingProfile.reviewFeedback ? (
                  <p className="mt-2 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-sm leading-6 text-rose-900">
                    <span className="font-semibold">Administrator note: </span>
                    {existingProfile.reviewFeedback}
                  </p>
                ) : null}
                <p className="mt-3 text-sm leading-6 text-rose-900/85">
                  Please contact VisualSec support to resolve your seller
                  status before submitting new products.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-10 items-center rounded-xl border border-[#d6e2ee] bg-white px-4 py-2 text-sm font-semibold text-[#3c546e] hover:bg-[#f4f8fc]"
                >
                  Close
                </button>
                <Link
                  href="/contact-us"
                  onClick={onClose}
                  className="inline-flex min-h-10 items-center rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white hover:bg-[#154775]"
                >
                  Contact Support
                </Link>
              </div>
            </div>
          ) : status === "rejected" && existingProfile && !showApplicationForm ? (
            /* Case C: Rejected Seller Feedback */
            <div className="space-y-5">
              <div className="rounded-2xl border border-rose-200 bg-rose-50/75 p-5">
                <span className="inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-900 ring-1 ring-rose-300">
                  Application Rejected
                </span>
                <h3 className="mt-3 text-base font-semibold text-[#00234b]">
                  Your previous seller application was not approved.
                </h3>
                {existingProfile.reviewFeedback ? (
                  <div className="mt-3 rounded-xl border border-rose-200 bg-white p-3.5 text-sm leading-6 text-[#2d455e]">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-700">
                      Administrative Feedback
                    </p>
                    <p className="mt-1">{existingProfile.reviewFeedback}</p>
                  </div>
                ) : null}
                <p className="mt-3 text-sm leading-6 text-[#526477]">
                  You can update your publisher details and submit a revised
                  application for review.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-10 items-center rounded-xl border border-[#d6e2ee] bg-white px-4 py-2 text-sm font-semibold text-[#3c546e] hover:bg-[#f4f8fc]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => setShowApplicationForm(true)}
                  className="inline-flex min-h-10 items-center rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white hover:bg-[#154775]"
                >
                  Update &amp; Reapply
                </button>
              </div>
            </div>
          ) : !showApplicationForm ? (
            /* Case D: Regular Authenticated Customer -> Become a Seller Intro */
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#dce6f0] bg-[linear-gradient(135deg,#f3f8fe,#ffffff)] p-6">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-[linear-gradient(145deg,#0b3a6e,#00234b)] text-white shadow-sm">
                  <svg
                    className="size-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 2 2 7l10 5 10-5-10-5Z" />
                    <path d="m2 17 10 5 10-5" />
                    <path d="m2 12 10 5 10-5" />
                  </svg>
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-[-0.025em] text-[#00234b]">
                  Become a Seller
                </h3>
                <p className="mt-2.5 text-sm leading-7 text-[#465f77]">
                  Share your software with businesses, developers, and
                  technology professionals through the VisualSec
                  platform.
                </p>
                <p className="mt-2 text-sm leading-7 text-[#465f77]">
                  Submit your products, manage software releases, and reach
                  potential customers through our growing software marketplace.
                </p>

                <ul className="mt-4 grid gap-2 border-t border-[#e5eef6] pt-4 text-xs text-[#2d455e] sm:grid-cols-2">
                  <li className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-[#3876a8]" />
                    Moderated marketplace quality &amp; trust
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-[#3876a8]" />
                    Quarantined security verification for builds
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-[#3876a8]" />
                    Free or paid licensing models supported
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-[#3876a8]" />
                    Dedicated third-party publisher attribution
                  </li>
                </ul>
              </div>

              {/* Email verification gate when unverified */}
              {!authContext.emailVerified ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/75 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
                    Step 1: Verify Your Email Address
                  </p>
                  <p className="mt-1 text-xs leading-5 text-amber-900/90">
                    Before applying as a seller, confirm your account email (
                    <span className="font-semibold">{user.email}</span>).
                  </p>

                  {verifyError ? (
                    <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
                      {verifyError}
                    </p>
                  ) : null}
                  {verifyMessage ? (
                    <p className="mt-2 text-xs leading-5 text-[#00234b]">
                      {verifyMessage}
                    </p>
                  ) : null}
                  {devTokenNotice ? (
                    <p className="mt-2 break-all rounded-lg border border-amber-200 bg-white px-3 py-2 font-mono text-[11px] text-[#00234b]">
                      Token: {devTokenNotice}
                    </p>
                  ) : null}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRequestVerification}
                      disabled={verifyBusy}
                      className="rounded-xl bg-[#00234b] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#154775] disabled:opacity-60"
                    >
                      {verifyBusy ? "Generating..." : "Send Verification Token"}
                    </button>
                  </div>

                  <form
                    onSubmit={handleConfirmVerification}
                    className="mt-3 flex flex-col gap-2 sm:flex-row"
                  >
                    <input
                      type="text"
                      value={verifyTokenInput}
                      onChange={(e) => setVerifyTokenInput(e.target.value)}
                      placeholder="Paste 64-character verification token"
                      className="flex-1 rounded-xl border border-amber-300 bg-white px-3 py-2 font-mono text-xs text-[#00234b] focus:border-[#245e91] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={verifyBusy || !verifyTokenInput.trim()}
                      className="rounded-xl bg-[#0d6b4b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09553b] disabled:opacity-50"
                    >
                      Verify Email
                    </button>
                  </form>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-11 items-center rounded-xl border border-[#d6e2ee] bg-white px-4 py-2 text-sm font-semibold text-[#3c546e] hover:bg-[#f4f8fc]"
                >
                  Not Now
                </button>
                <button
                  type="button"
                  disabled={!authContext.emailVerified}
                  onClick={() => setShowApplicationForm(true)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#00234b] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#154775] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Become a Seller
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
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </button>
              </div>
            </div>
          ) : (
            /* Case E: Seller Application Form */
            <form onSubmit={handleApplySubmit} className="space-y-4">
              {error ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                >
                  {error}
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="seller-publisher-name"
                    className="block text-xs font-semibold text-[#1d3958]"
                  >
                    Developer / Publisher Name{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="seller-publisher-name"
                    type="text"
                    required
                    maxLength={140}
                    value={publisherName}
                    onChange={(e) => setPublisherName(e.target.value)}
                    placeholder="Display name shown on products"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="seller-account-type"
                    className="block text-xs font-semibold text-[#1d3958]"
                  >
                    Account Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="seller-account-type"
                    value={accountType}
                    onChange={(e) =>
                      setAccountType(e.target.value as SellerAccountType)
                    }
                    className={inputClass}
                  >
                    <option value="individual">Individual</option>
                    <option value="business">Business</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="seller-company-name"
                    className="block text-xs font-semibold text-[#1d3958]"
                  >
                    Company / Organization Name{" "}
                    {accountType === "business" ? (
                      <span className="text-rose-500">*</span>
                    ) : (
                      <span className="font-normal text-[#748aa0]">
                        (if applicable)
                      </span>
                    )}
                  </label>
                  <input
                    id="seller-company-name"
                    type="text"
                    required={accountType === "business"}
                    maxLength={160}
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Registered business or organization"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="seller-country"
                    className="block text-xs font-semibold text-[#1d3958]"
                  >
                    Country / Region <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="seller-country"
                    type="text"
                    required
                    maxLength={100}
                    value={countryRegion}
                    onChange={(e) => setCountryRegion(e.target.value)}
                    placeholder="Philippines"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="seller-contact-email"
                    className="block text-xs font-semibold text-[#1d3958]"
                  >
                    Contact Email Address{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="seller-contact-email"
                    type="email"
                    required
                    maxLength={254}
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="seller-contact-number"
                    className="block text-xs font-semibold text-[#1d3958]"
                  >
                    Contact Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="seller-contact-number"
                    type="tel"
                    required
                    maxLength={40}
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="+63 9XX XXX XXXX"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="seller-website"
                  className="block text-xs font-semibold text-[#1d3958]"
                >
                  Website or Portfolio URL{" "}
                  <span className="font-normal text-[#748aa0]">(optional)</span>
                </label>
                <input
                  id="seller-website"
                  type="url"
                  maxLength={500}
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="seller-description"
                  className="block text-xs font-semibold text-[#1d3958]"
                >
                  Developer / Company Description{" "}
                  <span className="font-normal text-[#748aa0]">(optional)</span>
                </label>
                <textarea
                  id="seller-description"
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell our review team about the software products you build..."
                  className={`${inputClass} resize-y`}
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#dce6f0] bg-[#f7fafd] p-3.5 text-xs leading-5 text-[#2d455e]">
                <input
                  type="checkbox"
                  checked={agreementAccepted}
                  onChange={(e) => setAgreementAccepted(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 rounded border-[#b8cde0] accent-[#00234b]"
                />
                <span>
                  I accept the VisualSec Seller Agreement, confirm that
                  submitted software will comply with copyright, security, and
                  intellectual property policies, and understand that all
                  third-party listings require administrative review before
                  publication.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplicationForm(false)}
                  disabled={submitting}
                  className="inline-flex min-h-10 items-center rounded-xl border border-[#d6e2ee] bg-white px-4 py-2 text-sm font-semibold text-[#3c546e] hover:bg-[#f4f8fc]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154775] disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit Seller Application"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
