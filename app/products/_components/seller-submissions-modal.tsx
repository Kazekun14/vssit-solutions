"use client";

import { useEffect, useState } from "react";
import {
  formatPrice,
  formatProductStatus,
  type ProductStatus,
  type ProductSubmissionRecord,
  type StoreProduct,
} from "@/lib/store-types";

interface SellerSubmissionsModalProps {
  onClose: () => void;
  onCreateNew: () => void;
  onEditProduct: (product: StoreProduct) => void;
  onNotificationsCleared: () => void;
}

function statusPillClass(status: ProductStatus): string {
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
    case "draft":
    case "archived":
      return "bg-slate-100 text-slate-700 ring-slate-200";
  }
}

export function SellerSubmissionsModal({
  onClose,
  onCreateNew,
  onEditProduct,
  onNotificationsCleared,
}: SellerSubmissionsModalProps) {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [submissions, setSubmissions] = useState<ProductSubmissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/seller/submissions?markRead=1", {
          cache: "no-store",
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          if (active) setError(data.error || "Unable to load submissions.");
          return;
        }
        const data = (await res.json()) as {
          products: StoreProduct[];
          submissions: ProductSubmissionRecord[];
        };
        if (active) {
          setProducts(data.products);
          setSubmissions(data.submissions);
          onNotificationsCleared();
        }
      } catch {
        if (active) setError("Network error while loading your submissions.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, onNotificationsCleared]);

  const recentReviewNotices = submissions.filter(
    (s) => s.sellerNotifiedAt && (s.adminFeedback || s.status !== "pending_review")
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#001733]/60 p-0 backdrop-blur-[3px] sm:items-center sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="seller-submissions-title"
        className="flex max-h-[90dvh] w-full max-w-[820px] flex-col overflow-hidden rounded-t-3xl border border-[#d7e3ef] bg-white shadow-[0_28px_72px_-20px_rgba(0,23,51,0.45)] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#e8eff6] px-5 py-4 sm:px-7">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3876a8]">
              Seller Workspace
            </p>
            <h2
              id="seller-submissions-title"
              className="mt-0.5 text-lg font-semibold text-[#00234b] sm:text-xl"
            >
              My Product Submissions
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#00234b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#154775]"
            >
              + New Product
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close submissions"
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

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
          {loading ? (
            <p className="py-10 text-center text-sm text-[#526477]">
              Loading your submissions...
            </p>
          ) : error ? (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </p>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-[#e3ecf5] bg-[#f8fbfe] px-6 py-12 text-center">
              <p className="text-base font-semibold text-[#00234b]">
                No product submissions yet
              </p>
              <p className="mt-1.5 text-sm text-[#526477]">
                Save a draft or submit your first product for review.
              </p>
              <button
                type="button"
                onClick={onCreateNew}
                className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white hover:bg-[#154775]"
              >
                Submit a Product
              </button>
            </div>
          ) : (
            <>
              {recentReviewNotices.length > 0 ? (
                <div className="rounded-2xl border border-[#cfe0f0] bg-[#f1f7fd] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#245e91]">
                    Recent Review Updates
                  </p>
                  <ul className="mt-2 space-y-2">
                    {recentReviewNotices.slice(0, 4).map((notice) => {
                      const prod = products.find((p) => p.id === notice.productId);
                      return (
                        <li
                          key={notice.id}
                          className="rounded-xl bg-white px-3.5 py-2.5 text-xs text-[#2d455e] ring-1 ring-[#e2ebf4]"
                        >
                          <span className="font-semibold text-[#00234b]">
                            {prod?.name ?? `Product #${notice.productId}`}
                          </span>{" "}
                          &mdash; status updated to{" "}
                          <span className="font-semibold">
                            {formatProductStatus(notice.status)}
                          </span>
                          {notice.adminFeedback ? (
                            <p className="mt-1 text-[#526477]">
                              Feedback: {notice.adminFeedback}
                            </p>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}

              <div className="space-y-3">
                {products.map((product) => (
                  <article
                    key={product.id}
                    className="rounded-2xl border border-[#dfe7ef] bg-white p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-[#00234b]">
                            {product.name}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${statusPillClass(
                              product.status
                            )}`}
                          >
                            {formatProductStatus(product.status)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#526477]">
                          v{product.version} &middot; {product.category} &middot;{" "}
                          {formatPrice(
                            product.priceCentavos,
                            product.currency,
                            product.pricingModel
                          )}
                        </p>
                      </div>

                      {product.status !== "suspended" &&
                      product.status !== "archived" ? (
                        <button
                          type="button"
                          onClick={() => onEditProduct(product)}
                          className="rounded-xl border border-[#cfdceb] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#00234b] transition-colors hover:bg-[#f4f8fc]"
                        >
                          {product.status === "published"
                            ? "Submit Update / Release"
                            : "Edit / Resubmit"}
                        </button>
                      ) : null}
                    </div>

                    {product.reviewFeedback ? (
                      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950">
                        <span className="font-semibold">Admin feedback: </span>
                        {product.reviewFeedback}
                      </div>
                    ) : null}

                    {product.latestRelease ? (
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#60758c]">
                        <span>
                          Storage:{" "}
                          <strong className="text-[#00234b]">
                            {product.latestRelease.storageZone}
                          </strong>
                        </span>
                        <span>
                          Security Scan:{" "}
                          <strong className="text-[#00234b]">
                            {product.latestRelease.scanStatus}
                          </strong>
                        </span>
                        {product.latestRelease.originalFilename ? (
                          <span className="truncate">
                            File: {product.latestRelease.originalFilename}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
