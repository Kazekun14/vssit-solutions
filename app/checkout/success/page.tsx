import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "../../top-navigation-link";
import { syncPayMongoOrderStatus } from "@/lib/commerce";
import { getAuthContextFromToken } from "@/lib/rbac";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";
import { ReceiptClient } from "./receipt-client";

export const metadata: Metadata = {
  title: "Payment Receipt & License",
  description:
    "Your VisualSec payment is confirmed. View your official receipt, license key, and installation options.",
};

interface SuccessPageProps {
  searchParams: Promise<{
    order?: string;
  }>;
}

async function SuccessLoader({ searchParams }: SuccessPageProps) {
  await connection();
  const params = await searchParams;
  const orderReference = (params.order || "").trim();

  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const authContext = await getAuthContextFromToken(sessionToken);

  if (!authContext.user) {
    const returnTo = orderReference
      ? `/checkout/success?order=${encodeURIComponent(orderReference)}`
      : "/account?tab=orders";

    redirect(
      `/sign-in?${new URLSearchParams({
        intent: "purchase",
        redirect: returnTo,
      }).toString()}`
    );
  }

  if (!orderReference) {
    redirect("/account?tab=orders");
  }

  const synced = await syncPayMongoOrderStatus({
    userId: authContext.user.id,
    orderReference,
  });

  if (!synced) {
    return (
      <section className="mx-auto w-full max-w-[560px]">
        <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.02em] text-[#333333] sm:text-[30px]">
          Receipt not found
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#526477]">
          We could not find order{" "}
          <span className="font-mono font-semibold text-[#333333]">
            {orderReference}
          </span>{" "}
          under your account. You can view all your completed purchases and
          license keys in My Account.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/account?tab=orders"
            className="inline-flex h-11 items-center justify-center rounded bg-[#0064e0] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8]"
          >
            Go to My Account
          </Link>
          <Link
            href="/products"
            className="inline-flex h-11 items-center justify-center rounded border border-[#333333]/25 bg-white px-6 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333]"
          >
            Browse Products
          </Link>
        </div>
      </section>
    );
  }

  if (synced.order.status === "pending") {
    redirect(
      `/checkout/processing?order=${encodeURIComponent(synced.order.orderReference)}`
    );
  }

  if (
    synced.order.status === "failed" ||
    synced.order.status === "cancelled" ||
    synced.order.status === "expired"
  ) {
    redirect(
      `/checkout/processing?order=${encodeURIComponent(synced.order.orderReference)}&result=cancelled`
    );
  }

  return (
    <ReceiptClient
      order={synced.order}
      license={synced.license}
      product={synced.product}
      accountEmail={authContext.user.email}
    />
  );
}

function SuccessFallback() {
  return (
    <div className="mx-auto w-full max-w-[960px] space-y-6 py-4">
      <div className="h-4 w-48 animate-pulse rounded bg-black/[0.05]" />
      <div className="h-24 w-full animate-pulse rounded-md bg-black/[0.05]" />
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="h-80 w-full animate-pulse rounded-md bg-black/[0.05]" />
        <div className="h-64 w-full animate-pulse rounded-md bg-black/[0.05]" />
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage({
  searchParams,
}: SuccessPageProps) {
  return (
    <main className="flex flex-1 items-start justify-center bg-white px-6 pb-16 pt-10 sm:pb-20 sm:pt-14">
      <Suspense fallback={<SuccessFallback />}>
        <SuccessLoader searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
