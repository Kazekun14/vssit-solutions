"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ClientAuthContext } from "@/lib/auth-client";
import {
  STORE_CATEGORIES,
  STORE_CURRENCIES,
  STORE_LICENSE_TYPES,
  STORE_SUPPORTED_OS,
  type PricingModel,
  type StoreProduct,
} from "@/lib/store-types";

interface UploadProductModalProps {
  authContext: ClientAuthContext;
  editingProduct?: StoreProduct | null;
  onClose: () => void;
  onSaved: (product: StoreProduct, mode: "draft" | "submit" | "publish") => void;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PACKAGE_BYTES = 25 * 1024 * 1024;
const MAX_SCREENSHOTS = 5;

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#d6e2ee] bg-white px-3.5 py-2.5 text-sm text-[#00234b] placeholder:text-[#8ea3b8] focus:border-[#245e91] focus:outline-none focus:ring-2 focus:ring-[#245e91]/15";

const labelClass = "block text-xs font-semibold text-[#1d3958]";

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadProductModal({
  authContext,
  editingProduct = null,
  onClose,
  onSaved,
}: UploadProductModalProps) {
  const isAdmin = authContext.isAdmin;
  const sellerProfile = authContext.sellerProfile;
  const user = authContext.user!;

  const publisherDisplay = isAdmin
    ? "VisualSec (Official Publisher)"
    : sellerProfile?.publisherName || `${user.firstName} ${user.lastName}`;

  // 1. General Information
  const [name, setName] = useState(editingProduct?.name ?? "");
  const [subtitle, setSubtitle] = useState(editingProduct?.subtitle ?? "");
  const [description, setDescription] = useState(
    editingProduct?.description ?? ""
  );
  const [category, setCategory] = useState<string>(
    editingProduct?.category ?? STORE_CATEGORIES[0]
  );
  const [websiteUrl, setWebsiteUrl] = useState(
    editingProduct?.websiteUrl ?? ""
  );
  const [featuresText, setFeaturesText] = useState(
    editingProduct?.features.join("\n") ?? ""
  );

  // 2. Product Media
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>(
    editingProduct?.iconUrl ?? ""
  );
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>(
    editingProduct?.coverImageUrl ?? ""
  );
  const [screenshotFiles, setScreenshotFiles] = useState<File[]>([]);

  // 3. Technical Information
  const [version, setVersion] = useState(editingProduct?.version ?? "1.0.0");
  const [supportedOs, setSupportedOs] = useState<string[]>(
    editingProduct?.supportedOs.length
      ? editingProduct.supportedOs
      : ["Web / Cloud"]
  );
  const [systemRequirements, setSystemRequirements] = useState(
    editingProduct?.systemRequirements ?? ""
  );
  const [packageFile, setPackageFile] = useState<File | null>(null);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [releaseNotes, setReleaseNotes] = useState(
    editingProduct?.releaseNotes ?? ""
  );
  const [documentationNotes, setDocumentationNotes] = useState(
    editingProduct?.documentationNotes ?? ""
  );

  // 4. Pricing & Licensing
  const [pricingModel, setPricingModel] = useState<PricingModel>(
    editingProduct?.pricingModel ?? "paid"
  );
  const [pricePhp, setPricePhp] = useState(
    editingProduct && editingProduct.pricingModel === "paid"
      ? (editingProduct.priceCentavos / 100).toFixed(2)
      : "499.00"
  );
  const [currency, setCurrency] = useState<string>(
    editingProduct?.currency ?? STORE_CURRENCIES[0]
  );
  const [licenseType, setLicenseType] = useState<string>(
    editingProduct?.licenseType ??
      (isAdmin ? STORE_LICENSE_TYPES[0] : STORE_LICENSE_TYPES[1])
  );
  const [licensingDescription, setLicensingDescription] = useState(
    editingProduct?.licensingDescription ?? ""
  );

  // 5. Support & Compliance
  const [supportEmail, setSupportEmail] = useState(
    editingProduct?.supportEmail ||
      (isAdmin
        ? "support@visualsec.solutions"
        : sellerProfile?.contactEmail || user.email)
  );
  const [documentationUrl, setDocumentationUrl] = useState(
    editingProduct?.documentationUrl ?? ""
  );
  const [supportWebsiteUrl, setSupportWebsiteUrl] = useState(
    editingProduct?.supportWebsiteUrl ?? ""
  );
  const [copyrightConfirmed, setCopyrightConfirmed] = useState(
    Boolean(editingProduct) || isAdmin
  );

  const [submittingAction, setSubmittingAction] = useState<
    "draft" | "submit" | "publish" | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const logoRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const screenshotsRef = useRef<HTMLInputElement>(null);
  const packageRef = useRef<HTMLInputElement>(null);
  const blobUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const blobUrls = blobUrlsRef.current;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submittingAction) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      for (const u of blobUrls) {
        URL.revokeObjectURL(u);
      }
    };
  }, [onClose, submittingAction]);

  function toggleOs(os: string) {
    setSupportedOs((prev) =>
      prev.includes(os) ? prev.filter((item) => item !== os) : [...prev, os]
    );
  }

  function handleImageSelect(
    file: File | null,
    setter: (f: File | null) => void,
    previewSetter: (u: string) => void,
    inputEl: HTMLInputElement | null
  ) {
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Product images must be 5 MB or smaller.");
      if (inputEl) inputEl.value = "";
      return;
    }
    const url = URL.createObjectURL(file);
    blobUrlsRef.current.push(url);
    setter(file);
    previewSetter(url);
    setError(null);
  }

  function handleScreenshotsSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    const valid: File[] = [];
    for (const f of files) {
      if (f.size > MAX_IMAGE_BYTES) {
        setError(`"${f.name}" exceeds the 5 MB image limit.`);
        continue;
      }
      if (screenshotFiles.length + valid.length < MAX_SCREENSHOTS) {
        valid.push(f);
      }
    }
    if (valid.length > 0) {
      setScreenshotFiles((prev) =>
        [...prev, ...valid].slice(0, MAX_SCREENSHOTS)
      );
    }
    event.target.value = "";
  }

  function handlePackageSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    if (file.size > MAX_PACKAGE_BYTES) {
      setError("Software installation file must be 25 MB or smaller.");
      event.target.value = "";
      return;
    }
    setPackageFile(file);
    setError(null);
  }

  async function submitWithAction(action: "draft" | "submit" | "publish") {
    setError(null);

    if (name.trim().length < 2) {
      setError("Product Name must be at least 2 characters.");
      return;
    }
    if (description.trim().length < 10) {
      setError("Full Description must be at least 10 characters.");
      return;
    }
    if (!isAdmin && !supportEmail.trim()) {
      setError("Support Email Address is required.");
      return;
    }
    if (pricingModel === "paid") {
      const parsed = Number(pricePhp.replace(/[₱$,\s]/g, ""));
      if (!Number.isFinite(parsed) || parsed < 1) {
        setError(`Please enter a valid price in ${currency} (minimum 1.00).`);
        return;
      }
    }
    if (action !== "draft" && !copyrightConfirmed && !isAdmin) {
      setError(
        "Please confirm copyright ownership and compliance before submitting for review."
      );
      return;
    }

    setSubmittingAction(action);
    try {
      const formData = new FormData();
      formData.append("action", action);
      formData.append("name", name.trim());
      formData.append("subtitle", subtitle.trim());
      formData.append("description", description.trim());
      formData.append("category", category);
      formData.append("websiteUrl", websiteUrl.trim());
      formData.append("features", featuresText);

      formData.append("version", version.trim() || "1.0.0");
      formData.append("supportedOs", JSON.stringify(supportedOs));
      formData.append(
        "platform",
        supportedOs.length > 0
          ? supportedOs.slice(0, 2).join(" / ")
          : "Cross-Platform"
      );
      formData.append("systemRequirements", systemRequirements.trim());
      formData.append("releaseNotes", releaseNotes.trim());
      formData.append("documentationNotes", documentationNotes.trim());
      formData.append("downloadUrl", downloadUrl.trim());

      formData.append("pricingModel", pricingModel);
      if (pricingModel === "paid") {
        const parsed = Number(pricePhp.replace(/[₱$,\s]/g, ""));
        formData.append("pricePhp", parsed.toFixed(2));
      }
      formData.append("currency", currency);
      formData.append("licenseType", licenseType);
      formData.append("licensingDescription", licensingDescription.trim());

      formData.append("supportEmail", supportEmail.trim());
      formData.append("documentationUrl", documentationUrl.trim());
      formData.append("supportWebsiteUrl", supportWebsiteUrl.trim());
      formData.append("copyrightConfirmed", String(copyrightConfirmed));

      if (logoFile) formData.append("logoFile", logoFile);
      if (coverFile) formData.append("coverFile", coverFile);
      for (const sFile of screenshotFiles) {
        formData.append("screenshotFiles", sFile);
      }
      if (packageFile) formData.append("packageFile", packageFile);

      const endpoint = editingProduct
        ? `/api/products/${editingProduct.id}`
        : "/api/products";
      const method = editingProduct ? "PATCH" : "POST";

      const response = await fetch(endpoint, { method, body: formData });
      const data = (await response.json().catch(() => ({}))) as {
        product?: StoreProduct;
        error?: string;
      };

      if (!response.ok || !data.product) {
        setError(data.error || "Unable to save product submission.");
        return;
      }

      onSaved(data.product, action);
    } catch {
      setError("Network error while saving your product. Please try again.");
    } finally {
      setSubmittingAction(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#001733]/60 p-0 backdrop-blur-[3px] sm:items-center sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submittingAction) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="submit-product-modal-title"
        className="flex max-h-[92dvh] w-full max-w-[820px] flex-col overflow-hidden rounded-t-3xl border border-[#d7e3ef] bg-white shadow-[0_28px_72px_-20px_rgba(0,23,51,0.48)] sm:rounded-3xl"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#e8eff6] bg-white px-5 py-4 sm:px-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3876a8]">
                {isAdmin
                  ? "Official Product Creation"
                  : "Third-Party Product Submission"}
              </p>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                  isAdmin
                    ? "bg-[#00234b] text-white"
                    : "bg-[#edf4fc] text-[#245e91]"
                }`}
              >
                {publisherDisplay}
              </span>
            </div>
            <h2
              id="submit-product-modal-title"
              className="mt-1 text-lg font-semibold tracking-[-0.025em] text-[#00234b] sm:text-xl"
            >
              {editingProduct
                ? `Edit ${editingProduct.name}`
                : isAdmin
                ? "Create Official Product"
                : "Submit a Product"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(submittingAction)}
            aria-label="Close product submission form"
            className="inline-flex size-8 items-center justify-center rounded-lg text-[#526477] transition-colors hover:bg-[#edf3f9] hover:text-[#00234b] disabled:opacity-50"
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

        {/* Scrollable Form Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {!isAdmin ? (
            <div className="rounded-2xl border border-[#cfe0f0] bg-[#f2f7fd] px-4 py-3 text-xs leading-5 text-[#2d455e]">
              <strong className="text-[#00234b]">Moderation Notice:</strong>{" "}
              Third-party submissions and uploaded software files are held in
              quarantined review until approved by a VisualSec
              administrator. Only published products appear publicly on the
              Products page.
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          ) : null}

          {/* SECTION 1: General Information */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-bold uppercase tracking-[0.16em] text-[#3876a8]">
              1. General Information
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sub-name" className={labelClass}>
                  Product Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="sub-name"
                  type="text"
                  required
                  maxLength={160}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., NetGuard Monitor"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="sub-category" className={labelClass}>
                  Product Category <span className="text-rose-500">*</span>
                </label>
                <select
                  id="sub-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                >
                  {STORE_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="sub-short-desc" className={labelClass}>
                Short Description
              </label>
              <input
                id="sub-short-desc"
                type="text"
                maxLength={220}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Concise one-line overview of your product"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="sub-full-desc" className={labelClass}>
                Full Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="sub-full-desc"
                required
                rows={4}
                maxLength={5000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe capabilities, architecture, target users, and deployment benefits..."
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sub-website" className={labelClass}>
                  Product Website{" "}
                  <span className="font-normal text-[#748aa0]">(optional)</span>
                </label>
                <input
                  id="sub-website"
                  type="url"
                  maxLength={500}
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="sub-features" className={labelClass}>
                  Key Highlights{" "}
                  <span className="font-normal text-[#748aa0]">
                    (one per line)
                  </span>
                </label>
                <textarea
                  id="sub-features"
                  rows={2}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  placeholder={"Automated failover\nEncrypted APIs"}
                  className={`${inputClass} resize-y`}
                />
              </div>
            </div>
          </fieldset>

          {/* SECTION 2: Product Media */}
          <fieldset className="space-y-4 border-t border-[#ebf1f7] pt-5">
            <legend className="text-xs font-bold uppercase tracking-[0.16em] text-[#3876a8]">
              2. Product Media
            </legend>
            <div className="grid gap-4 rounded-2xl border border-[#e3ecf5] bg-[#f7fafd] p-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sub-logo" className={labelClass}>
                  Product Logo{" "}
                  <span className="font-normal text-[#748aa0]">
                    (PNG/JPG/WEBP ≤ 5 MB)
                  </span>
                </label>
                <input
                  ref={logoRef}
                  id="sub-logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) =>
                    handleImageSelect(
                      e.target.files?.[0] ?? null,
                      setLogoFile,
                      setLogoPreview,
                      logoRef.current
                    )
                  }
                  className="mt-1.5 block w-full cursor-pointer rounded-xl border border-dashed border-[#bfd2e5] bg-white px-3 py-2 text-xs text-[#4a627a] file:mr-2 file:rounded-lg file:border-0 file:bg-[#edf4fc] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#00234b]"
                />
                {logoPreview ? (
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="relative size-12 overflow-hidden rounded-lg border border-[#d6e2ee] bg-white">
                      <Image
                        src={logoPreview}
                        alt="Logo preview"
                        fill
                        unoptimized
                        className="object-contain p-1"
                      />
                    </div>
                    <span className="truncate text-[11px] text-[#526477]">
                      {logoFile ? logoFile.name : "Current logo"}
                    </span>
                  </div>
                ) : null}
              </div>

              <div>
                <label htmlFor="sub-cover" className={labelClass}>
                  Product Cover Image{" "}
                  <span className="font-normal text-[#748aa0]">
                    (PNG/JPG/WEBP ≤ 5 MB)
                  </span>
                </label>
                <input
                  ref={coverRef}
                  id="sub-cover"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) =>
                    handleImageSelect(
                      e.target.files?.[0] ?? null,
                      setCoverFile,
                      setCoverPreview,
                      coverRef.current
                    )
                  }
                  className="mt-1.5 block w-full cursor-pointer rounded-xl border border-dashed border-[#bfd2e5] bg-white px-3 py-2 text-xs text-[#4a627a] file:mr-2 file:rounded-lg file:border-0 file:bg-[#edf4fc] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#00234b]"
                />
                {coverPreview ? (
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="relative h-12 w-20 overflow-hidden rounded-lg border border-[#d6e2ee] bg-white">
                      <Image
                        src={coverPreview}
                        alt="Cover preview"
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                    <span className="truncate text-[11px] text-[#526477]">
                      {coverFile ? coverFile.name : "Current cover"}
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="sub-screenshots" className={labelClass}>
                  Product Screenshots{" "}
                  <span className="font-normal text-[#748aa0]">
                    (up to {MAX_SCREENSHOTS} images, ≤ 5 MB each)
                  </span>
                </label>
                <input
                  ref={screenshotsRef}
                  id="sub-screenshots"
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleScreenshotsSelect}
                  className="mt-1.5 block w-full cursor-pointer rounded-xl border border-dashed border-[#bfd2e5] bg-white px-3 py-2 text-xs text-[#4a627a] file:mr-2 file:rounded-lg file:border-0 file:bg-[#edf4fc] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#00234b]"
                />
                {screenshotFiles.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {screenshotFiles.map((file, idx) => (
                      <span
                        key={`${file.name}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#d6e2ee] bg-white px-3 py-1 text-[11px] text-[#00234b]"
                      >
                        {file.name}
                        <button
                          type="button"
                          onClick={() =>
                            setScreenshotFiles((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="font-bold text-rose-600 hover:text-rose-800"
                          aria-label={`Remove ${file.name}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </fieldset>

          {/* SECTION 3: Technical Information */}
          <fieldset className="space-y-4 border-t border-[#ebf1f7] pt-5">
            <legend className="text-xs font-bold uppercase tracking-[0.16em] text-[#3876a8]">
              3. Technical Information
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sub-version" className={labelClass}>
                  Software Version <span className="text-rose-500">*</span>
                </label>
                <input
                  id="sub-version"
                  type="text"
                  maxLength={40}
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="1.0.0"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="sub-package" className={labelClass}>
                  Software Installation File{" "}
                  <span className="font-normal text-[#748aa0]">(≤ 25 MB)</span>
                </label>
                <input
                  ref={packageRef}
                  id="sub-package"
                  type="file"
                  accept=".apk,.zip,.tar.gz,.gz,.deb,.exe,.dmg,.appimage,.iso,.pdf"
                  onChange={handlePackageSelect}
                  className="mt-1.5 block w-full cursor-pointer rounded-xl border border-dashed border-[#bfd2e5] bg-white px-3 py-2 text-xs text-[#4a627a] file:mr-2 file:rounded-lg file:border-0 file:bg-[#edf4fc] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#00234b]"
                />
                {packageFile ? (
                  <p className="mt-1 text-[11px] text-[#0d6b4b]">
                    Selected: {packageFile.name} ({formatBytes(packageFile.size)})
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-[#667d94]">
                    Quarantined &amp; checksummed before approval (.apk, .zip, .tar.gz, .deb, .exe, .dmg, .appimage, .iso, .pdf).
                  </p>
                )}
              </div>
            </div>

            <div>
              <p className={labelClass}>Supported Operating Systems</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {STORE_SUPPORTED_OS.map((os) => {
                  const active = supportedOs.includes(os);
                  return (
                    <button
                      key={os}
                      type="button"
                      onClick={() => toggleOs(os)}
                      aria-pressed={active}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#00234b] bg-[#00234b] text-white"
                          : "border-[#d6e2ee] bg-white text-[#465f77] hover:border-[#9ebbd7]"
                      }`}
                    >
                      {os}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sub-sys-req" className={labelClass}>
                  System Requirements
                </label>
                <textarea
                  id="sub-sys-req"
                  rows={2}
                  maxLength={1500}
                  value={systemRequirements}
                  onChange={(e) => setSystemRequirements(e.target.value)}
                  placeholder="CPU, RAM, OS version, dependencies..."
                  className={`${inputClass} resize-y`}
                />
              </div>
              <div>
                <label htmlFor="sub-release-notes" className={labelClass}>
                  Release Notes
                </label>
                <textarea
                  id="sub-release-notes"
                  rows={2}
                  maxLength={2500}
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  placeholder="What's new in this version..."
                  className={`${inputClass} resize-y`}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sub-doc-notes" className={labelClass}>
                  Documentation / Setup Notes
                </label>
                <textarea
                  id="sub-doc-notes"
                  rows={2}
                  maxLength={2500}
                  value={documentationNotes}
                  onChange={(e) => setDocumentationNotes(e.target.value)}
                  placeholder="Quick installation or activation instructions..."
                  className={`${inputClass} resize-y`}
                />
              </div>
              <div>
                <label htmlFor="sub-ext-dl" className={labelClass}>
                  External Download URL{" "}
                  <span className="font-normal text-[#748aa0]">
                    (if not uploading a file)
                  </span>
                </label>
                <input
                  id="sub-ext-dl"
                  type="url"
                  maxLength={500}
                  disabled={Boolean(packageFile)}
                  value={downloadUrl}
                  onChange={(e) => setDownloadUrl(e.target.value)}
                  placeholder="https://..."
                  className={`${inputClass} disabled:bg-[#f2f6fa]`}
                />
              </div>
            </div>
          </fieldset>

          {/* SECTION 4: Pricing & Licensing */}
          <fieldset className="space-y-4 border-t border-[#ebf1f7] pt-5">
            <legend className="text-xs font-bold uppercase tracking-[0.16em] text-[#3876a8]">
              4. Pricing &amp; Licensing
            </legend>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className={labelClass}>Pricing Model</p>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(["paid", "free"] as const).map((model) => (
                    <button
                      key={model}
                      type="button"
                      onClick={() => setPricingModel(model)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                        pricingModel === model
                          ? "border-[#00234b] bg-[#00234b] text-white"
                          : "border-[#d6e2ee] bg-white text-[#465f77] hover:bg-[#f5f9fd]"
                      }`}
                    >
                      {model}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="sub-currency" className={labelClass}>
                  Currency
                </label>
                <select
                  id="sub-currency"
                  value={currency}
                  disabled={pricingModel === "free"}
                  onChange={(e) => setCurrency(e.target.value)}
                  className={`${inputClass} disabled:bg-[#f2f6fa]`}
                >
                  {STORE_CURRENCIES.map((cur) => (
                    <option key={cur} value={cur}>
                      {cur}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sub-price" className={labelClass}>
                  Product Price{" "}
                  {pricingModel === "paid" ? (
                    <span className="text-rose-500">*</span>
                  ) : null}
                </label>
                <input
                  id="sub-price"
                  type="number"
                  min="1"
                  max="10000000"
                  step="0.01"
                  disabled={pricingModel === "free"}
                  value={pricingModel === "free" ? "0.00" : pricePhp}
                  onChange={(e) => setPricePhp(e.target.value)}
                  placeholder="499.00"
                  className={`${inputClass} disabled:bg-[#f2f6fa]`}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sub-license-type" className={labelClass}>
                  License Type
                </label>
                <select
                  id="sub-license-type"
                  value={licenseType}
                  onChange={(e) => setLicenseType(e.target.value)}
                  className={inputClass}
                >
                  {STORE_LICENSE_TYPES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="sub-licensing-info" className={labelClass}>
                  Licensing Information
                </label>
                <input
                  id="sub-licensing-info"
                  type="text"
                  maxLength={1500}
                  value={licensingDescription}
                  onChange={(e) => setLicensingDescription(e.target.value)}
                  placeholder="Seat limits, commercial terms, or activation notes"
                  className={inputClass}
                />
              </div>
            </div>
          </fieldset>

          {/* SECTION 5: Support Information & IP Compliance */}
          <fieldset className="space-y-4 border-t border-[#ebf1f7] pt-5">
            <legend className="text-xs font-bold uppercase tracking-[0.16em] text-[#3876a8]">
              5. Support &amp; Compliance
            </legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="sub-support-email" className={labelClass}>
                  Support Email Address{" "}
                  {!isAdmin ? <span className="text-rose-500">*</span> : null}
                </label>
                <input
                  id="sub-support-email"
                  type="email"
                  maxLength={254}
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  placeholder="support@domain.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="sub-doc-url" className={labelClass}>
                  Documentation URL
                </label>
                <input
                  id="sub-doc-url"
                  type="url"
                  maxLength={500}
                  value={documentationUrl}
                  onChange={(e) => setDocumentationUrl(e.target.value)}
                  placeholder="https://docs..."
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="sub-support-web" className={labelClass}>
                  Support Website{" "}
                  <span className="font-normal text-[#748aa0]">(optional)</span>
                </label>
                <input
                  id="sub-support-web"
                  type="url"
                  maxLength={500}
                  value={supportWebsiteUrl}
                  onChange={(e) => setSupportWebsiteUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
            </div>

            {!isAdmin ? (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#dce6f0] bg-[#f7fafd] p-3.5 text-xs leading-5 text-[#2d455e]">
                <input
                  type="checkbox"
                  checked={copyrightConfirmed}
                  onChange={(e) => setCopyrightConfirmed(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 rounded border-[#b8cde0] accent-[#00234b]"
                />
                <span>
                  I confirm that I own the rights or have legal authorization to
                  distribute this software and its media assets, and that this
                  submission contains no malware or unauthorized code.
                </span>
              </label>
            ) : null}
          </fieldset>
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e8eff6] bg-[#fafcfe] px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(submittingAction)}
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#d6e2ee] bg-white px-4 py-2 text-sm font-semibold text-[#3c546e] transition-colors hover:bg-[#f2f6fb] disabled:opacity-50"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => submitWithAction("draft")}
              disabled={Boolean(submittingAction)}
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-[#b7cce0] bg-white px-4 py-2 text-sm font-semibold text-[#00234b] transition-colors hover:bg-[#edf4fc] disabled:opacity-50"
            >
              {submittingAction === "draft" ? "Saving..." : "Save as Draft"}
            </button>

            {isAdmin ? (
              <button
                type="button"
                onClick={() => submitWithAction("publish")}
                disabled={Boolean(submittingAction)}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154775] disabled:opacity-60"
              >
                {submittingAction === "publish"
                  ? "Publishing..."
                  : "Publish Official Product"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => submitWithAction("submit")}
                disabled={Boolean(submittingAction)}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#00234b] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#154775] disabled:opacity-60"
              >
                {submittingAction === "submit"
                  ? "Submitting..."
                  : "Submit for Review"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
