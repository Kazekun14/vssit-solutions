"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "../top-navigation-link";
import {
  AUTH_CHANGE_EVENT,
  notifyAuthChange,
  type AuthUser,
  type ClientAuthContext,
} from "@/lib/auth-client";
import {
  formatLicenseStatus,
  formatOrderStatus,
  formatPaymentMethod,
  formatPrice,
  type CustomerDownloadRecord,
  type CustomerLicenseSummary,
  type CustomerOrderSummary,
  type LicenseStatus,
  type OrderStatus,
} from "@/lib/store-types";
import { ProductIcon } from "../products/_components/product-icon";

type AccountTab =
  | "profile"
  | "products"
  | "licenses"
  | "downloads"
  | "orders"
  | "settings";

const ACCOUNT_TABS: { id: AccountTab; label: string }[] = [
  { id: "profile", label: "My Profile" },
  { id: "products", label: "My Products" },
  { id: "licenses", label: "My Licenses" },
  { id: "downloads", label: "Downloads" },
  { id: "orders", label: "Order History" },
  { id: "settings", label: "Account Settings" },
];

function parseTab(raw: string | null): AccountTab {
  if (
    raw === "profile" ||
    raw === "products" ||
    raw === "licenses" ||
    raw === "downloads" ||
    raw === "orders" ||
    raw === "settings"
  ) {
    return raw;
  }
  return "profile";
}

function orderStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case "paid":
      return "bg-emerald-50 text-[#0d6b4b] ring-emerald-200";
    case "pending":
      return "bg-amber-50 text-amber-800 ring-amber-200";
    case "failed":
    case "cancelled":
    case "expired":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    case "refunded":
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

function licenseStatusBadgeClass(status: LicenseStatus): string {
  switch (status) {
    case "active":
      return "bg-emerald-50 text-[#0d6b4b] ring-emerald-200";
    case "expired":
      return "bg-amber-50 text-amber-800 ring-amber-200";
    case "suspended":
    case "revoked":
      return "bg-rose-50 text-rose-700 ring-rose-200";
  }
}

interface AccountDashboardProps {
  initialAuthContext: ClientAuthContext;
  initialLicenses: CustomerLicenseSummary[];
  initialOrders: CustomerOrderSummary[];
  initialDownloads: CustomerDownloadRecord[];
}

export function AccountDashboard({
  initialAuthContext,
  initialLicenses,
  initialOrders,
  initialDownloads,
}: AccountDashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = parseTab(searchParams.get("tab"));

  const [activeTab, setActiveTab] = useState<AccountTab>(tabParam);
  const [prevTabParam, setPrevTabParam] = useState<AccountTab>(tabParam);
  if (tabParam !== prevTabParam) {
    setPrevTabParam(tabParam);
    setActiveTab(tabParam);
  }

  const [authContext, setAuthContext] =
    useState<ClientAuthContext>(initialAuthContext);
  const [licenses, setLicenses] =
    useState<CustomerLicenseSummary[]>(initialLicenses);
  const [orders, setOrders] = useState<CustomerOrderSummary[]>(initialOrders);
  const [downloads, setDownloads] =
    useState<CustomerDownloadRecord[]>(initialDownloads);

  // Action feedback states
  const [copiedLicenseId, setCopiedLicenseId] = useState<number | null>(null);
  const [downloadingProductId, setDownloadingProductId] = useState<
    number | null
  >(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Settings form state
  const [firstName, setFirstName] = useState(
    initialAuthContext.user?.firstName ?? ""
  );
  const [lastName, setLastName] = useState(
    initialAuthContext.user?.lastName ?? ""
  );
  const [companyOrganization, setCompanyOrganization] = useState(
    initialAuthContext.user?.companyOrganization ?? ""
  );
  const [contactNo, setContactNo] = useState(
    initialAuthContext.user?.contactNo ?? ""
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Email verification state
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [verifyToken, setVerifyToken] = useState("");
  const [devToken, setDevToken] = useState<string | null>(null);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const refreshAccountData = useCallback(async () => {
    try {
      const res = await fetch("/api/account", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/sign-in?redirect=%2Faccount");
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        auth: ClientAuthContext;
        licenses: CustomerLicenseSummary[];
        orders: CustomerOrderSummary[];
        downloads: CustomerDownloadRecord[];
      };
      setAuthContext(data.auth);
      setLicenses(data.licenses ?? []);
      setOrders(data.orders ?? []);
      setDownloads(data.downloads ?? []);
    } catch {
      // ignore transient failures
    }
  }, [router]);

  useEffect(() => {
    const onAuthChange = (event: Event) => {
      const custom = event as CustomEvent<AuthUser | null>;
      if (!custom.detail) {
        router.push("/");
      } else {
        void refreshAccountData();
      }
    };
    window.addEventListener(AUTH_CHANGE_EVENT, onAuthChange);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, onAuthChange);
  }, [refreshAccountData, router]);

  const user = authContext.user;
  if (!user) return null;

  function selectTab(nextTab: AccountTab) {
    setActiveTab(nextTab);
    setPrevTabParam(nextTab);
    setDownloadError(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", nextTab);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }

  async function handleCopyLicense(license: CustomerLicenseSummary) {
    try {
      await navigator.clipboard.writeText(license.licenseKey);
      setCopiedLicenseId(license.id);
      window.setTimeout(() => setCopiedLicenseId(null), 2000);
    } catch {
      // ignore
    }
  }

  async function handleAuthorizedDownload(license: CustomerLicenseSummary) {
    if (downloadingProductId !== null) return;
    setDownloadError(null);
    setDownloadingProductId(license.productId);
    try {
      const res = await fetch(`/api/products/${license.productId}/download`, {
        method: "POST",
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        downloadEndpoint?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.downloadEndpoint) {
        setDownloadError(
          data.error || "Download authorization failed for this license."
        );
        return;
      }

      if (license.productDeliveryType === "external") {
        window.open(data.downloadEndpoint, "_blank", "noopener,noreferrer");
      } else {
        const link = document.createElement("a");
        link.href = data.downloadEndpoint;
        link.download = "";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      window.setTimeout(() => {
        void refreshAccountData();
      }, 900);
    } catch {
      setDownloadError("Network error while authorizing your download.");
    } finally {
      setDownloadingProductId(null);
    }
  }

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileMessage(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          companyOrganization: companyOrganization.trim(),
          contactNo: contactNo.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setProfileError(data.error || "Unable to save account settings.");
        return;
      }
      setAuthContext((prev) => ({ ...prev, user: data.user ?? prev.user }));
      notifyAuthChange(data.user);
      setProfileMessage("Your account profile has been updated.");
    } catch {
      setProfileError("Network error while saving account settings.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleRequestVerificationCode() {
    setVerifyError(null);
    setVerifyMessage(null);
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
        verificationToken?: string;
        error?: string;
      };
      if (!res.ok) {
        setVerifyError(data.error || "Unable to issue verification code.");
        return;
      }
      if (data.alreadyVerified) {
        await refreshAccountData();
        return;
      }
      if (data.verificationToken) {
        setDevToken(data.verificationToken);
        setVerifyToken(data.verificationToken);
        setVerifyMessage(
          "No outbound JSON email API is configured in this environment yet. Use the local verification code below to confirm your email."
        );
      } else {
        setVerifyMessage(
          `A verification code has been sent to ${user?.email}.`
        );
      }
    } catch {
      setVerifyError("Network error while requesting verification code.");
    } finally {
      setSendingCode(false);
    }
  }

  async function handleConfirmVerification(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setVerifyError(null);
    setVerifyingEmail(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: verifyToken.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setVerifyError(data.error || "Invalid or expired verification token.");
        return;
      }
      setVerifyToken("");
      setDevToken(null);
      setVerifyMessage("Your email address is now verified.");
      await refreshAccountData();
      if (data.user) notifyAuthChange(data.user);
    } catch {
      setVerifyError("Network error while verifying email.");
    } finally {
      setVerifyingEmail(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
      notifyAuthChange(null);
      router.push("/");
    } finally {
      setSigningOut(false);
    }
  }

  const activeLicenses = licenses.filter((l) => l.status === "active");
  const distinctProductLicenses = Array.from(
    licenses
      .reduce((map, lic) => {
        if (!map.has(lic.productId)) map.set(lic.productId, lic);
        return map;
      }, new Map<number, CustomerLicenseSummary>())
      .values()
  );

  const initials =
    `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase() || "U";

  const sellerAction = authContext.isAdmin
    ? { label: "Open Admin Moderation", href: "/products?action=admin" }
    : authContext.isApprovedSeller
    ? { label: "Open Seller Dashboard", href: "/products?action=submissions" }
    : authContext.sellerProfile?.status === "pending"
    ? { label: "Check Seller Application", href: "/products?action=submit" }
    : { label: "Become a Seller", href: "/products?action=submit" };

  return (
    <div className="mx-auto max-w-[1120px] space-y-6">
      {/* Page Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#3876a8]">
            Customer Portal
          </p>
          <h1 className="mt-1.5 text-[clamp(1.75rem,3.6vw,2.6rem)] font-semibold leading-tight tracking-[-0.035em] text-[#00234b]">
            My Account
          </h1>
          <p className="mt-1.5 text-sm text-[#526477]">
            Manage your profile, licensed software, authorized downloads, and
            order history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/products"
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#c7d7e8] bg-white px-4 py-2 text-xs font-semibold text-[#00234b] transition-colors hover:bg-[#f4f8fc]"
          >
            Browse Product Store
          </Link>
          <Link
            href={sellerAction.href}
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#00234b] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#154775]"
          >
            {sellerAction.label}
          </Link>
        </div>
      </header>

      {/* Account Tab Navigation */}
      <nav
        aria-label="Account sections"
        className="overflow-x-auto rounded-2xl border border-[#dfe7ef] bg-white/95 p-1.5 shadow-[0_8px_24px_-18px_rgba(0,35,75,0.2)]"
      >
        <div role="tablist" className="flex min-w-max items-center gap-1">
          {ACCOUNT_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            const badgeCount =
              tab.id === "products"
                ? distinctProductLicenses.length
                : tab.id === "licenses"
                ? licenses.length
                : tab.id === "orders"
                ? orders.length
                : null;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => selectTab(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                  selected
                    ? "bg-[#00234b] text-white shadow-xs"
                    : "text-[#465f77] hover:bg-[#f2f7fc] hover:text-[#00234b]"
                }`}
              >
                <span>{tab.label}</span>
                {badgeCount !== null && badgeCount > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                      selected
                        ? "bg-white/20 text-white"
                        : "bg-[#e3edf7] text-[#245e91]"
                    }`}
                  >
                    {badgeCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Download Error */}
      {downloadError ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          <span>{downloadError}</span>
          <button
            type="button"
            onClick={() => setDownloadError(null)}
            className="cursor-pointer font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* TAB: MY PROFILE */}
      {activeTab === "profile" ? (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              {
                label: "My Products",
                value: distinctProductLicenses.length,
                tab: "products" as AccountTab,
              },
              {
                label: "Active Licenses",
                value: activeLicenses.length,
                tab: "licenses" as AccountTab,
              },
              {
                label: "Orders",
                value: orders.length,
                tab: "orders" as AccountTab,
              },
              {
                label: "Downloads Logged",
                value: downloads.length,
                tab: "downloads" as AccountTab,
              },
            ].map((stat) => (
              <button
                key={stat.label}
                type="button"
                onClick={() => selectTab(stat.tab)}
                className="cursor-pointer rounded-2xl border border-[#dfe7ef] bg-white/95 p-5 text-left shadow-xs transition-colors hover:border-[#b7cce0] hover:bg-[#fafcfe]"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#667d94]">
                  {stat.label}
                </p>
                <p className="mt-2 text-2xl font-bold text-[#00234b]">
                  {stat.value}
                </p>
              </button>
            ))}
          </div>

          {/* Profile Card */}
          <section className="rounded-3xl border border-[#dfe7ef] bg-white/95 p-6 shadow-[0_12px_36px_-24px_rgba(0,35,75,0.22)] sm:p-8">
            <div className="flex flex-col justify-between gap-4 border-b border-[#eaf0f7] pb-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(145deg,#0b3a6e,#00234b)] text-lg font-bold text-white shadow-sm"
                >
                  {initials}
                </span>
                <div>
                  <h2 className="text-xl font-semibold text-[#00234b]">
                    {user.firstName} {user.lastName}
                  </h2>
                  <p className="text-sm text-[#526477]">{user.email}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {authContext.roles.map((role) => (
                      <span
                        key={role}
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide ${
                          role === "admin"
                            ? "bg-[#00234b] text-white"
                            : role === "seller"
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-[#e6f0fa] text-[#245e91]"
                        }`}
                      >
                        {role}
                      </span>
                    ))}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                        authContext.emailVerified
                          ? "bg-emerald-50 text-[#0d6b4b]"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {authContext.emailVerified
                        ? "Email Verified"
                        : "Email Verification Needed"}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => selectTab("settings")}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[#c7d7e8] bg-white px-4 py-2 text-xs font-semibold text-[#00234b] transition-colors hover:bg-[#f4f8fc]"
              >
                Edit Account Settings
              </button>
            </div>

            <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-[#667d94]">
                  Company / Organization
                </dt>
                <dd className="mt-1 font-medium text-[#00234b]">
                  {user.companyOrganization || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-[#667d94]">
                  Contact Number
                </dt>
                <dd className="mt-1 font-medium text-[#00234b]">
                  {user.contactNo || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-[#667d94]">
                  Member Since
                </dt>
                <dd className="mt-1 font-medium text-[#00234b]">
                  {new Date(user.createdAt).toLocaleDateString()}
                </dd>
              </div>
            </dl>
          </section>

          {!authContext.emailVerified ? (
            <section className="rounded-3xl border border-amber-200 bg-amber-50/75 p-6">
              <h3 className="text-base font-semibold text-amber-950">
                Verify your email address
              </h3>
              <p className="mt-1 text-xs leading-6 text-amber-900/90">
                Email verification is required before completing software
                license purchases and seller applications.
              </p>
              <button
                type="button"
                onClick={() => selectTab("settings")}
                className="mt-3 inline-flex min-h-9 cursor-pointer items-center rounded-xl bg-[#00234b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#154775]"
              >
                Verify Email in Settings
              </button>
            </section>
          ) : null}
        </div>
      ) : null}

      {/* TAB: MY PRODUCTS */}
      {activeTab === "products" ? (
        <section className="space-y-4">
          {distinctProductLicenses.length === 0 ? (
            <div className="rounded-3xl border border-[#dfe7ef] bg-white/95 px-6 py-14 text-center shadow-xs">
              <h2 className="text-lg font-semibold text-[#00234b]">
                No purchased software yet
              </h2>
              <p className="mx-auto mt-2 max-w-[440px] text-sm text-[#526477]">
                Software licenses you purchase from the VisualSec Product
                Store will appear here with instant access to downloads and
                updates.
              </p>
              <Link
                href="/products"
                className="mt-5 inline-flex min-h-10 items-center justify-center rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154775]"
              >
                Explore Product Store
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {distinctProductLicenses.map((lic) => {
                const canDownload = lic.status === "active";
                const isBusy = downloadingProductId === lic.productId;
                return (
                  <article
                    key={lic.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#dfe7ef] bg-white/95 p-5 shadow-xs"
                  >
                    <div className="flex items-start gap-4">
                      <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl border border-[#dfe7ef] bg-[#f7fafd]">
                        <ProductIcon
                          name={lic.productName}
                          category="Software"
                          iconUrl={lic.productIconUrl}
                          variant="thumb"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-base font-semibold text-[#00234b]">
                            {lic.productName}
                          </h2>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ${licenseStatusBadgeClass(
                              lic.status
                            )}`}
                          >
                            {lic.updateAvailable && lic.status === "active"
                              ? `Update v${lic.productVersion}`
                              : formatLicenseStatus(lic.status)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs font-medium text-[#3876a8]">
                          {lic.publisherType === "official"
                            ? "VisualSec (Official)"
                            : lic.publisherName}
                        </p>
                        <p className="mt-2 text-xs text-[#526477]">
                          Version {lic.productVersion} &middot; Purchased{" "}
                          {new Date(lic.issuedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ebf1f7] pt-3.5">
                      <Link
                        href={`/products?app=${encodeURIComponent(
                          lic.productSlug
                        )}`}
                        className="text-xs font-semibold text-[#245e91] underline underline-offset-2 hover:text-[#00234b]"
                      >
                        View Product Listing
                      </Link>

                      {canDownload ? (
                        <button
                          type="button"
                          onClick={() => handleAuthorizedDownload(lic)}
                          disabled={isBusy}
                          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0d6b4b] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#09553b] disabled:opacity-60"
                        >
                          {isBusy
                            ? "Preparing..."
                            : lic.updateAvailable
                            ? "Download Update"
                            : "Download"}
                        </button>
                      ) : lic.status === "expired" ? (
                        <Link
                          href={`/products?app=${encodeURIComponent(
                            lic.productSlug
                          )}&checkout=1`}
                          className="inline-flex min-h-9 items-center rounded-xl bg-[#00234b] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#154775]"
                        >
                          Renew License
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => selectTab("licenses")}
                          className="inline-flex min-h-9 cursor-pointer items-center rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700"
                        >
                          View License Status
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* TAB: MY LICENSES */}
      {activeTab === "licenses" ? (
        <section className="space-y-4">
          {licenses.length === 0 ? (
            <div className="rounded-3xl border border-[#dfe7ef] bg-white/95 px-6 py-14 text-center shadow-xs">
              <h2 className="text-lg font-semibold text-[#00234b]">
                No licenses issued yet
              </h2>
              <p className="mx-auto mt-2 max-w-[440px] text-sm text-[#526477]">
                Once your software purchase is verified, your official license
                key, activation limit, and status will be stored permanently
                here.
              </p>
              <Link
                href="/products"
                className="mt-5 inline-flex min-h-10 items-center justify-center rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154775]"
              >
                Browse Software Licenses
              </Link>
            </div>
          ) : (
            licenses.map((lic) => (
              <article
                key={lic.id}
                className="rounded-2xl border border-[#dfe7ef] bg-white/95 p-5 shadow-xs sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[#00234b]">
                        {lic.productName}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${licenseStatusBadgeClass(
                          lic.status
                        )}`}
                      >
                        {formatLicenseStatus(lic.status)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#526477]">
                      {lic.licenseType} &middot; Order{" "}
                      <span className="font-mono font-semibold text-[#1d3958]">
                        {lic.orderReference}
                      </span>
                    </p>
                  </div>

                  {lic.status === "expired" ? (
                    <Link
                      href={`/products?app=${encodeURIComponent(
                        lic.productSlug
                      )}&checkout=1`}
                      className="inline-flex min-h-9 items-center rounded-xl bg-[#00234b] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#154775]"
                    >
                      Renew License
                    </Link>
                  ) : lic.status === "active" ? (
                    <button
                      type="button"
                      onClick={() => handleAuthorizedDownload(lic)}
                      disabled={downloadingProductId === lic.productId}
                      className="inline-flex min-h-9 cursor-pointer items-center rounded-xl bg-[#0d6b4b] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#09553b] disabled:opacity-60"
                    >
                      {downloadingProductId === lic.productId
                        ? "Preparing..."
                        : lic.updateAvailable
                        ? "Download Update"
                        : "Download"}
                    </button>
                  ) : null}
                </div>

                {/* License Key Box */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce6f0] bg-[#f7fafd] px-4 py-3">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#667d94]">
                      License Key
                    </p>
                    <p className="mt-0.5 break-all font-mono text-sm font-semibold text-[#00234b]">
                      {lic.licenseKey}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyLicense(lic)}
                    className="cursor-pointer rounded-lg border border-[#c7d7e8] bg-white px-3 py-1.5 text-xs font-semibold text-[#00234b] transition-colors hover:bg-[#edf4fc]"
                  >
                    {copiedLicenseId === lic.id ? "Copied!" : "Copy Key"}
                  </button>
                </div>

                <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <dt className="text-[#667d94]">Activations</dt>
                    <dd className="mt-0.5 font-semibold text-[#00234b]">
                      {lic.activeActivationsCount} / {lic.maxActivations}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#667d94]">Issued</dt>
                    <dd className="mt-0.5 font-semibold text-[#00234b]">
                      {new Date(lic.issuedAt).toLocaleDateString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#667d94]">Expiration</dt>
                    <dd className="mt-0.5 font-semibold text-[#00234b]">
                      {lic.expiresAt
                        ? new Date(lic.expiresAt).toLocaleDateString()
                        : "Perpetual"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#667d94]">Latest Version</dt>
                    <dd className="mt-0.5 font-semibold text-[#00234b]">
                      v{lic.productVersion}
                    </dd>
                  </div>
                </dl>

                {(lic.status === "suspended" || lic.status === "revoked") && (
                  <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                    {lic.restrictionReason ||
                      "This license is currently restricted. Contact VisualSec support for details."}
                  </div>
                )}
              </article>
            ))
          )}
        </section>
      ) : null}

      {/* TAB: DOWNLOADS */}
      {activeTab === "downloads" ? (
        <div className="space-y-6">
          {/* Available Authorized Software Downloads */}
          <section className="rounded-3xl border border-[#dfe7ef] bg-white/95 p-6 shadow-xs">
            <h2 className="text-base font-semibold text-[#00234b]">
              Authorized Software Packages &amp; Updates
            </h2>
            <p className="mt-1 text-xs text-[#526477]">
              Every download is authorized against your active account licenses.
            </p>

            {activeLicenses.length === 0 ? (
              <p className="mt-5 rounded-2xl border border-[#e6eef6] bg-[#f8fbfe] p-5 text-center text-sm text-[#526477]">
                You do not have any active licensed downloads yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#ebf1f7]">
                {activeLicenses.map((lic) => (
                  <div
                    key={lic.id}
                    className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#00234b]">
                          {lic.productName}
                        </p>
                        <span className="rounded-md bg-[#eef4fb] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#245e91]">
                          v{lic.productVersion}
                        </span>
                        {lic.updateAvailable ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-semibold text-[#0d6b4b]">
                            New Version Available
                          </span>
                        ) : null}
                      </div>
                      {lic.releaseNotes ? (
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#526477]">
                          {lic.releaseNotes}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAuthorizedDownload(lic)}
                      disabled={downloadingProductId === lic.productId}
                      className="inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0d6b4b] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09553b] disabled:opacity-60"
                    >
                      {downloadingProductId === lic.productId
                        ? "Preparing..."
                        : lic.updateAvailable
                        ? "Download Update"
                        : "Download"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Download History */}
          <section className="rounded-3xl border border-[#dfe7ef] bg-white/95 p-6 shadow-xs">
            <h2 className="text-base font-semibold text-[#00234b]">
              Download History
            </h2>
            {downloads.length === 0 ? (
              <p className="mt-4 text-sm text-[#526477]">
                No software downloads recorded yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[500px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e5eef6] text-[11px] uppercase tracking-[0.1em] text-[#667d94]">
                      <th className="py-2.5 pr-4 font-semibold">Product</th>
                      <th className="py-2.5 pr-4 font-semibold">Version</th>
                      <th className="py-2.5 font-semibold">Downloaded At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef3f8]">
                    {downloads.map((dl) => (
                      <tr key={dl.id}>
                        <td className="py-3 pr-4 font-semibold text-[#00234b]">
                          {dl.productName}
                        </td>
                        <td className="py-3 pr-4 font-mono text-[#355270]">
                          v{dl.versionDownloaded || "1.0.0"}
                        </td>
                        <td className="py-3 text-[#526477]">
                          {new Date(dl.downloadedAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* TAB: ORDER HISTORY */}
      {activeTab === "orders" ? (
        <section className="rounded-3xl border border-[#dfe7ef] bg-white/95 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-[#00234b]">
            Order History
          </h2>
          {orders.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#526477]">
                You have not placed any software orders yet.
              </p>
              <Link
                href="/products"
                className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl bg-[#00234b] px-5 py-2 text-xs font-semibold text-white hover:bg-[#154775]"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e5eef6] text-[11px] uppercase tracking-[0.1em] text-[#667d94]">
                    <th className="py-2.5 pr-4 font-semibold">Order Ref</th>
                    <th className="py-2.5 pr-4 font-semibold">Product</th>
                    <th className="py-2.5 pr-4 font-semibold">Date</th>
                    <th className="py-2.5 pr-4 font-semibold">Amount</th>
                    <th className="py-2.5 pr-4 font-semibold">Payment</th>
                    <th className="py-2.5 pr-4 font-semibold">Status</th>
                    <th className="py-2.5 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef3f8]">
                  {orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3.5 pr-4 font-mono font-semibold text-[#00234b]">
                        {ord.orderReference}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-[#00234b]">
                          {ord.productName}
                        </p>
                        <p className="text-[11px] text-[#60758c]">
                          {ord.publisherName}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-[#526477]">
                        {new Date(ord.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-[#00234b]">
                        {formatPrice(ord.totalCentavos, ord.currency, "paid")}
                      </td>
                      <td className="py-3.5 pr-4 text-[#526477]">
                        {ord.paymentMethod
                          ? formatPaymentMethod(ord.paymentMethod)
                          : "—"}
                        {ord.paymentAccountHint ? (
                          <span className="block text-[11px] text-[#6e849a]">
                            {ord.paymentAccountHint}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ring-1 ${orderStatusBadgeClass(
                            ord.status
                          )}`}
                        >
                          {formatOrderStatus(ord.status)}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        {ord.status === "pending" ? (
                          <Link
                            href={`/products?app=${encodeURIComponent(
                              ord.productSlug
                            )}&checkout=1`}
                            className="inline-flex rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-700"
                          >
                            Verify Payment
                          </Link>
                        ) : ord.status === "failed" ||
                          ord.status === "cancelled" ||
                          ord.status === "expired" ? (
                          <Link
                            href={`/products?app=${encodeURIComponent(
                              ord.productSlug
                            )}&checkout=1`}
                            className="inline-flex rounded-lg bg-[#00234b] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#154775]"
                          >
                            Retry Payment
                          </Link>
                        ) : ord.status === "paid" ? (
                          <button
                            type="button"
                            onClick={() => selectTab("licenses")}
                            className="cursor-pointer font-semibold text-[#245e91] underline underline-offset-2 hover:text-[#00234b]"
                          >
                            View License
                          </button>
                        ) : (
                          <span className="text-[#7c92a8]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {/* TAB: ACCOUNT SETTINGS */}
      {activeTab === "settings" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Editable Profile Settings */}
          <section className="rounded-3xl border border-[#dfe7ef] bg-white/95 p-6 shadow-xs sm:p-7">
            <h2 className="text-base font-semibold text-[#00234b]">
              Profile Information
            </h2>
            <p className="mt-1 text-xs text-[#526477]">
              Update your account details. Your registered email address is
              protected and locked to maintain license ownership integrity.
            </p>

            {profileError ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
              >
                {profileError}
              </div>
            ) : null}

            {profileMessage ? (
              <div
                role="status"
                className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-[#0d6b4b]"
              >
                {profileMessage}
              </div>
            ) : null}

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="settings-first-name"
                    className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                  >
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="settings-first-name"
                    type="text"
                    required
                    maxLength={100}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 text-sm text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="settings-last-name"
                    className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                  >
                    Last Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="settings-last-name"
                    type="text"
                    required
                    maxLength={100}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 text-sm text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-email"
                  className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                >
                  Registered Email Address
                </label>
                <input
                  id="settings-email"
                  type="email"
                  readOnly
                  aria-readonly="true"
                  value={user.email}
                  className="w-full cursor-not-allowed rounded-xl border border-[#dce6f0] bg-[#f4f8fc] px-3.5 py-2.5 text-sm font-medium text-[#465f77]"
                />
                <p className="mt-1 text-[11px] text-[#60758c]">
                  Contact VisualSec support if you need to transfer
                  account ownership to a new email address.
                </p>
              </div>

              <div>
                <label
                  htmlFor="settings-company"
                  className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                >
                  Company / Organization
                </label>
                <input
                  id="settings-company"
                  type="text"
                  maxLength={160}
                  value={companyOrganization}
                  onChange={(e) => setCompanyOrganization(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 text-sm text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-contact"
                  className="mb-1.5 block text-xs font-semibold text-[#1d3958]"
                >
                  Contact Number
                </label>
                <input
                  id="settings-contact"
                  type="tel"
                  maxLength={40}
                  value={contactNo}
                  onChange={(e) => setContactNo(e.target.value)}
                  placeholder="+63 917 123 4567"
                  className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 text-sm text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154775] disabled:opacity-60"
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </section>

          {/* Email Verification & Session Controls */}
          <div className="space-y-6">
            <section className="rounded-3xl border border-[#dfe7ef] bg-white/95 p-6 shadow-xs sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[#00234b]">
                  Email Verification
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    authContext.emailVerified
                      ? "bg-emerald-50 text-[#0d6b4b]"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {authContext.emailVerified ? "Verified" : "Unverified"}
                </span>
              </div>

              {authContext.emailVerified ? (
                <p className="mt-2.5 text-xs leading-6 text-[#526477]">
                  Your email address (
                  <span className="font-semibold text-[#00234b]">
                    {user.email}
                  </span>
                  ) is verified and eligible for software license checkout and
                  seller onboarding.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  <p className="text-xs leading-6 text-[#526477]">
                    Verify your email address to purchase software licenses and
                    receive account security notices.
                  </p>
                  {verifyError ? (
                    <p
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                    >
                      {verifyError}
                    </p>
                  ) : null}
                  {verifyMessage ? (
                    <div
                      role="status"
                      className="rounded-xl border border-[#c7ddf1] bg-[#f1f7fd] px-3.5 py-2.5 text-xs text-[#18406b]"
                    >
                      <p>{verifyMessage}</p>
                      {devToken ? (
                        <p className="mt-1.5 rounded-lg bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#00234b] break-all">
                          {devToken}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleRequestVerificationCode}
                    disabled={sendingCode}
                    className="inline-flex min-h-9 cursor-pointer items-center rounded-xl border border-[#c7d7e8] bg-white px-4 py-1.5 text-xs font-semibold text-[#00234b] hover:bg-[#f4f8fc] disabled:opacity-60"
                  >
                    {sendingCode
                      ? "Generating code..."
                      : "Send Verification Code"}
                  </button>
                  <form
                    onSubmit={handleConfirmVerification}
                    className="flex flex-col gap-2 sm:flex-row"
                  >
                    <input
                      type="text"
                      required
                      value={verifyToken}
                      onChange={(e) => setVerifyToken(e.target.value)}
                      placeholder="Paste verification token"
                      className="flex-1 rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2 font-mono text-xs text-[#00234b] placeholder:font-sans"
                    />
                    <button
                      type="submit"
                      disabled={verifyingEmail}
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-xl bg-[#00234b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#154775] disabled:opacity-60"
                    >
                      {verifyingEmail ? "Verifying..." : "Verify Email"}
                    </button>
                  </form>
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-[#dfe7ef] bg-white/95 p-6 shadow-xs sm:p-7">
              <h2 className="text-base font-semibold text-[#00234b]">
                Session &amp; Security
              </h2>
              <p className="mt-1.5 text-xs leading-6 text-[#526477]">
                Sign out from this device. Your purchased software and licenses
                remain securely stored in your account.
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="mt-4 inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60"
              >
                {signingOut ? "Signing out..." : "Sign Out"}
              </button>
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
