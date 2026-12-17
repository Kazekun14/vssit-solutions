import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCustomerAccountData } from "@/lib/commerce";
import { getAuthContextFromToken } from "@/lib/rbac";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";
import { AccountDashboard } from "./account-dashboard";

export const metadata: Metadata = {
  title: "My Account",
  description:
    "Manage your VisualSec customer profile, purchased software products, license keys, authorized downloads, and order history.",
};

async function AccountLoader() {
  await connection();
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const authContext = await getAuthContextFromToken(sessionToken);

  if (!authContext.user) {
    redirect("/sign-in?redirect=%2Faccount");
  }

  const accountData = await getCustomerAccountData(authContext.user.id);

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
    <div className="mx-auto max-w-[1120px] space-y-6" aria-busy="true">
      <div className="space-y-2.5">
        <div className="h-3.5 w-32 rounded bg-[#e2ebf4]" />
        <div className="h-10 w-64 rounded-lg bg-[#e2ebf4]" />
      </div>
      <div className="h-12 w-full rounded-2xl bg-[#eaf1f8]" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-2xl border border-[#dfe7ef] bg-white/90"
          />
        ))}
      </div>
      <div className="h-64 rounded-3xl border border-[#dfe7ef] bg-white/90" />
    </div>
  );
}

export default function AccountPage() {
  return (
    <main className="flex-1 px-5 py-12 sm:px-8 sm:py-14">
      <Suspense fallback={<AccountSkeleton />}>
        <AccountLoader />
      </Suspense>
    </main>
  );
}
