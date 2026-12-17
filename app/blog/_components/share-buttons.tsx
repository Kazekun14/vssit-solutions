"use client";

import { useState } from "react";

interface ShareButtonsProps {
  title: string;
  label?: string;
}

export function ShareButtons({
  title,
  label = "Share",
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  function getShareUrl(): string {
    if (typeof window === "undefined") return "";
    return window.location.href;
  }

  async function handleCopyLink() {
    const url = getShareUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored silently if clipboard is unavailable
    }
  }

  function openShareWindow(targetUrl: string) {
    window.open(targetUrl, "_blank", "noopener,noreferrer,width=640,height=520");
  }

  async function handleNativeShare() {
    const url = getShareUrl();
    if (typeof navigator !== "undefined" && navigator.share && url) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await handleCopyLink();
  }

  const buttonCls =
    "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#d6e2ee] bg-white px-3 py-1.5 text-xs font-semibold text-[#00234b] transition-colors hover:border-[#245e91] hover:bg-[#f4f8fc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d5592]";

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={label}>
      <span className="mr-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#526477]">
        {label}
      </span>
      <button type="button" onClick={handleCopyLink} className={buttonCls}>
        {copied ? "Link copied" : "Copy link"}
      </button>
      <button
        type="button"
        onClick={() => {
          const url = encodeURIComponent(getShareUrl());
          const text = encodeURIComponent(title);
          openShareWindow(
            `https://www.linkedin.com/sharing/share-offsite/?url=${url}&title=${text}`
          );
        }}
        className={buttonCls}
      >
        LinkedIn
      </button>
      <button
        type="button"
        onClick={() => {
          const url = encodeURIComponent(getShareUrl());
          const text = encodeURIComponent(title);
          openShareWindow(
            `https://twitter.com/intent/tweet?url=${url}&text=${text}`
          );
        }}
        className={buttonCls}
      >
        X
      </button>
      <button
        type="button"
        onClick={() => {
          const url = encodeURIComponent(getShareUrl());
          openShareWindow(
            `https://www.facebook.com/sharer/sharer.php?u=${url}`
          );
        }}
        className={buttonCls}
      >
        Facebook
      </button>
      <button
        type="button"
        onClick={handleNativeShare}
        className={`${buttonCls} sm:hidden`}
      >
        More
      </button>
    </div>
  );
}
