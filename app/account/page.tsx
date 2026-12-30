import type { Metadata } from "next";
import { cache, Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCustomerAccountData } from "@/lib/commerce";
import { getAuthContextFromToken } from "@/lib/rbac";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";
import Link from "../top-navigation-link";
import NextLink from "next/link";
import { AccountDashboard } from "./account-dashboard";

export const metadata: Metadata = {
  title: "My Account",
  description:
    "Manage your VisualSec customer profile, purchased software products, license keys, authorized downloads, and order history.",
};

const loadAccount = cache(async () => {
  await connection();
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const authContext = await getAuthContextFromToken(sessionToken);

  if (!authContext.user) {
    redirect("/sign-in?redirect=%2Faccount");
  }

  const accountData = await getCustomerAccountData(authContext.user.id);
  return { authContext, accountData };
});

async function SoftwareShortcuts() {
  const { accountData } = await loadAccount();
  const active = accountData.licenses.filter(license => license.status === "active");
  const updates = new Set(
    active.filter(license => license.updateAvailable).map(license => license.productId)
  ).size;

  return (
    <nav aria-label="Software shortcuts" className="mt-6 flex flex-wrap gap-3">
      <NextLink
        href="/account?tab=licenses#account-content"
        className="inline-flex min-h-11 items-center gap-2 rounded bg-[#0064e0] px-4 text-sm font-semibold text-white hover:bg-[#0052b8]"
      >
        <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M9 12a6.5 6.5 0 1 1 3 3l-2 2H7v3H3v-2z" />
          <circle cx="16" cy="8" r="1" />
        </svg>
        View licenses
        {active.length > 0 && (
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">
            {active.length} active
          </span>
        )}
      </NextLink>
      <NextLink
        href="/account?tab=downloads#account-content"
        className="inline-flex min-h-11 items-center gap-2 rounded border border-[#cdddee] bg-white px-4 text-sm font-semibold text-[#00234b] hover:border-[#0064e0] hover:text-[#0064e0]"
      >
        <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5" />
        </svg>
        Downloads
        {updates > 0 && (
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-[#0052b8]">
            {updates} {updates === 1 ? "update" : "updates"}
          </span>
        )}
      </NextLink>
    </nav>
  );
}

async function AccountLoader() {
  const { authContext, accountData } = await loadAccount();

  return (
    <AccountDashboard
      initialAuthContext={authContext}
      initialLicenses={accountData.licenses}
      initialOrders={accountData.orders}
      initialDownloads={accountData.downloads}
    />
  );
}

function AccountSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid gap-10 motion-safe:animate-pulse lg:grid-cols-12 lg:gap-14">
      <span className="sr-only">Loading your account…</span>
      <div className="h-12 rounded bg-[#eef4fc] lg:col-span-3 lg:h-64" />
      <div className="max-w-[780px] space-y-6 lg:col-span-9">
        <div className="h-8 w-48 rounded bg-[#eef4fc]" />
        <div className="h-32 rounded bg-[#f7f9fc]" />
        <div className="h-32 rounded bg-[#f7f9fc]" />
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <main className="flex-1 bg-white text-[#333333]">
      <header className="bg-[#EEF4FC] py-12 md:pt-16 md:pb-14">
        <div className="mx-auto grid max-w-[1568px] items-center gap-12 px-6 lg:grid-cols-12 lg:px-16">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0064e0]">
              VisualSec &middot; Customer Portal
            </p>
            <h1 className="mt-3 text-[28px] font-semibold leading-[36px] tracking-[-0.02em] sm:text-[36px] sm:leading-[46px] lg:text-[42px] lg:leading-[52px]">
              My Account
            </h1>
            <p className="mt-3.5 max-w-[620px] text-sm font-medium leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
              Manage your profile, track the status of your orders, and review your purchase history in one place.
              You can also find your license keys and download the latest updates for your software.
            </p>
            <Suspense fallback={<div className="mt-6 h-11 w-full max-w-sm rounded-lg bg-white/60" />}>
              <SoftwareShortcuts />
            </Suspense>
          </div>
          <svg aria-hidden="true" viewBox="0 0 400 230" className="hidden w-full max-w-[400px] justify-self-end lg:col-span-5 lg:block" fill="none">
            <circle cx="200" cy="115" r="110" fill="#deebff" />
            <circle cx="200" cy="115" r="100" stroke="#a4c6f5" strokeDasharray="4 6" />
            <g transform="rotate(-7 200 115)">
              <rect x="80" y="49" width="240" height="148" rx="14" fill="#bfd8fa" />
              <rect x="80" y="40" width="240" height="148" rx="14" fill="white" stroke="#91baf0" strokeWidth="2" />
              <circle cx="137" cy="106" r="35" fill="#eef4fc" />
              <circle cx="137" cy="96" r="11" fill="#0064e0" />
              <path d="M116 128a21 18 0 0 1 42 0Q137 148 116 128" fill="#0064e0" />
              <path d="M194 89h67" stroke="#00234b" strokeWidth="9" strokeLinecap="round" />
              <path d="M194 111h98m-98 18h58M109 162h145" stroke="#c2daf9" strokeWidth="6" strokeLinecap="round" />
            </g>
            <path d="M300 107q20 14 43 16v26q0 35-43 57-43-22-43-57v-26q23-2 43-16Z" fill="#0064e0" stroke="#eef4fc" strokeWidth="5" />
            <path d="m282 154 12 12 24-27" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </header>
      <div className="mx-auto max-w-[1568px] px-6 py-12 md:py-16 lg:px-16 lg:py-20">
        <Suspense fallback={<AccountSkeleton />}>
          <AccountLoader />
        </Suspense>
      </div>
      <aside className="bg-[#F7F9FC] py-12">
        <div className="mx-auto flex max-w-[1568px] flex-wrap items-center justify-between gap-5 px-6 lg:px-16">
          <div>
            <h2 className="text-xl font-semibold">Need help with a purchase?</h2>
            <p className="mt-2 text-sm leading-6 text-[#526477]">
              Include your order reference when contacting support. Keep your license key private.
            </p>
          </div>
          <Link href="/contact-us" className="rounded bg-[#0064e0] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0052b8]">Contact support</Link>
        </div>
      </aside>
    </main>
  );
}
