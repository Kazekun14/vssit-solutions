"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "./history.module.css";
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
  | "publisher"
  | "settings";

const ACCOUNT_TABS: { id: AccountTab; label: string }[] = [
  { id: "profile", label: "Overview" },
  { id: "products", label: "My products" },
  { id: "licenses", label: "Licenses" },
  { id: "downloads", label: "Downloads" },
  { id: "orders", label: "Order history" },
  { id: "publisher", label: "Publisher" },
  { id: "settings", label: "Settings" },
];

function AccountIcon({ name }: { name: AccountTab | "logout" }) {
  const paths = {
    publisher: "M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6",
    profile: "M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z",
    products: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    licenses: "M14 3a7 7 0 0 0-6.5 9.6L3 17v4h4v-3h3l2.4-2.5A7 7 0 1 0 14 3Z M16 7h.01",
    downloads: "M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5",
    orders: "M6 3h12v18l-3-2-3 2-3-2-3 2V3Z M9 8h6M9 12h6",
    settings: "M4 7h16M4 17h16 M8 4v6M16 14v6",
    logout: "M10 4H4v16h6 M9 12h12m-5-5 5 5-5 5",
  };
  return <svg aria-hidden="true" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

const SECTION_DESCRIPTIONS: Record<AccountTab, string> = {
  publisher: "Submit software for review and track the status of your releases.",
  profile: "Select a total below to see your software, licenses, orders or downloads.",
  products: "Find your purchased software and available updates.",
  licenses: "Copy a key to activate your software. Activations show how many slots you’ve used out of the total available.",
  downloads: "Download the latest version of each product with an active license.",
  orders: "Check payment status or open the license for a paid order.",
  settings: "Update your contact details and check your email verification status.",
};

function versionLabel(version: string) {
  return /^\d/.test(version) ? `v${version}` : version;
}

function SoftwareIcon({ license }: { license: CustomerLicenseSummary }) {
  return (
    <div className="relative size-12 shrink-0 overflow-hidden rounded-md border border-[#e3eaf2] bg-[#f7fafd]">
      <ProductIcon name={license.productName} category="Software" iconUrl={license.productIconUrl} variant="thumb" />
    </div>
  );
}

function parseTab(raw: string | null): AccountTab {
  if (
    raw === "profile" ||
    raw === "products" ||
    raw === "licenses" ||
    raw === "downloads" ||
    raw === "orders" ||
    raw === "publisher" ||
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
  const [authContext, setAuthContext] =
    useState<ClientAuthContext>(initialAuthContext);
  const tabs = ACCOUNT_TABS.filter(tab => tab.id !== "publisher" || authContext.isApprovedSeller);
  const requestedTab = parseTab(searchParams.get("tab"));
  const tabParam = tabs.some(tab => tab.id === requestedTab) ? requestedTab : "profile";

  const [activeTab, setActiveTab] = useState<AccountTab>(tabParam);
  const [prevTabParam, setPrevTabParam] = useState<AccountTab>(tabParam);
  if (tabParam !== prevTabParam) {
    setPrevTabParam(tabParam);
    setActiveTab(tabParam);
  }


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
    window.addEventListener("focus", refreshAccountData);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, onAuthChange);
      window.removeEventListener("focus", refreshAccountData);
    };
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
        router.refresh();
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

  const activeSection = tabs.find(tab => tab.id === activeTab);
  const pendingOrders = orders.filter(order => order.status === "pending").length;
  const updates = new Set(
    activeLicenses.filter(license => license.updateAvailable).map(license => license.productId)
  ).size;

  return (
    <div className="grid grid-cols-1 gap-8 [overflow-wrap:anywhere] lg:grid-cols-12 lg:gap-14 [&_button:focus-visible]:outline-2 [&_a:focus-visible]:outline-2 [&_:focus-visible]:outline-[#0064e0]">
      <aside className="lg:col-span-3">
        <div className="sticky top-8">
          <select
            aria-label="Choose an account page"
            value={activeTab}
            onChange={event => selectTab(parseTab(event.target.value))}
            className="block w-full rounded-lg border border-black/15 bg-white p-3 lg:hidden"
          >
            {tabs.map(tab => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
          </select>
          <nav aria-label="My account" className="hidden flex-col gap-1 lg:flex">
            {tabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                aria-current={activeTab === tab.id ? "page" : undefined}
                onClick={() => selectTab(tab.id)}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium text-[#526477] transition-colors hover:bg-[#F7F9FC] hover:text-[#0064e0] aria-current:bg-[#eef4fc] aria-current:font-semibold aria-current:text-[#0064e0]"
              >
                <AccountIcon name={tab.id} />
                {tab.label}
              </button>
            ))}
          </nav>
          <div className="mt-5 hidden border-t border-black/[0.08] pt-4 lg:block">
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-[#526477] hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
            >
              <AccountIcon name="logout" />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </aside>
      <div id="account-content" className="min-w-0 scroll-mt-8 space-y-7 lg:col-span-9">
        <header className="max-w-[780px] border-b border-black/[0.08] pb-6">
          <h2 className="text-xl font-semibold leading-7 tracking-[-0.015em] sm:text-2xl">
            {activeTab === "profile" ? `Welcome, ${user.firstName}` : activeSection?.label}
          </h2>
          <p className="mt-3 text-sm leading-7 text-[#526477] sm:text-base sm:leading-8">{SECTION_DESCRIPTIONS[activeTab]}</p>
        </header>
      {activeTab === "publisher" && authContext.isApprovedSeller && (
        <section className="rounded-lg border border-[#cdddee] bg-[#f7f9fc] p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Approved publisher</p>
          <h3 className="mt-2 text-xl font-semibold">{authContext.sellerProfile?.publisherName}</h3>
          <div className="mt-5 flex flex-wrap gap-3 text-sm font-semibold">
            <Link href="/products?action=submit" className="rounded bg-[#0064e0] px-5 py-3 text-white hover:bg-[#0052b8]">
              Submit software
            </Link>
            <Link href="/products?action=submissions" className="rounded border border-[#cdddee] bg-white px-5 py-3 text-[#0064e0]">
              My submissions {authContext.unreadNotificationsCount > 0 && `(${authContext.unreadNotificationsCount} unread)`}
            </Link>
          </div>
        </section>
      )}
      {/* Global Download Error */}
      {downloadError ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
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
        <div className="max-w-[780px] divide-y divide-black/[0.08] [&>*]:py-7 [&>*:first-child]:pt-0">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: "My products",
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
                label: "Downloads",
                value: downloads.length,
                tab: "downloads" as AccountTab,
              },
            ].map((stat) => (
              <button
                key={stat.label}
                type="button"
                onClick={() => selectTab(stat.tab)}
                className="group cursor-pointer rounded bg-[#f7f9fc] p-4 text-left transition-colors hover:bg-[#f5f9ff]"
              >
                <span className="mb-4 flex size-9 items-center justify-center rounded-md bg-blue-50 text-[#0064e0]"><AccountIcon name={stat.tab} /></span>
                <p className="text-sm font-medium text-[#526477]">
                  {stat.label}
                </p>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[#00234b] group-hover:text-[#0064e0]">
                  {stat.value}
                </p>
              </button>
            ))}
          </div>

          {(pendingOrders > 0 || updates > 0) && (
            <section className="space-y-3 text-sm">
              <h3 className="text-lg font-semibold">Recent activity</h3>
              {pendingOrders > 0 && (
                <button type="button" onClick={() => selectTab("orders")} className="block cursor-pointer text-left font-medium text-[#0064e0] hover:underline">
                  Review {pendingOrders} pending {pendingOrders === 1 ? "order" : "orders"} →
                </button>
              )}
              {updates > 0 && (
                <button type="button" onClick={() => selectTab("downloads")} className="block cursor-pointer text-left font-medium text-[#0064e0] hover:underline">
                  View updates for {updates} {updates === 1 ? "product" : "products"} →
                </button>
              )}
            </section>
          )}

          {/* Profile Card */}
          <section className="max-w-[780px]">
            <div className="flex flex-col justify-between gap-4 border-b border-[#eaf0f7] pb-6 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-center gap-4">
                <span
                  aria-hidden="true"
                  className="inline-flex size-14 shrink-0 items-center justify-center rounded-lg bg-[#edf4ff] text-lg font-semibold text-[#0064e0]"
                >
                  {initials}
                </span>
                <div className="min-w-0">
                  <h2 className="break-words text-xl font-semibold text-[#00234b]">
                    {user.firstName} {user.lastName}
                  </h2>
                  <p className="break-all text-sm text-[#526477]">{user.email}</p>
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
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md border border-[#c7d7e8] bg-white px-4 py-2 text-xs font-semibold text-[#00234b] transition-colors hover:bg-[#f4f8fc]"
              >
                Edit profile
              </button>
            </div>

            <dl className="mt-6 grid gap-6 text-sm sm:grid-cols-3 [&_dd]:break-words">
              <div>
                <dt className="text-xs font-medium text-[#60758c]">
                  Company / Organization
                </dt>
                <dd className="mt-1 font-medium text-[#00234b]">
                  {user.companyOrganization || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#60758c]">
                  Contact Number
                </dt>
                <dd className="mt-1 font-medium text-[#00234b]">
                  {user.contactNo || "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#60758c]">
                  Member Since
                </dt>
                <dd className="mt-1 font-medium text-[#00234b]">
                  {new Date(user.createdAt).toLocaleDateString()}
                </dd>
              </div>
            </dl>
          </section>

          {!authContext.emailVerified ? (
            <section className="rounded-lg border border-amber-200 bg-amber-50/75 p-6">
              <h3 className="text-base font-semibold text-amber-950">
                Verify your email address
              </h3>
              <p className="mt-1 text-xs leading-6 text-amber-900/90">
                Email verification is required before completing software
                license purchases.
              </p>
              <button
                type="button"
                onClick={() => selectTab("settings")}
                className="mt-3 inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg bg-[#0064e0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0052b8]"
              >
                Verify email
              </button>
            </section>
          ) : null}
        </div>
      ) : null}

      {/* TAB: MY PRODUCTS */}
      {activeTab === "products" ? (
        <section className="space-y-4">
          {distinctProductLicenses.length === 0 ? (
            <div className="max-w-[780px] py-4">
              <h2 className="text-lg font-semibold text-[#00234b]">
                No purchased software yet
              </h2>
              <p className="mt-2 max-w-[540px] text-sm text-[#526477]">
                Software licenses you purchase from the VisualSec Product
                Store will appear here with instant access to downloads and
                updates.
              </p>
              <Link
                href="/products"
                className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#0064e0] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8]"
              >
                Explore Product Store
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-black/[0.08]">
              {distinctProductLicenses.map((lic) => {
                const canDownload = lic.status === "active";
                const isBusy = downloadingProductId === lic.productId;
                return (
                  <article
                    key={lic.id}
                    className="flex flex-col justify-between gap-4 max-w-[780px] py-7 first:pt-0"
                  >
                    <div className="flex items-start gap-4">
                      <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-[#dfe7ef] bg-[#f7fafd]">
                        <ProductIcon
                          name={lic.productName}
                          category="Software"
                          iconUrl={lic.productIconUrl}
                          variant="thumb"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-semibold tracking-tight text-[#333333]">
                            {lic.productName}
                          </h2>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ${licenseStatusBadgeClass(
                              lic.status
                            )}`}
                          >
                            {lic.updateAvailable && lic.status === "active"
                              ? `Update ${versionLabel(lic.productVersion)}`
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
                        className="text-sm font-semibold text-[#0064e0] hover:underline hover:text-[#00234b]"
                      >
                        View product
                      </Link>

                      {canDownload ? (
                        <button
                          type="button"
                          onClick={() => handleAuthorizedDownload(lic)}
                          disabled={isBusy}
                          className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg bg-[#0064e0] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0052b8] disabled:opacity-60"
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
                          className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[#0064e0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0052b8]"
                        >
                          Renew License
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => selectTab("licenses")}
                          className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700"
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
            <div className="max-w-[780px] py-4">
              <h2 className="text-lg font-semibold text-[#00234b]">
                No licenses issued yet
              </h2>
              <p className="mt-2 max-w-[540px] text-sm text-[#526477]">
                Once your software purchase is verified, your official license
                key, activation limit, and status will be stored permanently
                here.
              </p>
              <Link
                href="/products"
                className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#0064e0] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8]"
              >
                Browse Software Licenses
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-black/[0.08]">
              {licenses.map((lic) => (
                <article
                  key={lic.id}
                  className="max-w-[780px] py-7 first:pt-0"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <SoftwareIcon license={lic} />
                    <div className="min-w-[min(100%,11rem)] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold tracking-tight text-[#333333]">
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
                        className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[#0064e0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0052b8]"
                      >
                        Renew License
                      </Link>
                    ) : lic.status === "active" ? (
                      <button
                        type="button"
                        onClick={() => handleAuthorizedDownload(lic)}
                        disabled={downloadingProductId === lic.productId}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg bg-[#0064e0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0052b8] disabled:opacity-60"
                      >
                        <AccountIcon name="downloads" />
                        {downloadingProductId === lic.productId
                          ? "Preparing..."
                          : lic.updateAvailable
                          ? "Download Update"
                          : "Download"}
                      </button>
                    ) : null}
                  </div>

                  {/* License Key Box */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md bg-[#f1f6fd] p-4">
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#667d94]">
                        License Key
                      </p>
                      <p className="mt-1 select-all break-all font-mono text-sm font-semibold text-[#00234b]">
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

                  <dl className="mt-5 grid grid-cols-2 gap-4 text-[13px] sm:grid-cols-4">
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
                        {versionLabel(lic.productVersion)}
                      </dd>
                    </div>
                  </dl>

                  {(lic.status === "suspended" || lic.status === "revoked") && (
                    <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                      {lic.restrictionReason ||
                        "This license is currently restricted. Contact VisualSec support for details."}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* TAB: DOWNLOADS */}
      {activeTab === "downloads" ? (
        <div className="max-w-[780px] divide-y divide-black/[0.08] [&>*]:py-7 [&>*:first-child]:pt-0">
          {/* Available Authorized Software Downloads */}
          <section className="max-w-[780px]">
            <h2 className="text-lg font-semibold tracking-tight text-[#333333]">
              Available downloads
            </h2>
            <p className="mt-1 text-xs text-[#526477]">
              Software included with your active licenses.
            </p>

            {activeLicenses.length === 0 ? (
              <p className="mt-5 rounded-lg border border-[#e6eef6] bg-[#f8fbfe] p-5 text-center text-sm text-[#526477]">
                You do not have any active licensed downloads yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#ebf1f7]">
                {activeLicenses.map((lic) => (
                  <div
                    key={lic.id}
                    className="flex flex-wrap items-center gap-4 py-4"
                  >
                    <SoftwareIcon license={lic} />
                    <div className="min-w-[min(100%,10rem)] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#00234b]">
                          {lic.productName}
                        </p>
                        <span className="rounded-md bg-[#eef4fb] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#245e91]">
                          {versionLabel(lic.productVersion)}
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
                      className="inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0064e0] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0052b8] disabled:opacity-60"
                    >
                      <AccountIcon name="downloads" />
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
          <section className="max-w-[780px]">
            <h2 className="text-lg font-semibold tracking-tight text-[#333333]">
              Download History
            </h2>
            {downloads.length === 0 ? (
              <p className="mt-4 text-sm text-[#526477]">
                No software downloads recorded yet.
              </p>
            ) : (
              <div className="@container mt-4 overflow-x-auto">
                <table className={styles.history}>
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
                        <td data-label="Product" className="py-3 pr-4 font-semibold text-[#00234b]">
                          {dl.productName}
                        </td>
                        <td data-label="Version" className="py-3 pr-4 font-mono text-[#355270]">
                          {dl.versionDownloaded ? versionLabel(dl.versionDownloaded) : "—"}
                        </td>
                        <td data-label="Downloaded At" className="py-3 text-[#526477]">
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
        <section className="min-w-0">
          {orders.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#526477]">
                You have not placed any software orders yet.
              </p>
              <Link
                href="/products"
                className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#0064e0] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0052b8]"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="@container mt-4 overflow-x-auto">
              <table className={styles.history}>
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
                      <td data-label="Order Ref" className="py-3.5 pr-4 font-mono font-semibold text-[#00234b]">
                        {ord.orderReference}
                      </td>
                      <td data-label="Product" className="py-3.5 pr-4">
                        <p className="font-semibold text-[#00234b]">
                          {ord.productName}
                        </p>
                        <p className="text-[11px] text-[#60758c]">
                          {ord.publisherName}
                        </p>
                      </td>
                      <td data-label="Date" className="py-3.5 pr-4 text-[#526477]">
                        {new Date(ord.createdAt).toLocaleDateString()}
                      </td>
                      <td data-label="Amount" className="py-3.5 pr-4 font-semibold text-[#00234b]">
                        {formatPrice(ord.totalCentavos, ord.currency, "paid")}
                      </td>
                      <td data-label="Payment" className="py-3.5 pr-4 text-[#526477]">
                        {ord.paymentMethod
                          ? formatPaymentMethod(ord.paymentMethod)
                          : "—"}
                        {ord.paymentAccountHint ? (
                          <span className="block text-[11px] text-[#6e849a]">
                            {ord.paymentAccountHint}
                          </span>
                        ) : null}
                      </td>
                      <td data-label="Status" className="py-3.5 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ring-1 ${orderStatusBadgeClass(
                            ord.status
                          )}`}
                        >
                          {formatOrderStatus(ord.status)}
                        </span>
                      </td>
                      <td data-label="Action" className="py-3.5 text-right">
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
                            className="inline-flex rounded-lg bg-[#0064e0] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0052b8]"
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
        <div className="max-w-[780px] divide-y divide-black/[0.08] [&>*]:py-7 [&>*:first-child]:pt-0">
          {/* Editable Profile Settings */}
          <section className="max-w-[780px]">
            <h2 className="text-lg font-semibold tracking-tight text-[#333333]">
              Profile Information
            </h2>
            <p className="mt-1 text-xs text-[#526477]">
              Your email is linked to your licenses and cannot be edited here.
            </p>

            {profileError ? (
              <div
                role="alert"
                className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
              >
                {profileError}
              </div>
            ) : null}

            {profileMessage ? (
              <div
                role="status"
                className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-[#0d6b4b]"
              >
                {profileMessage}
              </div>
            ) : null}

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="settings-first-name"
                    className="mb-2 block text-sm font-semibold text-[#1d3958]"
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
                    className="w-full rounded-lg border border-[#d6e2ee] bg-[#fafcfe] focus:bg-white px-3.5 py-2.5 text-sm text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="settings-last-name"
                    className="mb-2 block text-sm font-semibold text-[#1d3958]"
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
                    className="w-full rounded-lg border border-[#d6e2ee] bg-[#fafcfe] focus:bg-white px-3.5 py-2.5 text-sm text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-email"
                  className="mb-2 block text-sm font-semibold text-[#1d3958]"
                >
                  Registered Email Address
                </label>
                <input
                  id="settings-email"
                  type="email"
                  readOnly
                  aria-readonly="true"
                  value={user.email}
                  className="w-full cursor-not-allowed rounded-md border border-[#dce6f0] bg-[#f4f8fc] px-3.5 py-2.5 text-sm font-medium text-[#465f77]"
                />
                <p className="mt-1 text-[11px] text-[#60758c]">
                  Contact VisualSec support if you need to transfer
                  account ownership to a new email address.
                </p>
              </div>

              <div>
                <label
                  htmlFor="settings-company"
                  className="mb-2 block text-sm font-semibold text-[#1d3958]"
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
                  className="w-full rounded-lg border border-[#d6e2ee] bg-[#fafcfe] focus:bg-white px-3.5 py-2.5 text-sm text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-contact"
                  className="mb-2 block text-sm font-semibold text-[#1d3958]"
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
                  className="w-full rounded-lg border border-[#d6e2ee] bg-[#fafcfe] focus:bg-white px-3.5 py-2.5 text-sm text-[#00234b] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0064e0] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8] disabled:opacity-60"
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </section>

          {/* Email Verification & Session Controls */}
          <div className="max-w-[780px] divide-y divide-black/[0.08] [&>*]:py-7 [&>*:first-child]:pt-0">
            <section className="max-w-[780px]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold tracking-tight text-[#333333]">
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
                  ) is verified.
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
                      className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                    >
                      {verifyError}
                    </p>
                  ) : null}
                  {verifyMessage ? (
                    <div
                      role="status"
                      className="rounded-md border border-[#c7ddf1] bg-[#f1f7fd] px-3.5 py-2.5 text-xs text-[#18406b]"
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
                    className="inline-flex min-h-9 cursor-pointer items-center rounded-md border border-[#c7d7e8] bg-white px-4 py-1.5 text-xs font-semibold text-[#00234b] hover:bg-[#f4f8fc] disabled:opacity-60"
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
                      aria-label="Email verification code"
                      placeholder="Paste verification code"
                      className="min-w-0 flex-1 rounded-lg border border-[#d6e2ee] bg-[#fafcfe] focus:bg-white px-3.5 py-2 font-mono text-xs text-[#00234b] placeholder:font-sans"
                    />
                    <button
                      type="submit"
                      disabled={verifyingEmail}
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0064e0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0052b8] disabled:opacity-60"
                    >
                      {verifyingEmail ? "Verifying..." : "Verify Email"}
                    </button>
                  </form>
                </div>
              )}
            </section>

            <section className="max-w-[780px]">
              <h2 className="text-lg font-semibold tracking-tight text-[#333333]">
                Session &amp; Security
              </h2>
              <p className="mt-1.5 text-xs leading-6 text-[#526477]">
                Sign out of VisualSec on this device.
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="mt-4 inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md border border-rose-200 bg-rose-50 px-5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60"
              >
                {signingOut ? "Signing out..." : "Sign Out"}
              </button>
            </section>
          </div>
        </div>
      ) : null}
      </div>
    </div>
  );
}
