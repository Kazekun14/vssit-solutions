import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "../top-navigation-link";
import { getCustomerAccountData } from "@/lib/commerce";
import { isPayMongoConfigured } from "@/lib/paymongo";
import { getAuthContextFromToken } from "@/lib/rbac";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";
import { getAllStoreProducts } from "@/lib/store";
import { isProductFree } from "@/lib/store-types";
import { CheckoutClient } from "./checkout-client";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Complete your VisualSec software license order securely and manage your license key and downloads in My Account.",
};

interface CheckoutPageProps {
  searchParams: Promise<{
    product?: string;
    mode?: string;
  }>;
}

async function CheckoutLoader({ searchParams }: CheckoutPageProps) {
  await connection();
  const params = await searchParams;
  const productSlug = (params.product || "").trim();
  const mode = (params.mode || "").trim().toLowerCase();

  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const authContext = await getAuthContextFromToken(sessionToken);

  if (!authContext.user) {
    const returnParams = new URLSearchParams();
    if (productSlug) returnParams.set("product", productSlug);
    if (mode) returnParams.set("mode", mode);
    const returnTo = returnParams.toString()
      ? `/checkout?${returnParams.toString()}`
      : "/checkout";

    const signInParams = new URLSearchParams({
      intent: "purchase",
      redirect: returnTo,
      ...(productSlug ? { product: productSlug } : {}),
    });
    redirect(`/sign-in?${signInParams.toString()}`);
  }

  if (!productSlug) {
    redirect("/products");
  }

  const [products, accountData] = await Promise.all([
    getAllStoreProducts(),
    getCustomerAccountData(authContext.user.id),
  ]);

  const product = products.find(
    (item) => item.slug.toLowerCase() === productSlug.toLowerCase()
  );

  if (!product || product.status !== "published" || isProductFree(product)) {
    return (
      <section className="mx-auto w-full max-w-[560px]">
        <h1 className="text-[26px] font-semibold leading-8 tracking-[-0.02em] text-[#333333] sm:text-[30px]">
          {!product
            ? "Product not found"
            : isProductFree(product)
              ? `${product.name} is free`
              : "Product unavailable"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#526477]">
          {!product
            ? "The selected software product could not be found. Browse our catalog to choose a product."
            : isProductFree(product)
              ? "This product does not require checkout or a license purchase. You can download or install it directly from the Products page."
              : "This product is currently unavailable for purchase."}
        </p>
        <div className="mt-6">
          <Link
            href={
              product && isProductFree(product)
                ? `/products?app=${encodeURIComponent(product.slug)}`
                : "/products"
            }
            className="inline-flex h-11 items-center justify-center rounded bg-[#0064e0] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8]"
          >
            Back to Products
          </Link>
        </div>
      </section>
    );
  }

  const entitlement = accountData.entitlements[product.id] ?? null;
  const existingPendingOrder =
    entitlement?.state === "payment_pending" &&
    mode !== "renew" &&
    mode !== "additional"
      ? entitlement?.latestOrder ?? null
      : null;

  if (mode === "pending" && existingPendingOrder) {
    redirect(
      `/checkout/processing?order=${encodeURIComponent(existingPendingOrder.orderReference)}`
    );
  }

  return (
    <CheckoutClient
      product={product}
      initialAuthContext={authContext}
      existingPendingOrder={existingPendingOrder}
      paymongoEnabled={isPayMongoConfigured()}
      isRenewal={mode === "renew"}
      additionalLicense={mode === "additional"}
    />
  );
}

function CheckoutFallback() {
  return (
    <div className="mx-auto w-full max-w-[960px] space-y-6 py-4">
      <div className="h-4 w-28 animate-pulse rounded bg-black/[0.05]" />
      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <div className="h-8 w-44 animate-pulse rounded bg-black/[0.06]" />
          <div className="h-16 w-full animate-pulse rounded bg-black/[0.05]" />
          <div className="h-16 w-full animate-pulse rounded bg-black/[0.05]" />
          <div className="h-12 w-full animate-pulse rounded bg-black/[0.07]" />
        </div>
        <div className="h-72 w-full animate-pulse rounded bg-black/[0.05]" />
      </div>
    </div>
  );
}

export default function CheckoutPage({ searchParams }: CheckoutPageProps) {
  return (
    <main className="flex flex-1 items-start justify-center bg-white px-6 pb-16 pt-10 sm:pb-20 sm:pt-14">
      <Suspense fallback={<CheckoutFallback />}>
        <CheckoutLoader searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
