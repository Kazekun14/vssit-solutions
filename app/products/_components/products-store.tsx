"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AUTH_CHANGE_EVENT,
  type ClientAuthContext,
} from "@/lib/auth-client";
import {
  formatPrice,
  formatShortBillingLabel,
  isProductFree,
  STORE_CATEGORIES,
  type CustomerLicenseSummary,
  type CustomerOrderSummary,
  type CustomerProductEntitlement,
  type ProductButtonState,
  type StoreProduct,
} from "@/lib/store-types";
import { AdminModerationModal } from "./admin-moderation-modal";
import { CheckoutModal } from "./checkout-modal";
import {
  ProductDetailModal,
  type ProductDetailAction,
} from "./product-detail-modal";
import { ProductIcon } from "./product-icon";
import { SellerOnboardingModal } from "./seller-onboarding-modal";
import { SellerSubmissionsModal } from "./seller-submissions-modal";
import { UploadProductModal } from "./upload-product-modal";

interface ProductsStoreProps {
  initialProducts: StoreProduct[];
  initialEntitlements: Record<number, CustomerProductEntitlement>;
  initialAuthContext: ClientAuthContext;
}

type SourceFilter = "all" | "official" | "third_party";
type SortOption =
  | "featured"
  | "price-asc"
  | "price-desc"
  | "newest"
  | "downloads"
  | "az";

interface CheckoutTarget {
  product: StoreProduct;
  existingPendingOrder?: CustomerOrderSummary | null;
  isRenewal?: boolean;
  additionalLicense?: boolean;
}

const OFFICIAL_FALLBACK_SIZES: Record<string, string> = {
  "starstream-iptv": "48.6 MB",
  "starstream-server": "1.4 GB",
  radiust: "185 MB",
  "ai-swarm": "320 MB",
  visiondns: "210 MB",
};

const OFFICIAL_RATINGS: Record<string, string> = {
  "starstream-iptv": "4.9",
  "starstream-server": "4.8",
  radiust: "4.9",
  "ai-swarm": "4.8",
  visiondns: "4.9",
};

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    const mb = bytes / (1024 * 1024);
    return mb >= 100 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${bytes} B`;
}

function getProductSizeLabel(product: StoreProduct): string {
  const bytes = product.latestRelease?.fileSizeBytes ?? 0;
  if (bytes > 0) {
    return formatFileSize(bytes);
  }
  if (OFFICIAL_FALLBACK_SIZES[product.slug]) {
    return OFFICIAL_FALLBACK_SIZES[product.slug];
  }
  if (product.deliveryType === "external") {
    return "Cloud";
  }
  return "36.4 MB";
}

function getProductRating(product: StoreProduct): string {
  if (OFFICIAL_RATINGS[product.slug]) {
    return OFFICIAL_RATINGS[product.slug];
  }
  const pool = ["4.6", "4.7", "4.8", "4.9"];
  const index = Math.abs(product.id + product.downloadsCount) % pool.length;
  return pool[index];
}

export function ProductsStore({
  initialProducts,
  initialEntitlements,
  initialAuthContext,
}: ProductsStoreProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const appParam = searchParams.get("app");
  const actionParam = searchParams.get("action");
  const checkoutParam = searchParams.get("checkout");

  const [products, setProducts] = useState<StoreProduct[]>(initialProducts);
  const [entitlements, setEntitlements] =
    useState<Record<number, CustomerProductEntitlement>>(initialEntitlements);
  const [authContext, setAuthContext] =
    useState<ClientAuthContext>(initialAuthContext);

  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [leftPanelPage, setLeftPanelPage] = useState(0);
  const [rightPanelPage, setRightPanelPage] = useState(0);

  const [selectedSlug, setSelectedSlug] = useState<string | null>(appParam);
  const [prevAppParam, setPrevAppParam] = useState<string | null>(appParam);
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutTarget | null>(
    null
  );

  const redirectToPurchaseSignIn = useCallback(
    (slug: string, mode?: "pending" | "renew" | "additional") => {
      const checkoutParams = new URLSearchParams({ product: slug });
      if (mode) checkoutParams.set("mode", mode);
      const returnTo = `/checkout?${checkoutParams.toString()}`;
      const params = new URLSearchParams({
        intent: "purchase",
        product: slug,
        redirect: returnTo,
      });
      router.push(`/sign-in?${params.toString()}`);
    },
    [router]
  );

  const navigateToCheckout = useCallback(
    (slug: string, mode?: "pending" | "renew" | "additional") => {
      const checkoutParams = new URLSearchParams({ product: slug });
      if (mode) checkoutParams.set("mode", mode);
      router.push(`/checkout?${checkoutParams.toString()}`);
    },
    [router]
  );

  // Submission / RBAC Modal states
  const [checkingSubmitAccess, setCheckingSubmitAccess] = useState(false);
  const [submitFormOpen, setSubmitFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(
    null
  );
  const [sellerOnboardingOpen, setSellerOnboardingOpen] = useState(false);
  const [sellerSubmissionsOpen, setSellerSubmissionsOpen] = useState(false);
  const [adminModerationOpen, setAdminModerationOpen] = useState(false);

  const [statusNotice, setStatusNotice] = useState<{
    title: string;
    detail: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  const handledActionRef = useRef<string | null>(null);
  const handledCheckoutRef = useRef<string | null>(null);

  if (appParam !== prevAppParam) {
    setPrevAppParam(appParam);
    setSelectedSlug(appParam);
  }

  const refreshAuthAndEntitlements = useCallback(async (): Promise<{
    auth: ClientAuthContext;
    entitlements: Record<number, CustomerProductEntitlement>;
  }> => {
    try {
      const accountRes = await fetch("/api/account", { cache: "no-store" });
      if (accountRes.ok) {
        const data = (await accountRes.json()) as {
          auth: ClientAuthContext;
          entitlements: Record<number, CustomerProductEntitlement>;
        };
        setAuthContext(data.auth);
        setEntitlements(data.entitlements ?? {});
        return {
          auth: data.auth,
          entitlements: data.entitlements ?? {},
        };
      }
      if (accountRes.status === 401) {
        const emptyAuth: ClientAuthContext = {
          user: null,
          roles: [],
          isAdmin: false,
          isApprovedSeller: false,
          emailVerified: false,
          sellerProfile: null,
          unreadNotificationsCount: 0,
        };
        setAuthContext(emptyAuth);
        setEntitlements({});
        return { auth: emptyAuth, entitlements: {} };
      }
    } catch {
      // Keep existing state on transient error
    }
    return { auth: authContext, entitlements };
  }, [authContext, entitlements]);

  const refreshPublicCatalog = useCallback(async (): Promise<StoreProduct[]> => {
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { products?: StoreProduct[] };
        if (Array.isArray(data.products)) {
          setProducts(data.products);
          return data.products;
        }
      }
    } catch {
      // ignore
    }
    return products;
  }, [products]);

  const routeSubmitFlow = useCallback(
    (ctx: ClientAuthContext) => {
      if (!ctx.user) {
        const redirectTarget = encodeURIComponent("/products?action=submit");
        router.push(
          `/sign-in?intent=submit-product&redirect=${redirectTarget}`
        );
        return;
      }
      if (ctx.isAdmin || ctx.isApprovedSeller) {
        setEditingProduct(null);
        setSubmitFormOpen(true);
        return;
      }
      setSellerOnboardingOpen(true);
    },
    [router]
  );

  async function handleSubmitProductClick() {
    if (checkingSubmitAccess) return;
    setCheckingSubmitAccess(true);
    try {
      const { auth } = await refreshAuthAndEntitlements();
      routeSubmitFlow(auth);
    } finally {
      setCheckingSubmitAccess(false);
    }
  }

  // Keep auth & entitlements synchronized if user signs in/out from global header
  useEffect(() => {
    const onAuthChange = () => {
      void (async () => {
        try {
          const accountRes = await fetch("/api/account", { cache: "no-store" });
          if (accountRes.ok) {
            const data = (await accountRes.json()) as {
              auth: ClientAuthContext;
              entitlements: Record<number, CustomerProductEntitlement>;
            };
            setAuthContext(data.auth);
            setEntitlements(data.entitlements ?? {});
          } else if (accountRes.status === 401) {
            setAuthContext({
              user: null,
              roles: [],
              isAdmin: false,
              isApprovedSeller: false,
              emailVerified: false,
              sellerProfile: null,
              unreadNotificationsCount: 0,
            });
            setEntitlements({});
            setCheckoutTarget(null);
          }
        } catch {
          // ignore
        }
      })();
    };
    window.addEventListener(AUTH_CHANGE_EVENT, onAuthChange);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, onAuthChange);
  }, []);

  // Automatically resume ?action=submit | submissions | admin workflows
  useEffect(() => {
    if (!actionParam) {
      handledActionRef.current = null;
      return;
    }
    if (handledActionRef.current === actionParam) return;
    if (
      actionParam !== "submit" &&
      actionParam !== "submissions" &&
      actionParam !== "admin"
    ) {
      return;
    }
    handledActionRef.current = actionParam;

    async function resumeActionWorkflow() {
      const res = await fetch("/api/auth/me", { cache: "no-store" }).catch(
        () => null
      );
      const freshCtx: ClientAuthContext =
        res && res.ok
          ? ((await res.json()) as ClientAuthContext)
          : initialAuthContext;
      setAuthContext(freshCtx);

      if (!freshCtx.user && actionParam === "submit") {
        routeSubmitFlow(freshCtx);
        return;
      }

      if (freshCtx.user) {
        if (actionParam === "admin" && freshCtx.isAdmin) {
          setAdminModerationOpen(true);
        } else if (
          actionParam === "submissions" &&
          (freshCtx.isApprovedSeller || freshCtx.isAdmin)
        ) {
          setSellerSubmissionsOpen(true);
        } else if (actionParam === "submit") {
          routeSubmitFlow(freshCtx);
        }
      }

      // Clean URL parameter AFTER async state updates (Next.js 16 rule)
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.delete("action");
        window.history.replaceState(null, "", `${url.pathname}${url.search}`);
      }
    }

    void resumeActionWorkflow();
  }, [actionParam, initialAuthContext, routeSubmitFlow]);

  // Automatically resume checkout after Sign In / Sign Up via ?app=<slug>&checkout=1
  useEffect(() => {
    if (checkoutParam !== "1" || !appParam) return;
    const resumeKey = `${appParam}:${checkoutParam}`;
    if (handledCheckoutRef.current === resumeKey) return;
    handledCheckoutRef.current = resumeKey;

    async function resumePurchaseWorkflow() {
      const [productsRes, accountRes] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }).catch(() => null),
        fetch("/api/account", { cache: "no-store" }).catch(() => null),
      ]);

      let freshProducts = initialProducts;
      if (productsRes && productsRes.ok) {
        const pData = (await productsRes.json()) as {
          products?: StoreProduct[];
        };
        if (Array.isArray(pData.products)) {
          freshProducts = pData.products;
          setProducts(freshProducts);
        }
      }

      const targetProduct =
        freshProducts.find((p) => p.slug === appParam) ?? null;

      if (!targetProduct || targetProduct.status !== "published") {
        setStatusNotice({
          title: "Selected product is unavailable",
          detail:
            "This product is no longer available for purchase. Explore our other available software below.",
        });
      } else if (!accountRes || accountRes.status === 401) {
        // Still unauthenticated -> redirect directly to sign-in with checkout return URL
        redirectToPurchaseSignIn(targetProduct.slug);
      } else if (accountRes.ok) {
        const acctData = (await accountRes.json()) as {
          auth: ClientAuthContext;
          entitlements: Record<number, CustomerProductEntitlement>;
        };
        const freshEntitlements = acctData.entitlements ?? {};
        setAuthContext(acctData.auth);
        setEntitlements(freshEntitlements);
        setSelectedSlug(targetProduct.slug);
        setPrevAppParam(targetProduct.slug);

        const ent = freshEntitlements[targetProduct.id] ?? null;

        if (isProductFree(targetProduct)) {
          setStatusNotice({
            title: `${targetProduct.name} is free to download`,
            detail: "No purchase is required—click Download to get started.",
          });
        } else if (
          ent?.state === "purchased" ||
          ent?.state === "update_available"
        ) {
          setStatusNotice({
            title: `You already have an active license for ${targetProduct.name}`,
            detail:
              "Your account is authorized to download this software immediately.",
          });
        } else if (ent?.state === "license_restricted") {
          setStatusNotice({
            title: `License restricted for ${targetProduct.name}`,
            detail:
              ent.license?.restrictionReason ||
              "Please review your license status or contact support.",
          });
        } else if (ent?.state === "payment_pending" && ent.latestOrder) {
          setCheckoutTarget({
            product: targetProduct,
            existingPendingOrder: ent.latestOrder,
          });
        } else if (ent?.state === "license_expired") {
          setCheckoutTarget({
            product: targetProduct,
            isRenewal: true,
          });
        } else {
          setCheckoutTarget({
            product: targetProduct,
          });
        }
      }

      // Clean checkout=1 AFTER async state updates (Next.js 16 rule)
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.delete("checkout");
        window.history.replaceState(null, "", `${url.pathname}${url.search}`);
      }
    }

    void resumePurchaseWorkflow();
  }, [appParam, checkoutParam, initialProducts]);

  const officialCount = useMemo(
    () => products.filter((p) => p.isOfficial).length,
    [products]
  );
  const thirdPartyCount = products.length - officialCount;

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = products.filter((product) => {
      if (sourceFilter === "official" && !product.isOfficial) return false;
      if (sourceFilter === "third_party" && product.isOfficial) return false;
      if (
        selectedCategory !== "All" &&
        product.category !== selectedCategory
      ) {
        return false;
      }

      if (!query) return true;

      const haystack = [
        product.name,
        product.publisher,
        product.category,
        product.platform,
        product.subtitle,
        product.description,
        product.licenseType,
        ...product.supportedOs,
        ...product.features,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });

    const sorted = [...matched];
    if (sortBy === "featured") {
      sorted.sort((a, b) => {
        if (a.isOfficial !== b.isOfficial) return a.isOfficial ? -1 : 1;
        if (a.isOfficial) return a.id - b.id;
        return b.id - a.id;
      });
    } else if (sortBy === "price-asc") {
      sorted.sort((a, b) => a.priceCentavos - b.priceCentavos);
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => b.priceCentavos - a.priceCentavos);
    } else if (sortBy === "newest") {
      sorted.sort((a, b) => b.id - a.id);
    } else if (sortBy === "downloads") {
      sorted.sort((a, b) => {
        if (b.downloadsCount !== a.downloadsCount) {
          return b.downloadsCount - a.downloadsCount;
        }
        if (a.isOfficial !== b.isOfficial) return a.isOfficial ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
    } else if (sortBy === "az") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }

    return sorted;
  }, [products, searchQuery, sourceFilter, selectedCategory, sortBy]);

  const activeProduct = useMemo(
    () =>
      selectedSlug
        ? products.find((p) => p.slug === selectedSlug) ?? null
        : null,
    [products, selectedSlug]
  );

  function getProductButtonState(product: StoreProduct): ProductButtonState {
    if (product.status !== "published") return "unavailable";
    const ent = entitlements[product.id];
    if (ent) return ent.state;
    if (isProductFree(product)) return "free";
    return authContext.user ? "eligible" : "unauthenticated";
  }

  function openProduct(slug: string) {
    setSelectedSlug(slug);
    setPrevAppParam(slug);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("app", slug);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }

  function closeProduct() {
    setSelectedSlug(null);
    setPrevAppParam(null);
    setCheckoutTarget(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("app");
      url.searchParams.delete("checkout");
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }

  function handleProductAction(
    product: StoreProduct,
    action: ProductDetailAction
  ) {
    const mode =
      action === "view_pending"
        ? "pending"
        : action === "renew"
          ? "renew"
          : action === "additional_license"
            ? "additional"
            : undefined;

    if (!authContext.user) {
      redirectToPurchaseSignIn(product.slug, mode);
      return;
    }

    const ent = entitlements[product.id] ?? null;

    if (
      action === "purchase" &&
      (ent?.state === "purchased" || ent?.state === "update_available") &&
      !ent.canPurchaseAdditional
    ) {
      openProduct(product.slug);
      return;
    }

    navigateToCheckout(product.slug, mode);
  }

  function handleOrderStateChanged(payload: {
    order: CustomerOrderSummary;
    license: CustomerLicenseSummary | null;
  }) {
    const { order, license } = payload;
    setEntitlements((prev) => {
      const existing = prev[order.productId];
      let nextState: ProductButtonState = existing?.state ?? "eligible";
      if (license) {
        if (license.status === "suspended" || license.status === "revoked") {
          nextState = "license_restricted";
        } else if (license.status === "expired") {
          nextState = "license_expired";
        } else if (license.updateAvailable) {
          nextState = "update_available";
        } else {
          nextState = "purchased";
        }
      } else if (order.status === "pending") {
        nextState = "payment_pending";
      } else if (
        order.status === "failed" ||
        order.status === "cancelled" ||
        order.status === "expired"
      ) {
        nextState = "payment_failed";
      }

      const prod = products.find((p) => p.id === order.productId);
      const canPurchaseAdditional =
        Boolean(prod?.supportsMultipleLicenses) &&
        (nextState === "purchased" || nextState === "update_available");

      return {
        ...prev,
        [order.productId]: {
          productId: order.productId,
          state: nextState,
          license: license ?? existing?.license ?? null,
          latestOrder: order,
          canPurchaseAdditional,
        },
      };
    });

    void refreshAuthAndEntitlements();
  }

  function handleProductSaved(
    saved: StoreProduct,
    mode: "draft" | "submit" | "publish"
  ) {
    setSubmitFormOpen(false);
    setEditingProduct(null);

    if (saved.status === "published") {
      setProducts((prev) => [
        saved,
        ...prev.filter((item) => item.id !== saved.id),
      ]);
      setStatusNotice({
        title: `${saved.name} is now published`,
        detail:
          "Official VisualSec product is live in the Product Store.",
        actionLabel: "View Listing",
        onAction: () => openProduct(saved.slug),
      });
      return;
    }

    if (mode === "draft") {
      setStatusNotice({
        title: `${saved.name} saved as draft`,
        detail:
          "Drafts are private until submitted and approved. You can finish editing anytime.",
        actionLabel: authContext.isAdmin
          ? "Open Admin Review"
          : "My Submissions",
        onAction: () =>
          authContext.isAdmin
            ? setAdminModerationOpen(true)
            : setSellerSubmissionsOpen(true),
      });
    } else {
      setStatusNotice({
        title: `${saved.name} submitted for review`,
        detail:
          "Your product and any uploaded software package are quarantined for security and administrative review before public listing.",
        actionLabel: "Track Submission",
        onAction: () => setSellerSubmissionsOpen(true),
      });
    }
  }

  function handleDownloadStarted(productId: number) {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === productId
          ? { ...item, downloadsCount: item.downloadsCount + 1 }
          : item
      )
    );
    // Refresh entitlements shortly so an "update_available" badge updates to "purchased"
    if (authContext.user) {
      window.setTimeout(() => {
        void refreshAuthAndEntitlements();
      }, 900);
    }
  }

  function resetFilters() {
    setSearchQuery("");
    setSourceFilter("all");
    setSelectedCategory("All");
    setSortBy("featured");
  }

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    sourceFilter !== "all" ||
    selectedCategory !== "All";

  const showTwoSectionShowcase = !hasActiveFilters && sortBy === "featured";

  const spotlightProducts = useMemo(
    () => filteredProducts,
    [filteredProducts]
  );

  const safeSpotlightIndex =
    spotlightProducts.length > 0
      ? spotlightIndex % spotlightProducts.length
      : 0;
  const activeSpotlight = spotlightProducts[safeSpotlightIndex] ?? null;
  const sideSpotlightProducts = useMemo(() => {
    if (spotlightProducts.length <= 1) return [];
    const others = spotlightProducts.filter(
      (_, idx) => idx !== safeSpotlightIndex
    );
    return others.slice(0, 3);
  }, [spotlightProducts, safeSpotlightIndex]);

  const officialPanelProducts = useMemo(
    () => filteredProducts.filter((product) => product.isOfficial),
    [filteredProducts]
  );

  const thirdPartyPanelProducts = useMemo(
    () => filteredProducts.filter((product) => !product.isOfficial),
    [filteredProducts]
  );

  const hasThirdPartyPanelItems = thirdPartyPanelProducts.length > 0;
  const rightPanelProducts = useMemo(() => {
    if (hasThirdPartyPanelItems) {
      return thirdPartyPanelProducts;
    }
    return [...filteredProducts].sort(
      (a, b) => b.downloadsCount - a.downloadsCount || b.id - a.id
    );
  }, [filteredProducts, hasThirdPartyPanelItems, thirdPartyPanelProducts]);

  const PANEL_PAGE_SIZE = 4;
  const leftPanelTotalPages = Math.max(
    1,
    Math.ceil(officialPanelProducts.length / PANEL_PAGE_SIZE)
  );
  const rightPanelTotalPages = Math.max(
    1,
    Math.ceil(rightPanelProducts.length / PANEL_PAGE_SIZE)
  );
  const safeLeftPanelPage = Math.min(leftPanelPage, leftPanelTotalPages - 1);
  const safeRightPanelPage = Math.min(rightPanelPage, rightPanelTotalPages - 1);

  const visibleLeftPanelProducts = officialPanelProducts.slice(
    safeLeftPanelPage * PANEL_PAGE_SIZE,
    (safeLeftPanelPage + 1) * PANEL_PAGE_SIZE
  );
  const visibleRightPanelProducts = rightPanelProducts.slice(
    safeRightPanelPage * PANEL_PAGE_SIZE,
    (safeRightPanelPage + 1) * PANEL_PAGE_SIZE
  );

  function renderCardPrice(
    product: StoreProduct,
    buttonState: ProductButtonState,
    size: "sm" | "md" | "lg" = "md"
  ) {
    const isFree = isProductFree(product);
    const isOwned =
      buttonState === "purchased" || buttonState === "update_available";
    const formattedPrice = formatPrice(
      product.priceCentavos,
      product.currency,
      product.pricingModel
    );
    const billingLabel = formatShortBillingLabel(
      product.billingInterval,
      isFree
    );

    const priceSizeClass =
      size === "lg"
        ? "text-[18px] leading-5"
        : size === "sm"
          ? "text-[14px] leading-4"
          : "text-[15px] leading-5";

    return (
      <div className="flex shrink-0 flex-col items-end text-right">
        <span
          className={`${priceSizeClass} font-bold tracking-[-0.02em] tabular-nums ${
            isFree || isOwned ? "text-[#0d6b4b]" : "text-[#333333]"
          }`}
        >
          {isFree ? "Free" : isOwned ? "Licensed" : formattedPrice}
        </span>
        <span
          className={`mt-1 text-[11px] font-medium leading-none ${
            buttonState === "update_available"
              ? "text-[#0d6b4b]"
              : "text-[#64748b]"
          }`}
        >
          {isFree
            ? "No license required"
            : buttonState === "update_available"
              ? `v${product.version} update`
              : isOwned
                ? "Active license"
                : billingLabel}
        </span>
      </div>
    );
  }

  function renderCompactStoreItem(product: StoreProduct, index: number) {
    const buttonState = getProductButtonState(product);
    const rating = getProductRating(product);
    const sizeLabel = getProductSizeLabel(product);
    const publisherLabel = product.isOfficial ? "VisualSec" : product.publisher;

    return (
      <article key={`${product.id}-${index}`} className="py-1.5 first:pt-0 last:pb-0">
        <button
          type="button"
          onClick={() => openProduct(product.slug)}
          aria-label={`View details for ${product.name}`}
          className="group flex w-full cursor-pointer items-center gap-4 rounded-md px-2.5 py-2.5 text-left transition-colors hover:bg-[#f7fafd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
        >
          {/* Crisp Rounded Square Icon */}
          <div className="relative size-[54px] shrink-0 overflow-hidden rounded border border-black/[0.08] bg-[#EEF4FD]">
            <ProductIcon
              name={product.name}
              category={product.category}
              iconUrl={product.iconUrl || product.coverImageUrl}
              variant="tile"
              priority={index < 4}
            />
          </div>

          {/* Clean Scannable Metadata */}
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[15px] font-semibold leading-[21px] tracking-[-0.015em] text-[#333333] transition-colors group-hover:text-[#0064e0]">
              {product.name}
            </h3>

            <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] font-medium leading-[18px] text-[#526477]">
              <span className="inline-flex min-w-0 items-center gap-1">
                <span className="truncate">{publisherLabel}</span>
                {product.isOfficial ? (
                  <svg
                    className="size-3.5 shrink-0 text-[#0064e0]"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-label="Official VisualSec product"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.403 12.652a3 3 0 0 0 0-5.304 3 3 0 0 0-3.75-3.751 3 3 0 0 0-5.305 0 3 3 0 0 0-3.751 3.75 3 3 0 0 0 0 5.305 3 3 0 0 0 3.75 3.751 3 3 0 0 0 5.305 0 3 3 0 0 0 3.751-3.75Zm-2.546-4.46a.75.75 0 0 0-1.214-.883l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : null}
              </span>
              <span aria-hidden="true" className="text-black/25">
                &middot;
              </span>
              <span className="truncate">{product.category}</span>
            </p>

            <div className="mt-1 flex items-center gap-2 text-[12px] font-medium leading-[17px] text-[#526477]">
              <span className="inline-flex items-center gap-0.5 font-semibold text-[#333333] tabular-nums">
                {rating}
                <svg
                  className="size-3 text-[#f59e0b]"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              <span aria-hidden="true" className="text-black/25">
                &middot;
              </span>
              <span className="tabular-nums">{sizeLabel}</span>
            </div>
          </div>

          {/* Right-Aligned Price */}
          {renderCardPrice(product, buttonState, "sm")}
        </button>
      </article>
    );
  }

  function renderAllSoftwareCard(product: StoreProduct, index: number) {
    const buttonState = getProductButtonState(product);
    const rating = getProductRating(product);
    const sizeLabel = getProductSizeLabel(product);
    const publisherLabel = product.isOfficial ? "VisualSec" : product.publisher;

    return (
      <article key={`all-${product.id}-${index}`} className="flex">
        <button
          type="button"
          onClick={() => openProduct(product.slug)}
          aria-label={`View details for ${product.name}`}
          className="group flex w-full cursor-pointer flex-col justify-between rounded-md border border-black/10 bg-white p-5 text-left transition-all duration-150 hover:border-[#0064e0]/50 hover:shadow-[0_6px_20px_-8px_rgba(0,35,75,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] sm:p-6"
        >
          {/* Top Row: Icon + Title + Publisher + Category */}
          <div className="flex w-full items-start gap-4">
            <div className="relative size-[60px] shrink-0 overflow-hidden rounded border border-black/[0.08] bg-[#EEF4FD]">
              <ProductIcon
                name={product.name}
                category={product.category}
                iconUrl={product.iconUrl || product.coverImageUrl}
                variant="tile"
                priority={index < 6}
              />
            </div>

            <div className="min-w-0 flex-1 pt-0.5">
              <h3 className="truncate text-[16px] font-semibold leading-[22px] tracking-[-0.015em] text-[#333333] transition-colors group-hover:text-[#0064e0]">
                {product.name}
              </h3>

              <p className="mt-1 flex items-center gap-1 text-[13px] font-medium leading-[18px] text-[#526477]">
                <span className="truncate">{publisherLabel}</span>
                {product.isOfficial ? (
                  <svg
                    className="size-3.5 shrink-0 text-[#0064e0]"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-label="Official VisualSec product"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.403 12.652a3 3 0 0 0 0-5.304 3 3 0 0 0-3.75-3.751 3 3 0 0 0-5.305 0 3 3 0 0 0-3.751 3.75 3 3 0 0 0 0 5.305 3 3 0 0 0 3.75 3.751 3 3 0 0 0 5.305 0 3 3 0 0 0 3.751-3.75Zm-2.546-4.46a.75.75 0 0 0-1.214-.883l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : null}
              </p>

              <p className="mt-1 truncate text-xs font-medium text-[#526477]">
                {product.category}
              </p>
            </div>
          </div>

          {/* Single Clean Footer: Metadata Left + Price Right */}
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/[0.07] pt-3.5">
            <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-[#526477]">
              <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#333333] tabular-nums">
                {rating}
                <svg
                  className="size-3.5 text-[#f59e0b]"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              <span aria-hidden="true" className="text-black/20">
                &middot;
              </span>
              <span className="shrink-0 tabular-nums">{sizeLabel}</span>
              <span aria-hidden="true" className="hidden text-black/20 sm:inline">
                &middot;
              </span>
              <span className="hidden truncate sm:inline">{product.platform}</span>
            </div>

            {renderCardPrice(product, buttonState, "md")}
          </div>
        </button>
      </article>
    );
  }

  const clearNotificationsCount = useCallback(() => {
    setAuthContext((prev) => ({ ...prev, unreadNotificationsCount: 0 }));
  }, []);

  return (
    <div>
      {/* Zocdoc-Inspired #d6e5f3 Top Hero Band with Editorial Illustration & Segmented Search Bar */}
      <header
        className="relative w-full overflow-hidden bg-[#d6e5f3] pb-10 pt-10 lg:pb-12 lg:pt-14"
        aria-labelledby="store-hero-heading"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            {/* Left-Aligned Heading & Subheading */}
            <div className="max-w-[660px] text-left">
              <h1
                id="store-hero-heading"
                className="text-[26px] font-semibold leading-[34px] tracking-[-0.02em] text-[#333333] md:text-[32px] md:leading-[42px] [text-wrap:balance]"
              >
                Explore Software &amp; Solutions
              </h1>
              <p
                className="mt-2 max-w-[600px] text-sm font-medium leading-6 text-[#333333]/80 sm:text-base sm:leading-[26px]"
              >
                Browse official VisualSec platforms and verified third-party software built for modern ISPs, networks, and enterprises.
              </p>
            </div>

            {/* Editorial Outlined Flat Vector Illustration (Zocdoc-style top-right graphic) */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden select-none lg:-mb-6 lg:block lg:shrink-0"
            >
              <svg
                width="320"
                height="136"
                viewBox="0 0 320 136"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Left browser/app window card */}
                <g transform="rotate(-5 112 72)">
                  <rect
                    x="44"
                    y="28"
                    width="136"
                    height="90"
                    rx="10"
                    fill="#FFFFFF"
                    stroke="#333333"
                    strokeWidth="2"
                  />
                  <line
                    x1="44"
                    y1="48"
                    x2="180"
                    y2="48"
                    stroke="#333333"
                    strokeWidth="1.75"
                  />
                  <circle cx="58" cy="38" r="3" fill="#0064e0" />
                  <circle cx="69" cy="38" r="3" fill="#94c3ff" />
                  <circle cx="80" cy="38" r="3" fill="#d6e5f3" stroke="#333333" strokeWidth="1" />
                  {/* Software shield badge inside window */}
                  <rect
                    x="58"
                    y="60"
                    width="40"
                    height="40"
                    rx="8"
                    fill="#EEF4FD"
                    stroke="#333333"
                    strokeWidth="1.75"
                  />
                  <path
                    d="M78 68 68 72v7c0 6 4.2 10.5 10 12.5 5.8-2 10-6.5 10-12.5v-7l-10-4Z"
                    fill="#0064e0"
                    stroke="#333333"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="m74 80 2.8 2.8 5.4-5.6"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Abstract text lines */}
                  <rect x="108" y="64" width="54" height="7" rx="3.5" fill="#333333" />
                  <rect x="108" y="77" width="42" height="5" rx="2.5" fill="#94c3ff" />
                  <rect x="108" y="88" width="48" height="10" rx="5" fill="#0064e0" />
                </g>

                {/* Right floating verified package card */}
                <g transform="rotate(6 236 68)">
                  <rect
                    x="194"
                    y="24"
                    width="96"
                    height="78"
                    rx="10"
                    fill="#EEF4FD"
                    stroke="#333333"
                    strokeWidth="2"
                  />
                  <rect
                    x="208"
                    y="38"
                    width="68"
                    height="28"
                    rx="6"
                    fill="#FFFFFF"
                    stroke="#333333"
                    strokeWidth="1.75"
                  />
                  <path
                    d="M242 45v14m-5-5 5 5 5-5"
                    stroke="#0064e0"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <rect x="216" y="76" width="52" height="8" rx="4" fill="#0064e0" stroke="#333333" strokeWidth="1.5" />
                </g>

                {/* Hand-drawn motion accent lines */}
                <path
                  d="M298 46 308 40M302 58h11M297 70l9 5"
                  stroke="#333333"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M24 60 15 55M20 72H10"
                  stroke="#333333"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          {/* Zocdoc-Style White Segmented Search & Filter Bar */}
          <section
            aria-label="Store search and filters"
            className="relative z-10 mt-6 rounded-md bg-white p-2 shadow-[0_2px_12px_rgba(0,35,75,0.08)] sm:p-2.5"
          >
            <div className="flex flex-col lg:flex-row lg:items-stretch">
              {/* Segment 1: Search */}
              <div className="relative flex flex-1 flex-col justify-center border-b border-black/10 px-3.5 py-2 lg:border-b-0 lg:border-r">
                <label
                  htmlFor="store-search-input"
                  className="block text-[11px] font-semibold leading-4 text-[#526477]"
                >
                  Search
                </label>
                <div className="relative mt-0.5 flex h-6 items-center">
                  <input
                    id="store-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Apps, publishers, platforms, or features"
                    className="h-6 w-full bg-transparent pr-7 text-sm font-medium leading-6 text-[#333333] placeholder:text-[#333333]/45 focus:outline-none"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-0 inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-[#333333]/60 hover:bg-black/5 hover:text-[#333333]"
                    >
                      <svg
                        className="size-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M18 6 6 18M6 6l12 12" />
                      </svg>
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Segment 2: Category */}
              <div className="flex flex-col justify-center border-b border-black/10 px-3.5 py-2 lg:w-[235px] lg:border-b-0 lg:border-r">
                <label
                  htmlFor="store-category-select"
                  className="block text-[11px] font-semibold leading-4 text-[#526477]"
                >
                  Category
                </label>
                <select
                  id="store-category-select"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="mt-0.5 h-6 w-full cursor-pointer bg-transparent text-sm font-medium leading-6 text-[#333333] focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {STORE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Segment 3: Publisher Source */}
              <div className="flex flex-col justify-center border-b border-black/10 px-3.5 py-2 lg:w-[225px] lg:border-b-0 lg:border-r">
                <label
                  htmlFor="store-source-select"
                  className="block text-[11px] font-semibold leading-4 text-[#526477]"
                >
                  Publisher
                </label>
                <select
                  id="store-source-select"
                  value={sourceFilter}
                  onChange={(e) =>
                    setSourceFilter(
                      e.target.value as "all" | "official" | "third_party"
                    )
                  }
                  className="mt-0.5 h-6 w-full cursor-pointer bg-transparent text-sm font-medium leading-6 text-[#333333] focus:outline-none"
                >
                  <option value="all">All ({products.length})</option>
                  <option value="official">Official ({officialCount})</option>
                  <option value="third_party">
                    Third-Party ({thirdPartyCount})
                  </option>
                </select>
              </div>

              {/* Segment 4: Sort */}
              <div className="flex flex-col justify-center px-3.5 py-2 lg:w-[215px]">
                <label
                  htmlFor="store-sort"
                  className="block text-[11px] font-semibold leading-4 text-[#526477]"
                >
                  Sort by
                </label>
                <select
                  id="store-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="mt-0.5 h-6 w-full cursor-pointer bg-transparent text-sm font-medium leading-6 text-[#333333] focus:outline-none"
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="newest">Newest</option>
                  <option value="downloads">Most Downloaded</option>
                  <option value="az">A–Z</option>
                </select>
              </div>
            </div>
          </section>

          {/* Secondary Role Actions & Quick Category Pills */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div
              aria-label="Quick category filters"
              className="flex flex-wrap items-center gap-2"
            >
              {["All", ...STORE_CATEGORIES].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[#0064e0] bg-[#0064e0] text-white"
                        : "border-black/10 bg-white/75 text-[#333333] hover:border-[#333333] hover:bg-white"
                    }`}
                  >
                    {cat === "All" ? "All Categories" : cat}
                  </button>
                );
              })}
            </div>

            {authContext.isAdmin || authContext.isApprovedSeller ? (
              <div className="flex flex-wrap items-center gap-2">
                {authContext.isApprovedSeller && !authContext.isAdmin ? (
                  <button
                    type="button"
                    onClick={() => setSellerSubmissionsOpen(true)}
                    className="relative inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded border border-[#333333]/25 bg-white/90 px-3.5 text-xs font-semibold text-[#333333] transition-colors hover:border-[#333333] hover:bg-white"
                  >
                    My Submissions
                    {authContext.unreadNotificationsCount > 0 ? (
                      <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {authContext.unreadNotificationsCount}
                      </span>
                    ) : null}
                  </button>
                ) : null}

                {authContext.isAdmin ? (
                  <button
                    type="button"
                    onClick={() => setAdminModerationOpen(true)}
                    className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded border border-[#333333]/25 bg-white/90 px-3.5 text-xs font-semibold text-[#333333] transition-colors hover:border-[#333333] hover:bg-white"
                  >
                    <svg
                      className="size-3.5 text-[#0064e0]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                    Admin Review
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* Crisp White Store Catalog Section */}
      <div className="w-full bg-white py-10 md:py-14 lg:py-16">
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          {/* Status Notice Banner */}
          {statusNotice ? (
            <div
              role="status"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#b9d7ee] bg-[#EEF4FD] px-4 py-3.5 sm:px-5"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#0064e0] text-white">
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
                  <p className="text-sm font-semibold text-[#333333]">
                    {statusNotice.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-[#526477]">
                    {statusNotice.detail}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {statusNotice.actionLabel && statusNotice.onAction ? (
                  <button
                    type="button"
                    onClick={statusNotice.onAction}
                    className="cursor-pointer rounded bg-[#0064e0] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0052b8]"
                  >
                    {statusNotice.actionLabel}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setStatusNotice(null)}
                  aria-label="Dismiss notification"
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg text-[#526477] hover:bg-black/5 hover:text-[#333333]"
                >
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
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          ) : null}

          {/* Results Header (Shown when filtering/sorting) */}
          {!showTwoSectionShowcase ? (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#526477]">
                Showing{" "}
                <span className="text-[#333333]">{filteredProducts.length}</span>{" "}
                {filteredProducts.length === 1 ? "product" : "products"}
                {selectedCategory !== "All" ? ` in ${selectedCategory}` : ""}
              </p>

              {hasActiveFilters || sortBy !== "featured" ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cursor-pointer text-sm font-semibold text-[#0064e0] underline underline-offset-4 hover:text-[#0052b8]"
                >
                  Reset filters
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Published Product Catalog */}
          {filteredProducts.length > 0 ? (
            showTwoSectionShowcase ? (
              <div className="space-y-16 lg:space-y-20">
                {/* SECTION 1: Featured Software (Clean, Light Zocdoc Editorial Spotlight) */}
                {activeSpotlight ? (
                  <section aria-labelledby="featured-software-heading">
                    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2
                          id="featured-software-heading"
                          className="text-[22px] font-semibold leading-7 tracking-[-0.02em] text-[#333333] sm:text-[26px] sm:leading-8"
                        >
                          Featured Software
                        </h2>
                        <p className="mt-1.5 text-sm leading-6 text-[#526477] sm:text-[15px]">
                          Highlighted platforms built for reliable ISP, network, and enterprise operations.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
                      {/* Left Primary Editorial Spotlight Card */}
                      <div className="flex flex-col lg:col-span-7">
                        {(() => {
                          const spotlightIsFree =
                            isProductFree(activeSpotlight);
                          const spotlightState =
                            getProductButtonState(activeSpotlight);
                          const spotlightRating =
                            getProductRating(activeSpotlight);
                          const spotlightSize =
                            getProductSizeLabel(activeSpotlight);
                          const spotlightPrice = formatPrice(
                            activeSpotlight.priceCentavos,
                            activeSpotlight.currency,
                            activeSpotlight.pricingModel
                          );
                          const spotlightPublisher = activeSpotlight.isOfficial
                            ? "VisualSec"
                            : activeSpotlight.publisher;

                          return (
                            <div className="group flex flex-1 flex-col overflow-hidden rounded-md border border-black/10 bg-white transition-colors hover:border-[#0064e0]/40">
                              {/* Upper Clean Framed Visual */}
                              <div className="relative h-[220px] w-full overflow-hidden bg-[#EEF4FD] sm:h-[250px] lg:h-auto lg:min-h-[272px] lg:flex-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openProduct(activeSpotlight.slug)
                                  }
                                  aria-label={`View details for ${activeSpotlight.name}`}
                                  className="relative block size-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0064e0]"
                                >
                                  <ProductIcon
                                    name={activeSpotlight.name}
                                    category={activeSpotlight.category}
                                    iconUrl={
                                      activeSpotlight.coverImageUrl ||
                                      activeSpotlight.iconUrl
                                    }
                                    variant="tile"
                                    sizes="(min-width: 1280px) 840px, (min-width: 1024px) 60vw, 100vw"
                                    priority
                                  />
                                </button>

                                {activeSpotlight.isOfficial ? (
                                  <span className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-1.5 rounded border border-black/10 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#333333] backdrop-blur-xs">
                                    <svg
                                      className="size-3.5 text-[#0064e0]"
                                      viewBox="0 0 20 20"
                                      fill="currentColor"
                                      aria-hidden="true"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        d="M16.403 12.652a3 3 0 0 0 0-5.304 3 3 0 0 0-3.75-3.751 3 3 0 0 0-5.305 0 3 3 0 0 0-3.751 3.75 3 3 0 0 0 0 5.305 3 3 0 0 0 3.75 3.751 3 3 0 0 0 5.305 0 3 3 0 0 0 3.751-3.75Zm-2.546-4.46a.75.75 0 0 0-1.214-.883l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                                        clipRule="evenodd"
                                      />
                                    </svg>
                                    Official Product
                                  </span>
                                ) : null}

                                {/* Crisp Light Carousel Arrows */}
                                {spotlightProducts.length > 1 ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSpotlightIndex(
                                          (prev) =>
                                            (prev -
                                              1 +
                                              spotlightProducts.length) %
                                            spotlightProducts.length
                                        )
                                      }
                                      aria-label="Previous featured software"
                                      className="absolute left-3 top-1/2 z-10 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded border border-black/10 bg-white/95 text-[#333333] shadow-xs transition-colors hover:border-[#0064e0] hover:text-[#0064e0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                                    >
                                      <svg
                                        className="size-4"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                      >
                                        <path d="m15 18-6-6 6-6" />
                                      </svg>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSpotlightIndex(
                                          (prev) =>
                                            (prev + 1) %
                                            spotlightProducts.length
                                        )
                                      }
                                      aria-label="Next featured software"
                                      className="absolute right-3 top-1/2 z-10 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded border border-black/10 bg-white/95 text-[#333333] shadow-xs transition-colors hover:border-[#0064e0] hover:text-[#0064e0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                                    >
                                      <svg
                                        className="size-4"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                      >
                                        <path d="m9 18 6-6-6-6" />
                                      </svg>
                                    </button>
                                  </>
                                ) : null}
                              </div>

                              {/* Compact Light Body */}
                              <div className="p-5 sm:p-6">
                                <div className="flex items-start justify-between gap-4">
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#0064e0]">
                                      {activeSpotlight.category}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openProduct(activeSpotlight.slug)
                                      }
                                      className="mt-1 cursor-pointer text-left focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                                    >
                                      <h3 className="text-lg font-semibold leading-snug tracking-[-0.02em] text-[#333333] transition-colors group-hover:text-[#0064e0] sm:text-xl">
                                        {activeSpotlight.name}
                                      </h3>
                                    </button>
                                  </div>

                                  <div className="shrink-0 pt-0.5">
                                    {renderCardPrice(
                                      activeSpotlight,
                                      spotlightState,
                                      "lg"
                                    )}
                                  </div>
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#526477] sm:text-[13px]">
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#333333]">
                                    {spotlightPublisher}
                                    {activeSpotlight.isOfficial ? (
                                      <svg
                                        className="size-3.5 text-[#0064e0]"
                                        viewBox="0 0 20 20"
                                        fill="currentColor"
                                        aria-hidden="true"
                                      >
                                        <path
                                          fillRule="evenodd"
                                          d="M16.403 12.652a3 3 0 0 0 0-5.304 3 3 0 0 0-3.75-3.751 3 3 0 0 0-5.305 0 3 3 0 0 0-3.751 3.75 3 3 0 0 0 0 5.305 3 3 0 0 0 3.75 3.751 3 3 0 0 0 5.305 0 3 3 0 0 0 3.751-3.75Zm-2.546-4.46a.75.75 0 0 0-1.214-.883l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                                          clipRule="evenodd"
                                        />
                                      </svg>
                                    ) : null}
                                  </span>
                                  <span aria-hidden="true" className="text-black/25">
                                    &middot;
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#333333] tabular-nums">
                                    {spotlightRating}
                                    <svg
                                      className="size-3.5 text-[#f59e0b]"
                                      viewBox="0 0 20 20"
                                      fill="currentColor"
                                      aria-hidden="true"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z"
                                        clipRule="evenodd"
                                      />
                                    </svg>
                                  </span>
                                  <span aria-hidden="true" className="text-black/25">
                                    &middot;
                                  </span>
                                  <span className="tabular-nums">
                                    {spotlightSize}
                                  </span>
                                  <span aria-hidden="true" className="text-black/25">
                                    &middot;
                                  </span>
                                  <span>{activeSpotlight.platform}</span>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Right Column: 3 Compact Light Highlight Cards */}
                      <div className="flex flex-col gap-3.5 lg:col-span-5">
                        {sideSpotlightProducts.map((item) => {
                          const itemIsFree = isProductFree(item);
                          const itemState = getProductButtonState(item);
                          const itemPrice = formatPrice(
                            item.priceCentavos,
                            item.currency,
                            item.pricingModel
                          );
                          const itemRating = getProductRating(item);
                          const itemSize = getProductSizeLabel(item);
                          const itemPublisher = item.isOfficial
                            ? "VisualSec"
                            : item.publisher;

                          return (
                            <article key={item.id} className="flex flex-1">
                              <button
                                type="button"
                                onClick={() => openProduct(item.slug)}
                                className="group flex w-full cursor-pointer items-center gap-4 rounded-md border border-black/10 bg-white p-4 text-left transition-all duration-150 hover:border-[#0064e0]/50 hover:shadow-[0_6px_20px_-8px_rgba(0,35,75,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                              >
                                <div className="relative size-[58px] shrink-0 overflow-hidden rounded border border-black/[0.08] bg-[#EEF4FD]">
                                  <ProductIcon
                                    name={item.name}
                                    category={item.category}
                                    iconUrl={item.iconUrl || item.coverImageUrl}
                                    variant="tile"
                                    priority
                                  />
                                </div>

                                <div className="min-w-0 flex-1">
                                  <h3 className="truncate text-[15.5px] font-semibold leading-[22px] tracking-[-0.015em] text-[#333333] transition-colors group-hover:text-[#0064e0]">
                                    {item.name}
                                  </h3>
                                  <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[#526477]">
                                    <span className="inline-flex min-w-0 items-center gap-1">
                                      <span className="truncate">
                                        {itemPublisher}
                                      </span>
                                      {item.isOfficial ? (
                                        <svg
                                          className="size-3.5 shrink-0 text-[#0064e0]"
                                          viewBox="0 0 20 20"
                                          fill="currentColor"
                                          aria-hidden="true"
                                        >
                                          <path
                                            fillRule="evenodd"
                                            d="M16.403 12.652a3 3 0 0 0 0-5.304 3 3 0 0 0-3.75-3.751 3 3 0 0 0-5.305 0 3 3 0 0 0-3.751 3.75 3 3 0 0 0 0 5.305 3 3 0 0 0 3.75 3.751 3 3 0 0 0 5.305 0 3 3 0 0 0 3.751-3.75Zm-2.546-4.46a.75.75 0 0 0-1.214-.883l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                                            clipRule="evenodd"
                                          />
                                        </svg>
                                      ) : null}
                                    </span>
                                    <span aria-hidden="true" className="text-black/25">
                                      &middot;
                                    </span>
                                    <span className="truncate">
                                      {item.category}
                                    </span>
                                  </p>
                                  <div className="mt-1.5 flex items-center gap-2 text-xs font-medium text-[#526477]">
                                    <span className="inline-flex items-center gap-0.5 font-semibold text-[#333333] tabular-nums">
                                      {itemRating}
                                      <svg
                                        className="size-3 text-[#f59e0b]"
                                        viewBox="0 0 20 20"
                                        fill="currentColor"
                                        aria-hidden="true"
                                      >
                                        <path
                                          fillRule="evenodd"
                                          d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z"
                                          clipRule="evenodd"
                                        />
                                      </svg>
                                    </span>
                                    <span aria-hidden="true" className="text-black/25">
                                      &middot;
                                    </span>
                                    <span className="tabular-nums">
                                      {itemSize}
                                    </span>
                                  </div>
                                </div>

                                {renderCardPrice(item, itemState, "sm")}
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    </div>

                    {/* Clean Pagination Dots (Below the aligned card grid, centered under the primary card) */}
                    {spotlightProducts.length > 1 ? (
                      <div className="mt-3.5 grid grid-cols-1 lg:grid-cols-12">
                        <div
                          className="flex items-center justify-center gap-1.5 lg:col-span-7"
                          role="tablist"
                          aria-label="Featured software slides"
                        >
                          {spotlightProducts.map((item, idx) => (
                            <button
                              key={item.id}
                              type="button"
                              role="tab"
                              aria-selected={idx === safeSpotlightIndex}
                              aria-label={`Show ${item.name}`}
                              onClick={() => setSpotlightIndex(idx)}
                              className={`h-1.5 cursor-pointer rounded-full transition-all ${
                                idx === safeSpotlightIndex
                                  ? "w-5 bg-[#0064e0]"
                                  : "w-1.5 bg-black/20 hover:bg-black/40"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </section>
                ) : null}

                {/* SECTION 2: Curated Collections (Clean, Uncrowded Dual Directory Panels) */}
                <section
                  aria-label="Curated software collections"
                  className="grid grid-cols-1 gap-6 lg:grid-cols-2"
                >
                  {/* Left Panel: Official VisualSec Software */}
                  <div className="rounded-md border border-black/10 bg-white p-6 sm:p-7">
                    <div className="mb-4 flex items-start justify-between gap-3 border-b border-black/[0.08] pb-4">
                      <div>
                        <button
                          type="button"
                          onClick={() => setSourceFilter("official")}
                          className="group inline-flex cursor-pointer items-center gap-1.5 text-left focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                        >
                          <h2 className="text-[19px] font-semibold leading-6 tracking-[-0.015em] text-[#333333] transition-colors group-hover:text-[#0064e0]">
                            Official VisualSec Software
                          </h2>
                          <svg
                            className="size-4 text-[#0064e0] transition-transform group-hover:translate-x-0.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m9 18 6-6-6-6" />
                          </svg>
                        </button>
                        <p className="mt-1 text-xs font-medium text-[#526477]">
                          First-party platforms engineered and maintained by VisualSec.
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safeLeftPanelPage === 0}
                          onClick={() =>
                            setLeftPanelPage((p) => Math.max(0, p - 1))
                          }
                          aria-label="Previous official software page"
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded border border-black/10 bg-white text-[#333333] transition-colors hover:border-[#0064e0] hover:text-[#0064e0] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <svg
                            className="size-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m15 18-6-6 6-6" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          disabled={
                            safeLeftPanelPage >= leftPanelTotalPages - 1
                          }
                          onClick={() =>
                            setLeftPanelPage((p) =>
                              Math.min(leftPanelTotalPages - 1, p + 1)
                            )
                          }
                          aria-label="Next official software page"
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded border border-black/10 bg-white text-[#333333] transition-colors hover:border-[#0064e0] hover:text-[#0064e0] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <svg
                            className="size-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m9 18 6-6-6-6" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-black/[0.07]">
                      {visibleLeftPanelProducts.map((product, idx) =>
                        renderCompactStoreItem(product, idx)
                      )}
                    </div>
                  </div>

                  {/* Right Panel: Third-Party & Partner Software (or Popular & Top-Rated Software) */}
                  <div className="rounded-md border border-black/10 bg-white p-6 sm:p-7">
                    <div className="mb-4 flex items-start justify-between gap-3 border-b border-black/[0.08] pb-4">
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            hasThirdPartyPanelItems
                              ? setSourceFilter("third_party")
                              : setSortBy("downloads")
                          }
                          className="group inline-flex cursor-pointer items-center gap-1.5 text-left focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                        >
                          <h2 className="text-[19px] font-semibold leading-6 tracking-[-0.015em] text-[#333333] transition-colors group-hover:text-[#0064e0]">
                            {hasThirdPartyPanelItems
                              ? "Third-Party & Partner Software"
                              : "Popular & Top-Rated Software"}
                          </h2>
                          <svg
                            className="size-4 text-[#0064e0] transition-transform group-hover:translate-x-0.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m9 18 6-6-6-6" />
                          </svg>
                        </button>
                        <p className="mt-1 text-xs font-medium text-[#526477]">
                          {hasThirdPartyPanelItems
                            ? "Verified applications published by independent developers."
                            : "Most downloaded and highest-rated solutions across the store."}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safeRightPanelPage === 0}
                          onClick={() =>
                            setRightPanelPage((p) => Math.max(0, p - 1))
                          }
                          aria-label="Previous software page"
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded border border-black/10 bg-white text-[#333333] transition-colors hover:border-[#0064e0] hover:text-[#0064e0] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <svg
                            className="size-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m15 18-6-6 6-6" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          disabled={
                            safeRightPanelPage >= rightPanelTotalPages - 1
                          }
                          onClick={() =>
                            setRightPanelPage((p) =>
                              Math.min(rightPanelTotalPages - 1, p + 1)
                            )
                          }
                          aria-label="Next software page"
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded border border-black/10 bg-white text-[#333333] transition-colors hover:border-[#0064e0] hover:text-[#0064e0] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <svg
                            className="size-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m9 18 6-6-6-6" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-black/[0.07]">
                      {visibleRightPanelProducts.map((product, idx) =>
                        renderCompactStoreItem(product, idx)
                      )}
                    </div>
                  </div>
                </section>

                {/* SECTION 3: Complete Software Catalog */}
                <section aria-labelledby="complete-catalog-heading">
                  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2
                        id="complete-catalog-heading"
                        className="text-[22px] font-semibold leading-7 tracking-[-0.02em] text-[#333333] sm:text-[26px] sm:leading-8"
                      >
                        Complete Software Catalog
                      </h2>
                      <p className="mt-1.5 text-sm leading-6 text-[#526477] sm:text-[15px]">
                        Explore every official VisualSec platform and verified third-party solution available for download or licensing.
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#526477]">
                      {filteredProducts.length}{" "}
                      {filteredProducts.length === 1 ? "product" : "products"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredProducts.map((product, index) =>
                      renderAllSoftwareCard(product, index)
                    )}
                  </div>
                </section>
              </div>
            ) : (
              /* Filtered / Sorted Catalog View */
              <section aria-label="Matching software">
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-[22px] font-semibold leading-7 tracking-[-0.02em] text-[#333333] sm:text-[26px]">
                    {selectedCategory !== "All"
                      ? `${selectedCategory} Software`
                      : sourceFilter === "official"
                        ? "Official VisualSec Software"
                        : sourceFilter === "third_party"
                          ? "Third-Party & Partner Software"
                          : "Matching Software"}
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((product, index) =>
                    renderAllSoftwareCard(product, index)
                  )}
                </div>
              </section>
            )
          ) : (
            <section
              aria-label="No matching products"
              className="rounded-md border border-black/10 bg-white px-6 py-14 text-center sm:px-10 sm:py-16"
            >
              <div className="mx-auto max-w-[440px]">
                <div className="mx-auto flex size-12 items-center justify-center rounded border border-[#0064e0]/15 bg-[#EEF4FD] text-[#0064e0]">
                  <svg
                    className="size-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </div>
                <h2 className="mt-5 text-[19px] font-semibold leading-6 tracking-[-0.015em] text-[#333333]">
                  {searchQuery.trim()
                    ? `No results for "${searchQuery.trim()}"`
                    : "No matching products yet"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#526477]">
                  {sourceFilter === "third_party" && thirdPartyCount === 0
                    ? "Approved third-party software submissions will appear here once reviewed and published."
                    : "Try adjusting your search query or clearing your active filters to view all available software."}
                </p>
                {hasActiveFilters ? (
                  <div className="mt-6 flex justify-center">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex h-10 cursor-pointer items-center rounded bg-[#0064e0] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0052b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0]"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : null}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Dedicated Publisher Recruitment Section */}
      <section
        aria-labelledby="publisher-recruitment-heading"
        className="w-full bg-[#EEF4FD] py-14 md:py-16 lg:py-20"
      >
        <div className="mx-auto w-full max-w-[1568px] px-6 lg:px-16">
          <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
            <div className="text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0064e0]">
                FOR SOFTWARE DEVELOPERS
              </p>
              <h2
                id="publisher-recruitment-heading"
                className="mt-2.5 text-[26px] font-semibold leading-[34px] tracking-[-0.02em] text-[#333333] md:text-[32px] md:leading-[42px] [text-wrap:balance]"
              >
                Share your software with the world.
              </h2>
              <p className="mt-3.5 max-w-[520px] text-sm font-medium leading-6 text-[#526477] sm:text-base sm:leading-[26px]">
                Publish your applications, reach new customers, and grow your
                business through the VisualSec Product Store.
              </p>
              <div className="mt-7">
                <button
                  type="button"
                  onClick={handleSubmitProductClick}
                  disabled={checkingSubmitAccess}
                  className="group inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#0064e0] px-6 text-base font-semibold leading-[26px] text-white transition-colors duration-200 hover:bg-[#0052b8] disabled:cursor-wait disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0064e0] sm:w-auto"
                >
                  {checkingSubmitAccess ? (
                    <span
                      aria-hidden="true"
                      className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    />
                  ) : null}
                  <span>
                    {checkingSubmitAccess
                      ? "Checking access..."
                      : authContext.isApprovedSeller || authContext.isAdmin
                        ? "Submit Software"
                        : authContext.sellerProfile?.status === "pending"
                          ? "Application Pending"
                          : authContext.sellerProfile?.status === "rejected"
                            ? "View Application"
                            : authContext.sellerProfile?.status === "suspended"
                              ? "Publishing Suspended"
                              : "Become a Publisher"}
                  </span>
                  {!checkingSubmitAccess ? (
                    <svg
                      className="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12h14m-6-6 6 6-6 6" />
                    </svg>
                  ) : null}
                </button>
              </div>
            </div>

            {/* Minimalist Outlined Flat Vector Illustration (Complements Hero Illustration) */}
            <div
              aria-hidden="true"
              className="flex items-center justify-center md:justify-end"
            >
              <svg
                className="h-auto w-full max-w-[380px] select-none"
                viewBox="0 0 380 220"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Soft backdrop plate */}
                <rect
                  x="26"
                  y="32"
                  width="328"
                  height="164"
                  rx="18"
                  fill="#d6e5f3"
                />

                {/* Developer editor / release window */}
                <rect
                  x="52"
                  y="46"
                  width="206"
                  height="136"
                  rx="12"
                  fill="#FFFFFF"
                  stroke="#333333"
                  strokeWidth="2"
                />
                <line
                  x1="52"
                  y1="70"
                  x2="258"
                  y2="70"
                  stroke="#333333"
                  strokeWidth="1.75"
                />
                <circle cx="68" cy="58" r="3.5" fill="#0064e0" />
                <circle cx="80" cy="58" r="3.5" fill="#94c3ff" />
                <circle
                  cx="92"
                  cy="58"
                  r="3.5"
                  fill="#EEF4FD"
                  stroke="#333333"
                  strokeWidth="1.2"
                />

                {/* Code & release lines */}
                <rect x="70" y="86" width="52" height="7" rx="3.5" fill="#0064e0" />
                <rect x="130" y="86" width="74" height="7" rx="3.5" fill="#d6e5f3" />
                <rect x="70" y="103" width="94" height="6" rx="3" fill="#333333" />
                <rect x="70" y="117" width="128" height="6" rx="3" fill="#94c3ff" />
                <rect x="70" y="131" width="84" height="6" rx="3" fill="#d6e5f3" />

                {/* Publish pill inside window */}
                <rect
                  x="70"
                  y="148"
                  width="92"
                  height="20"
                  rx="6"
                  fill="#0064e0"
                  stroke="#333333"
                  strokeWidth="1.5"
                />
                <rect x="86" y="155" width="60" height="6" rx="3" fill="#FFFFFF" />

                {/* Floating Software Store Publish Card */}
                <g transform="rotate(4 282 106)">
                  <rect
                    x="222"
                    y="58"
                    width="112"
                    height="104"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#333333"
                    strokeWidth="2"
                  />
                  <rect
                    x="238"
                    y="74"
                    width="80"
                    height="44"
                    rx="8"
                    fill="#EEF4FD"
                    stroke="#333333"
                    strokeWidth="1.75"
                  />
                  {/* Upload arrow icon */}
                  <path
                    d="M278 106V86m-8 8 8-8 8 8"
                    stroke="#0064e0"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Verified badge + status bar */}
                  <circle
                    cx="250"
                    cy="138"
                    r="10"
                    fill="#0064e0"
                    stroke="#333333"
                    strokeWidth="1.5"
                  />
                  <path
                    d="m246 138 2.8 2.8 5.2-5.4"
                    stroke="#FFFFFF"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <rect x="268" y="132" width="48" height="6" rx="3" fill="#333333" />
                  <rect x="268" y="142" width="34" height="5" rx="2.5" fill="#94c3ff" />
                </g>

                {/* Minimal editorial accent lines */}
                <path
                  d="M348 48 358 41M353 60h11M348 72l9 5"
                  stroke="#333333"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M34 150 24 146M32 162H21"
                  stroke="#333333"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Product Details Modal */}
      {activeProduct ? (
        <ProductDetailModal
          product={activeProduct}
          entitlement={entitlements[activeProduct.id] ?? null}
          isAuthenticated={Boolean(authContext.user)}
          disableEscape={Boolean(checkoutTarget)}
          onClose={closeProduct}
          onAction={(action) => handleProductAction(activeProduct, action)}
          onDownloadStarted={handleDownloadStarted}
        />
      ) : null}

      {/* Authenticated Checkout & Payment Verification Modal */}
      {checkoutTarget && authContext.user ? (
        <CheckoutModal
          product={checkoutTarget.product}
          authContext={authContext}
          existingPendingOrder={checkoutTarget.existingPendingOrder ?? null}
          isRenewal={checkoutTarget.isRenewal}
          additionalLicense={checkoutTarget.additionalLicense}
          onClose={() => setCheckoutTarget(null)}
          onEmailVerified={(updatedAuth) => setAuthContext(updatedAuth)}
          onOrderStateChanged={handleOrderStateChanged}
          onDownloadStarted={handleDownloadStarted}
        />
      ) : null}

      {/* Seller Onboarding / Application Status / Feedback / Suspended Modal */}
      {sellerOnboardingOpen && authContext.user ? (
        <SellerOnboardingModal
          authContext={authContext}
          onClose={() => setSellerOnboardingOpen(false)}
          onAuthRefreshed={(nextCtx) => {
            setAuthContext(nextCtx);
            if (nextCtx.isApprovedSeller || nextCtx.isAdmin) {
              setSellerOnboardingOpen(false);
              setSubmitFormOpen(true);
            }
          }}
        />
      ) : null}

      {/* Approved Seller & Admin Product Submission / Official Creation Modal */}
      {submitFormOpen &&
      authContext.user &&
      (authContext.isAdmin || authContext.isApprovedSeller) ? (
        <UploadProductModal
          authContext={authContext}
          editingProduct={editingProduct}
          onClose={() => {
            setSubmitFormOpen(false);
            setEditingProduct(null);
          }}
          onSaved={handleProductSaved}
        />
      ) : null}

      {/* Seller Submissions & Notifications Modal */}
      {sellerSubmissionsOpen &&
      authContext.user &&
      (authContext.isApprovedSeller || authContext.isAdmin) ? (
        <SellerSubmissionsModal
          onClose={() => setSellerSubmissionsOpen(false)}
          onCreateNew={() => {
            setSellerSubmissionsOpen(false);
            setEditingProduct(null);
            setSubmitFormOpen(true);
          }}
          onEditProduct={(prod) => {
            setSellerSubmissionsOpen(false);
            setEditingProduct(prod);
            setSubmitFormOpen(true);
          }}
          onNotificationsCleared={clearNotificationsCount}
        />
      ) : null}

      {/* Administrator Moderation & Review Console */}
      {adminModerationOpen && authContext.isAdmin ? (
        <AdminModerationModal
          onClose={() => setAdminModerationOpen(false)}
          onCreateOfficial={() => {
            setAdminModerationOpen(false);
            setEditingProduct(null);
            setSubmitFormOpen(true);
          }}
          onCatalogUpdated={() => {
            void refreshPublicCatalog();
          }}
        />
      ) : null}
    </div>
  );
}
