"use client";

import Image from "next/image";

interface ProductIconProps {
  name: string;
  category: string;
  iconUrl: string;
  variant?: "banner" | "thumb" | "tile";
  sizes?: string;
  priority?: boolean;
}

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "VS";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

const CATEGORY_GRADIENTS: Record<string, string> = {
  "IPTV & Media": "from-[#0b3968] via-[#1c5c96] to-[#3876a8]",
  "ISP & Billing": "from-[#00234b] via-[#174b80] to-[#2e6ea6]",
  "AI & Automation": "from-[#0a2f5c] via-[#1d5592] to-[#3d82bd]",
  "Network Security": "from-[#08294d] via-[#144775] to-[#2b689c]",
  "Developer Tools": "from-[#0f2f52] via-[#245e91] to-[#4783b5]",
  Utilities: "from-[#123961] via-[#296396] to-[#4f89ba]",
  Other: "from-[#0d3157] via-[#21578a] to-[#3e79ac]",
};

export function ProductIcon({
  name,
  category,
  iconUrl,
  variant = "banner",
  sizes,
  priority = false,
}: ProductIconProps) {
  const isDynamic = iconUrl.startsWith("/api/") || iconUrl.startsWith("blob:");

  if (iconUrl) {
    return (
      <Image
        src={iconUrl}
        alt={`${name} product artwork`}
        fill
        unoptimized={isDynamic}
        priority={priority}
        sizes={
          sizes ??
          (variant === "thumb" || variant === "tile"
            ? "96px"
            : "(min-width: 1280px) 360px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw")
        }
        className={
          variant === "tile"
            ? "object-cover transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none"
            : variant === "thumb"
              ? "object-contain p-1.5"
              : "object-contain p-3.5 transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
        }
      />
    );
  }

  const gradient = CATEGORY_GRADIENTS[category] ?? CATEGORY_GRADIENTS.Other;
  const initials = getInitials(name);

  if (variant === "thumb" || variant === "tile") {
    return (
      <div
        aria-hidden="true"
        className={`flex size-full items-center justify-center bg-gradient-to-br ${gradient} text-lg font-bold tracking-tight text-white shadow-inner ${
          variant === "tile" ? "rounded" : "rounded-xl"
        }`}
      >
        {initials}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex size-full flex-col items-center justify-center gap-2.5 bg-[linear-gradient(145deg,#f4f8fd,#e8f0f9)] px-4"
    >
      <div
        className={`flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-xl font-bold tracking-tight text-white shadow-[0_10px_24px_-12px_rgba(0,35,75,0.55)]`}
      >
        {initials}
      </div>
      <span className="max-w-full truncate rounded-full border border-[#d6e3f0] bg-white/85 px-2.5 py-0.5 text-[11px] font-medium text-[#365472]">
        {category}
      </span>
    </div>
  );
}
