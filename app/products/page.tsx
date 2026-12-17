import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getCustomerAccountData } from "@/lib/commerce";
import { getAuthContextFromToken } from "@/lib/rbac";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";
import { getAllStoreProducts } from "@/lib/store";
import { ProductsStore } from "./_components/products-store";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Explore official VisualSec software and reviewed third-party products—including StarStream IPTV, StarStream IPTV Server, RadiusT Billing, AI Swarm, and VisionDNS—or submit your own product for review.",
};

async function ProductsStoreLoader() {
  await connection();
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  const [products, authContext] = await Promise.all([
    getAllStoreProducts(),
    getAuthContextFromToken(sessionToken),
  ]);

  const initialEntitlements = authContext.user
    ? (await getCustomerAccountData(authContext.user.id)).entitlements
    : {};

  return (
    <ProductsStore
      initialProducts={products}
      initialEntitlements={initialEntitlements}
      initialAuthContext={authContext}
    />
  );
}

function ProductsStoreSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="w-full bg-[#d6e5f3] pb-10 pt-10 lg:pb-12 lg:pt-14">
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="max-w-[660px] space-y-3">
            <div className="h-9 w-72 max-w-full rounded bg-[#bfd5ea]" />
            <div className="h-5 w-full max-w-[520px] rounded bg-[#c7dbf0]" />
          </div>
          <div className="mt-6 h-16 w-full rounded-md bg-white shadow-xs" />
        </div>
      </div>

      <div className="w-full bg-white py-12 lg:py-16">
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-[360px] rounded-2xl border border-black/10 bg-white p-3"
              >
                <div className="aspect-[3/2] rounded-xl bg-[#EEF4FD]" />
                <div className="mt-4 space-y-2.5 px-2">
                  <div className="h-5 w-2/3 rounded bg-[#e5eef6]" />
                  <div className="h-3.5 w-1/3 rounded bg-[#edf3f9]" />
                  <div className="h-10 w-full rounded bg-[#f1f6fb]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <main className="flex-1">
      <Suspense fallback={<ProductsStoreSkeleton />}>
        <ProductsStoreLoader />
      </Suspense>
    </main>
  );
}
