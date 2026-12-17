"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "../top-navigation-link";
import { notifyAuthChange, type AuthUser } from "@/lib/auth-client";

function getSafeRedirect(raw: string | null): string | null {
  if (!raw) return null;
  if (
    raw.startsWith("/") &&
    !raw.startsWith("//") &&
    !raw.includes("\\") &&
    !raw.includes("\r") &&
    !raw.includes("\n")
  ) {
    return raw;
  }
  return null;
}

const inputClass =
  "mt-1.5 h-11 w-full rounded border border-[#333333]/25 bg-white px-3.5 text-sm font-medium text-[#333333] transition-[border-color,box-shadow] placeholder:text-[#333333]/40 hover:border-[#333333]/50 focus:border-[#0064e0] focus:outline-none focus:ring-2 focus:ring-[#0064e0]/15";

const labelClass = "block text-sm font-semibold text-[#333333]";

const federatedButtonClass =
  "inline-flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded border border-[#333333]/20 bg-white px-4 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333]/45 hover:bg-[#F7F9FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]";

interface CreatedAccount {
  firstName: string;
  lastName: string;
  email: string;
}

export function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const intent = searchParams.get("intent");
  const productParam = searchParams.get("product");
  const safeRedirect = getSafeRedirect(searchParams.get("redirect"));
  const isSubmitProductIntent = intent === "submit-product";
  const isPurchaseIntent = intent === "purchase";

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [federatedNotice, setFederatedNotice] = useState("");
  const [createdAccount, setCreatedAccount] = useState<CreatedAccount | null>(
    null
  );

  const hasMinLength = password.length >= 8;
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  function handleFederatedClick(provider: "Google" | "GitHub" | "Microsoft") {
    setError("");
    setFederatedNotice(
      `Sign up with ${provider} will be available once ${provider} OAuth credentials are configured. You can create an account with your email below.`
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFederatedNotice("");

    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedFirst) {
      setError("Please enter your first name.");
      return;
    }

    if (!trimmedLast) {
      setError("Please enter your last name.");
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: trimmedFirst,
          lastName: trimmedLast,
          email: trimmedEmail,
          companyOrganization: "",
          contactNo: "",
          password,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        user?: AuthUser;
        error?: string;
      };

      if (!response.ok || !data.user) {
        setError(data.error ?? "Unable to create your account right now.");
        return;
      }

      notifyAuthChange(data.user);

      if (safeRedirect) {
        router.push(safeRedirect);
        router.refresh();
        return;
      }

      if (isSubmitProductIntent) {
        router.push("/products?action=submit");
        router.refresh();
        return;
      }

      if (isPurchaseIntent && productParam) {
        router.push(
          `/products?app=${encodeURIComponent(productParam)}&checkout=1`
        );
        router.refresh();
        return;
      }

      setCreatedAccount({
        firstName: data.user.firstName,
        lastName: data.user.lastName,
        email: data.user.email,
      });
    } catch {
      setError("Network error while creating your account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const signInHref =
    intent || productParam || safeRedirect
      ? `/sign-in?${new URLSearchParams({
          ...(intent ? { intent } : {}),
          ...(productParam ? { product: productParam } : {}),
          ...(safeRedirect ? { redirect: safeRedirect } : {}),
        }).toString()}`
      : "/sign-in";

  return (
    <section
      aria-labelledby="sign-up-heading"
      className="mx-auto w-full max-w-[560px]"
    >
      <header className="text-left">
        <h1
          id="sign-up-heading"
          className="text-[28px] font-semibold leading-[36px] tracking-[-0.02em] text-[#333333] sm:text-[32px] sm:leading-[40px]"
        >
          Create an account
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#526477]">
          {isSubmitProductIntent
            ? "Create your VisualSec account to become a publisher and submit software to the store."
            : isPurchaseIntent
              ? "Create your VisualSec account to purchase licenses, manage activations, and access downloads."
              : "Sign up to access VisualSec platforms, software licenses, and developer publishing."}
        </p>
      </header>

      {createdAccount ? (
        <div
          role="status"
          className="mt-8 rounded-md border border-emerald-200 bg-emerald-50/70 p-6 text-left"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#0d6b4b] text-white">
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
              <h2 className="text-base font-semibold text-emerald-950">
                Welcome to VisualSec, {createdAccount.firstName}
              </h2>
              <p className="text-xs text-emerald-900/80">
                Signed in as {createdAccount.email}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              href="/products"
              className="inline-flex h-10 items-center justify-center rounded bg-[#0064e0] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8]"
            >
              Explore Products
            </Link>
            <Link
              href="/account"
              className="inline-flex h-10 items-center justify-center rounded border border-[#333333]/25 bg-white px-4 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333]"
            >
              My Account
            </Link>
          </div>
        </div>
      ) : (
        <>
          {error ? (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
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

          {federatedNotice ? (
            <div
              role="status"
              className="mt-6 rounded border border-[#b9d7ee] bg-[#EEF4FC] px-3.5 py-3 text-sm text-[#333333]"
            >
              {federatedNotice}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            {/* First Name & Last Name */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="signup-first-name" className={labelClass}>
                  First name
                </label>
                <input
                  id="signup-first-name"
                  name="firstName"
                  type="text"
                  autoComplete="given-name"
                  required
                  maxLength={100}
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder="Juan"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="signup-last-name" className={labelClass}>
                  Last name
                </label>
                <input
                  id="signup-last-name"
                  name="lastName"
                  type="text"
                  autoComplete="family-name"
                  required
                  maxLength={100}
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  placeholder="Dela Cruz"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label htmlFor="signup-email" className={labelClass}>
                Email address
              </label>
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                className={inputClass}
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="signup-password" className={labelClass}>
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="cursor-pointer text-xs font-semibold text-[#0064e0] hover:text-[#0052b8] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <input
                id="signup-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                className={inputClass}
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="signup-confirm-password" className={labelClass}>
                Confirm password
              </label>
              <input
                id="signup-confirm-password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter your password"
                className={inputClass}
              />
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    hasMinLength
                      ? "font-semibold text-[#0d6b4b]"
                      : "text-[#526477]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${
                      hasMinLength ? "bg-[#0d6b4b]" : "bg-[#cbd5e1]"
                    }`}
                  />
                  8+ characters
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    passwordsMatch
                      ? "font-semibold text-[#0d6b4b]"
                      : "text-[#526477]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${
                      passwordsMatch ? "bg-[#0d6b4b]" : "bg-[#cbd5e1]"
                    }`}
                  />
                  Passwords match
                </span>
              </div>
            </div>

            {/* Primary Sign Up Button */}
            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold text-white transition-colors hover:bg-[#0052b8] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
            >
              {submitting ? (
                <>
                  <span
                    aria-hidden="true"
                    className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  />
                  Creating account...
                </>
              ) : (
                "Sign up"
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-black/10" />
            <span className="text-xs font-medium text-[#526477]">or</span>
            <span className="h-px flex-1 bg-black/10" />
          </div>

          {/* Federated Authentication Options */}
          <div className="space-y-3" aria-label="Continue with another account">
            {/* Google */}
            <button
              type="button"
              onClick={() => handleFederatedClick("Google")}
              className={federatedButtonClass}
            >
              <svg
                className="size-4 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.94-2.86l-3.88-3c-1.07.72-2.45 1.16-4.06 1.16-3.13 0-5.78-2.11-6.73-4.96H1.27v3.09A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.34A7.18 7.18 0 0 1 4.9 12c0-.81.14-1.6.37-2.34V6.57H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.43l4-3.09Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.57l4 3.09c.95-2.85 3.6-4.91 6.73-4.91Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* GitHub */}
            <button
              type="button"
              onClick={() => handleFederatedClick("GitHub")}
              className={federatedButtonClass}
            >
              <svg
                className="size-4 shrink-0 text-[#24292f]"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z"
                />
              </svg>
              <span>Continue with GitHub</span>
            </button>

            {/* Microsoft */}
            <button
              type="button"
              onClick={() => handleFederatedClick("Microsoft")}
              className={federatedButtonClass}
            >
              <svg
                className="size-4 shrink-0"
                viewBox="0 0 21 21"
                aria-hidden="true"
              >
                <rect x="1" y="1" width="9" height="9" fill="#f25022" />
                <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
                <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
                <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
              </svg>
              <span>Continue with Microsoft</span>
            </button>
          </div>

          <p className="mt-6 text-xs leading-5 text-[#526477]">
            By signing up, you agree to VisualSec&apos;s{" "}
            <Link
              href="/terms-and-conditions"
              className="font-semibold text-[#333333] underline underline-offset-2 transition-colors hover:text-[#0064e0]"
            >
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy-policy"
              className="font-semibold text-[#333333] underline underline-offset-2 transition-colors hover:text-[#0064e0]"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </>
      )}

      <p className="mt-6 border-t border-black/[0.08] pt-5 text-sm text-[#526477]">
        Already have an account?{" "}
        <Link
          href={signInHref}
          className="font-semibold text-[#0064e0] underline underline-offset-4 transition-colors hover:text-[#0052b8]"
        >
          Sign in
        </Link>
      </p>
    </section>
  );
}
