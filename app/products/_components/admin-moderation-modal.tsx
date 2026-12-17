"use client";

import { useEffect, useState } from "react";
import {
  formatPrice,
  formatProductStatus,
  formatSellerStatus,
  type AuditLogEntry,
  type ProductStatus,
  type SellerProfile,
  type StoreProduct,
} from "@/lib/store-types";

interface AdminModerationModalProps {
  onClose: () => void;
  onCreateOfficial: () => void;
  onCatalogUpdated: () => void;
}

type AdminTab = "products" | "sellers" | "audit";

function productStatusClass(status: ProductStatus): string {
  switch (status) {
    case "published":
      return "bg-emerald-50 text-[#0d6b4b] ring-emerald-200";
    case "approved":
      return "bg-sky-50 text-[#1d5592] ring-sky-200";
    case "pending_review":
      return "bg-amber-50 text-amber-900 ring-amber-200";
    case "changes_requested":
      return "bg-orange-50 text-orange-900 ring-orange-200";
    case "rejected":
    case "suspended":
      return "bg-rose-50 text-rose-800 ring-rose-200";
    default:
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

export function AdminModerationModal({
  onClose,
  onCreateOfficial,
  onCatalogUpdated,
}: AdminModerationModalProps) {
  const [tab, setTab] = useState<AdminTab>("products");
  const [sellers, setSellers] = useState<SellerProfile[]>([]);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [feedbackById, setFeedbackById] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function reloadModeration() {
    setError(null);
    try {
      const res = await fetch("/api/admin/moderation", { cache: "no-store" });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "Unable to load moderation queue.");
        return;
      }
      const data = (await res.json()) as {
        sellers: SellerProfile[];
        products: StoreProduct[];
        auditLogs: AuditLogEntry[];
      };
      setSellers(data.sellers);
      setProducts(data.products);
      setAuditLogs(data.auditLogs);
    } catch {
      setError("Network error while loading admin moderation queue.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    let active = true;
    async function initialLoad() {
      try {
        const res = await fetch("/api/admin/moderation", { cache: "no-store" });
        if (!active) return;
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          if (active) setError(data.error || "Unable to load moderation queue.");
          return;
        }
        const data = (await res.json()) as {
          sellers: SellerProfile[];
          products: StoreProduct[];
          auditLogs: AuditLogEntry[];
        };
        if (active) {
          setSellers(data.sellers);
          setProducts(data.products);
          setAuditLogs(data.auditLogs);
        }
      } catch {
        if (active) {
          setError("Network error while loading admin moderation queue.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialLoad();
    return () => {
      active = false;
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  async function handleSellerAction(
    sellerId: number,
    action: "approve" | "reject" | "suspend"
  ) {
    const key = `seller-${sellerId}`;
    const feedback = (feedbackById[key] || "").trim();
    setBusyKey(key);
    setError(null);
    try {
      const res = await fetch(`/api/admin/sellers/${sellerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, feedback }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to update seller status.");
        return;
      }
      await reloadModeration();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleProductAction(
    productId: number,
    action:
      | "approve"
      | "publish"
      | "request_changes"
      | "reject"
      | "unpublish"
      | "suspend"
      | "archive"
  ) {
    const key = `product-${productId}`;
    const feedback = (feedbackById[key] || "").trim();
    setBusyKey(key);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${productId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, feedback }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to update product status.");
        return;
      }
      await reloadModeration();
      onCatalogUpdated();
    } finally {
      setBusyKey(null);
    }
  }

  const pendingProductsCount = products.filter(
    (p) => p.status === "pending_review"
  ).length;
  const pendingSellersCount = sellers.filter(
    (s) => s.status === "pending"
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#001733]/65 p-0 backdrop-blur-[3px] sm:items-center sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-moderation-title"
        className="flex max-h-[92dvh] w-full max-w-[960px] flex-col overflow-hidden rounded-t-3xl border border-[#d7e3ef] bg-white shadow-[0_28px_72px_-20px_rgba(0,23,51,0.5)] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8eff6] px-5 py-4 sm:px-7">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3876a8]">
              VisualSec Administrator
            </p>
            <h2
              id="admin-moderation-title"
              className="mt-0.5 text-lg font-semibold text-[#00234b] sm:text-xl"
            >
              Marketplace Moderation &amp; Review
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCreateOfficial}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#00234b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#154775]"
            >
              + Official Product
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close moderation console"
              className="inline-flex size-8 items-center justify-center rounded-lg text-[#526477] hover:bg-[#edf3f9] hover:text-[#00234b]"
            >
              <svg
                className="size-4.5"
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

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#edf2f7] bg-[#f8fbfe] px-5 py-3 sm:px-7">
          {(
            [
              {
                id: "products",
                label: "Product Submissions",
                badge: pendingProductsCount,
              },
              {
                id: "sellers",
                label: "Seller Applications",
                badge: pendingSellersCount,
              },
              { id: "audit", label: "Audit Logs", badge: 0 },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#00234b] text-white"
                    : "bg-white text-[#465f77] ring-1 ring-[#dce6f0] hover:text-[#00234b]"
                }`}
              >
                <span>{item.label}</span>
                {item.badge > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-7">
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          ) : null}

          {loading ? (
            <p className="py-10 text-center text-sm text-[#526477]">
              Loading moderation records...
            </p>
          ) : tab === "products" ? (
            <div className="space-y-4">
              {products.map((product) => {
                const key = `product-${product.id}`;
                const busy = busyKey === key;
                return (
                  <article
                    key={product.id}
                    className="rounded-2xl border border-[#dfe7ef] bg-white p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-[#00234b]">
                            {product.name}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                              product.publisherType === "official"
                                ? "bg-[#00234b] text-white"
                                : "bg-[#edf4fc] text-[#245e91]"
                            }`}
                          >
                            {product.publisherType === "official"
                              ? "Official Product"
                              : "Third-Party Product"}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ring-1 ${productStatusClass(
                              product.status
                            )}`}
                          >
                            {formatProductStatus(product.status)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#526477]">
                          Publisher: <strong className="text-[#00234b]">{product.publisher}</strong>{" "}
                          &middot; v{product.version} &middot; {product.category}{" "}
                          &middot;{" "}
                          {formatPrice(
                            product.priceCentavos,
                            product.currency,
                            product.pricingModel
                          )}
                        </p>
                      </div>
                    </div>

                    {product.latestRelease ? (
                      <div className="mt-3 rounded-xl border border-[#e3ecf5] bg-[#f8fbfe] p-3 text-[11.5px] text-[#355270]">
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          <span>
                            Zone:{" "}
                            <strong className="text-[#00234b]">
                              {product.latestRelease.storageZone}
                            </strong>
                          </span>
                          <span>
                            Scan:{" "}
                            <strong className="text-[#00234b]">
                              {product.latestRelease.scanStatus}
                            </strong>
                          </span>
                          {product.latestRelease.originalFilename ? (
                            <span>
                              File: {product.latestRelease.originalFilename}
                            </span>
                          ) : null}
                        </div>
                        {product.latestRelease.sha256Hash ? (
                          <p className="mt-1 break-all font-mono text-[10.5px] text-[#526477]">
                            SHA-256: {product.latestRelease.sha256Hash}
                          </p>
                        ) : null}
                        {product.latestRelease.scanDetails ? (
                          <p className="mt-1 text-[11px] text-[#526477]">
                            {product.latestRelease.scanDetails}
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="mt-3">
                      <input
                        type="text"
                        value={feedbackById[key] || ""}
                        onChange={(e) =>
                          setFeedbackById((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        placeholder="Administrative review note (required for Request Changes / Reject / Suspend)"
                        className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3 py-2 text-xs text-[#00234b] placeholder:text-[#8ea3b8] focus:border-[#245e91] focus:outline-none"
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {product.status !== "published" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleProductAction(product.id, "publish")}
                          className="rounded-lg bg-[#0d6b4b] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#09553b] disabled:opacity-50"
                        >
                          Approve &amp; Publish
                        </button>
                      ) : null}
                      {product.status === "pending_review" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleProductAction(product.id, "approve")}
                          className="rounded-lg bg-[#245e91] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#194772] disabled:opacity-50"
                        >
                          Approve Only
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleProductAction(product.id, "request_changes")
                        }
                        className="rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-900 hover:bg-orange-100 disabled:opacity-50"
                      >
                        Request Changes
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleProductAction(product.id, "reject")}
                        className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                      >
                        Reject
                      </button>
                      {product.status === "published" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleProductAction(product.id, "unpublish")
                          }
                          className="rounded-lg border border-[#cfdceb] bg-white px-3 py-1.5 text-xs font-semibold text-[#355270] hover:bg-[#f4f8fc] disabled:opacity-50"
                        >
                          Unpublish
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleProductAction(product.id, "suspend")}
                        className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        Suspend
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleProductAction(product.id, "archive")}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Archive
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : tab === "sellers" ? (
            sellers.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#526477]">
                No third-party seller applications yet.
              </p>
            ) : (
              <div className="space-y-4">
                {sellers.map((seller) => {
                  const key = `seller-${seller.id}`;
                  const busy = busyKey === key;
                  return (
                    <article
                      key={seller.id}
                      className="rounded-2xl border border-[#dfe7ef] bg-white p-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-semibold text-[#00234b]">
                            {seller.publisherName}
                          </h3>
                          <p className="text-xs text-[#526477]">
                            {seller.applicantName || "Applicant"} (
                            {seller.applicantEmail || seller.contactEmail})
                            &middot;{" "}
                            <span className="capitalize">
                              {seller.accountType}
                            </span>
                            {seller.companyName
                              ? ` · ${seller.companyName}`
                              : ""}{" "}
                            &middot; {seller.countryRegion}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#f1f6fb] px-3 py-1 text-xs font-semibold text-[#00234b]">
                          {formatSellerStatus(seller.status)}
                        </span>
                      </div>

                      {seller.description ? (
                        <p className="mt-2.5 text-xs leading-6 text-[#465f77]">
                          {seller.description}
                        </p>
                      ) : null}

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-[#60758c]">
                        <span>Contact: {seller.contactNumber}</span>
                        {seller.websiteUrl ? (
                          <a
                            href={seller.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-[#245e91] underline"
                          >
                            {seller.websiteUrl}
                          </a>
                        ) : null}
                      </div>

                      <div className="mt-3">
                        <input
                          type="text"
                          value={feedbackById[key] || ""}
                          onChange={(e) =>
                            setFeedbackById((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                          placeholder="Review feedback (required when rejecting or suspending)"
                          className="w-full rounded-xl border border-[#d6e2ee] bg-white px-3 py-2 text-xs text-[#00234b] placeholder:text-[#8ea3b8] focus:border-[#245e91] focus:outline-none"
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {seller.status !== "approved" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleSellerAction(seller.id, "approve")
                            }
                            className="rounded-lg bg-[#0d6b4b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#09553b] disabled:opacity-50"
                          >
                            Approve Seller
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSellerAction(seller.id, "reject")}
                          className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleSellerAction(seller.id, "suspend")
                          }
                          className="rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          Suspend
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e6eef6] bg-[#fafcfe] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-[#00234b]">
                      {log.action}
                    </span>{" "}
                    <span className="text-[#526477]">
                      on {log.targetType}#{log.targetId}
                    </span>
                    {log.actorEmail ? (
                      <span className="text-[#60758c]">
                        {" "}
                        by {log.actorEmail}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[11px] text-[#748aa0]">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
