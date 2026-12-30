import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "../../top-navigation-link";
import {
  isSandboxPaymentConfirmationEnabled,
  syncPayMongoOrderStatus,
} from "@/lib/commerce";
import { getAuthContextFromToken } from "@/lib/rbac";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";
import { ProcessingClient } from "./processing-client";

export const metadata: Metadata = {
  title: "Payment Processing",
  description:
    "Verify and complete your VisualSec software license payment securely.",
};

interface ProcessingPageProps {
  searchParams: Promise<{
    order?: string;
    gateway?: string;
    result?: string;
  }>;
}

async function ProcessingLoader({ searchParams }: ProcessingPageProps) {
  await connection();
  const params = await searchParams;
  const orderReference = (params.order || "").trim();
  const gatewayResult = (params.result || "").trim().toLowerCase();

  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const authContext = await getAuthContextFromToken(sessionToken);

  if (!authContext.user) {
    const returnParams = new URLSearchParams();
    if (orderReference) returnParams.set("order", orderReference);
    if (params.gateway) returnParams.set("gateway", params.gateway);
    if (gatewayResult) returnParams.set("result", gatewayResult);
    const returnTo = returnParams.toString()
      ? `/checkout/processing?${returnParams.toString()}`
      : "/checkout/processing";

    redirect(
      `/sign-in?${new URLSearchParams({
        intent: "purchase",
        redirect: returnTo,
      }).toString()}`
    );
  }

  if (!orderReference) {
    redirect("/products");
  }

  const synced = await syncPayMongoOrderStatus({
    userId: authContext.user.id,
    orderReference,
  });

  if (!synced) {
    return (
      <section className="mx-auto w-full max-w-[560px]">
        <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.02em] text-[#333333] sm:text-[30px]">
          Order not found
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#526477]">
          We could not find order{" "}
          <span className="font-mono font-semibold text-[#333333]">
            {orderReference}
          </span>{" "}
          under your account. Check your Order History in My Account or start a
          new purchase from Products.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/account?tab=orders"
            className="inline-flex h-11 items-center justify-center rounded bg-[#0064e0] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8]"
          >
            View Order History
          </Link>
          <Link
            href="/products"
            className="inline-flex h-11 items-center justify-center rounded border border-[#333333]/25 bg-white px-6 text-sm font-semibold text-[#333333] transition-colors hover:border-[#333333]"
          >
            Back to Products
          </Link>
        </div>
      </section>
    );
  }

  if (synced.order.status === "paid") {
    redirect(
      `/checkout/success?order=${encodeURIComponent(synced.order.orderReference)}`
    );
  }

  return (
    <ProcessingClient
      initialOrder={synced.order}
      product={synced.product}
      checkoutUrl={synced.checkoutUrl}
      gatewayResult={
        gatewayResult === "success" || gatewayResult === "cancelled"
          ? gatewayResult
          : null
      }
      sandboxMode={isSandboxPaymentConfirmationEnabled()}
      accountEmail={authContext.user.email}
    />
  );
}

function ProcessingFallback() {
  return (
    <div className="mx-auto w-full max-w-[960px] space-y-6 py-4">
      <div className="h-4 w-48 animate-pulse rounded bg-black/[0.05]" />
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="h-72 w-full animate-pulse rounded-md bg-black/[0.05]" />
        <div className="h-64 w-full animate-pulse rounded-md bg-black/[0.05]" />
      </div>
    </div>
  );
}

export default function CheckoutProcessingPage({
  searchParams,
}: ProcessingPageProps) {
  return (
    <main className="flex flex-1 items-start justify-center bg-white px-6 pb-16 pt-10 sm:pb-20 sm:pt-14">
      <Suspense fallback={<ProcessingFallback />}>
        <ProcessingLoader searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
