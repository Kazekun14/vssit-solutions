"use client";

import Link from "./top-navigation-link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AUTH_CHANGE_EVENT,
  notifyAuthChange,
  type AuthUser,
  type ClientAuthContext,
} from "@/lib/auth-client";

export function HeaderNavigation() {
  const pathname = usePathname();
  const isProductsPage =
    pathname === "/products" || pathname.startsWith("/products/");
  const isBlogPage = pathname === "/blog";
  const isAboutPage = pathname === "/about-us";
  const isContactPage = pathname === "/contact-us";
  const isFaqsPage = pathname === "/faqs";
  const isTermsPage = pathname === "/terms-and-conditions";
  const isPrivacyPage = pathname === "/privacy-policy";
  const isAuthPage =
    pathname === "/sign-up" ||
    pathname.startsWith("/sign-up/") ||
    pathname === "/sign-in" ||
    pathname.startsWith("/sign-in/");
  const isCheckoutPage =
    pathname === "/checkout" || pathname.startsWith("/checkout/");

  return (
    <header
      className={`relative z-30 h-[64px] ${
        isProductsPage
          ? "bg-[#d6e5f3]"
          : isBlogPage ||
              isAboutPage ||
              isContactPage ||
              isFaqsPage ||
              isTermsPage ||
              isPrivacyPage ||
              pathname === "/account"
            ? "bg-[#EEF4FC]"
            : isAuthPage || isCheckoutPage
              ? "header-on-white bg-white"
              : ""
      }`}
    >
      <Navigation pathname={pathname} />
    </header>
  );
}

function Navigation({ pathname }: { pathname: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [authStatus, setAuthStatus] = useState<
    "loading" | "authenticated" | "unauthenticated"
  >("loading");
  const [authCtx, setAuthCtx] = useState<ClientAuthContext | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const menuButton = useRef<HTMLButtonElement>(null);
  const accountMenuRef = useRef<HTMLLIElement>(null);

  const activeLink =
    pathname === "/"
      ? 0
      : pathname === "/products" || pathname.startsWith("/products/")
      ? 1
      : pathname === "/services" || pathname.startsWith("/services/")
      ? 2
      : pathname === "/blog" || pathname.startsWith("/blog/")
      ? 3
      : -1;
  const [previousPathname, setPreviousPathname] = useState(pathname);
  if (previousPathname !== pathname) {
    setPreviousPathname(pathname);
    setOpen(false);
    setAccountMenuOpen(false);
  }
  const linkStyle =
    "header-nav-link inline-flex h-12 items-center justify-center whitespace-nowrap rounded px-5";

  useEffect(() => {
    let active = true;

    async function loadCurrentAuth() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!active) return;
        if (!res.ok) {
          setAuthCtx(null);
          setAuthStatus("unauthenticated");
          return;
        }
        const data = (await res.json()) as ClientAuthContext;
        if (!active) return;
        if (data.user) {
          setAuthCtx(data);
          setAuthStatus("authenticated");
        } else {
          setAuthCtx(null);
          setAuthStatus("unauthenticated");
        }
      } catch {
        if (active) {
          setAuthCtx(null);
          setAuthStatus("unauthenticated");
        }
      }
    }

    void loadCurrentAuth();

    const handleAuthChange = (event: Event) => {
      const custom = event as CustomEvent<AuthUser | null>;
      if (!custom.detail) {
        setAuthCtx(null);
        setAuthStatus("unauthenticated");
        setAccountMenuOpen(false);
      } else {
        void loadCurrentAuth();
      }
    };
    window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
    };
  }, []);

  // Close account dropdown on outside click
  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [accountMenuOpen]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
      setAuthCtx(null);
      setAuthStatus("unauthenticated");
      setAccountMenuOpen(false);
      setOpen(false);
      notifyAuthChange(null);
      if (pathname === "/account") {
        router.push("/");
      }
    } finally {
      setSigningOut(false);
    }
  }

  const user = authCtx?.user ?? null;

  const sellerMenuItem = (() => {
    if (!authCtx) {
      return null;
    }
    if (authCtx.isAdmin) {
      return { label: "Admin Moderation", href: "/products?action=admin" };
    }
    if (authCtx.isApprovedSeller) {
      return { label: "Seller Dashboard", href: "/products?action=submissions" };
    }
    if (authCtx.sellerProfile?.status === "pending") {
      return {
        label: "Seller Status (Pending)",
        href: "/products?action=submit",
      };
    }
    if (authCtx.sellerProfile?.status === "rejected") {
      return {
        label: "Seller Application Feedback",
        href: "/products?action=submit",
      };
    }
    if (authCtx.sellerProfile?.status === "suspended") {
      return {
        label: "Seller Account Status",
        href: "/products?action=submit",
      };
    }
    return null;
  })();

  const initials = user
    ? `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase() || "U"
    : "";

  return (
    <nav
      className="h-full font-sans text-base font-semibold leading-[26px] text-[#333333]"
      aria-label="Main navigation"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          if (accountMenuOpen) {
            setAccountMenuOpen(false);
            accountMenuRef.current?.querySelector("button")?.focus();
          } else if (open) {
            setOpen(false);
            menuButton.current?.focus();
          }
        }
      }}
    >
      <div className="relative mx-auto flex h-full w-full max-w-[1568px] items-center justify-between gap-4 pl-6 pr-3 lg:justify-start lg:px-16">
        <Link
          href="/"
          className="flex h-10 min-w-0 items-center gap-1.5 rounded-md text-[#333333] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#333333] lg:h-11 lg:gap-[7px]"
          aria-label="VisualSec home"
          onClick={() => setOpen(false)}
        >
          <span className="flex size-10 shrink-0 items-center justify-center lg:size-11">
            <Image
              src="/vssit-solutions-logo.svg"
              alt="VisualSec logo"
              width={44}
              height={44}
              className="size-10 object-contain lg:size-11"
            />
          </span>
          <span className="truncate text-lg font-extrabold leading-none tracking-tight text-[#333333]">
            VisualSec
          </span>
        </Link>

        <button
          ref={menuButton}
          type="button"
          className="flex size-11 items-center justify-center rounded-md border border-black/15 text-[#333333] transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#333333] lg:hidden"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="main-menu"
          onClick={() => setOpen(!open)}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path
              d={
                open
                  ? "M6 6l12 12M6 18L18 6"
                  : "M4 6h16M4 12h16M4 18h16"
              }
            />
          </svg>
        </button>

        <div
          id="main-menu"
          className={`${
            open ? "flex" : "hidden"
          } absolute inset-x-0 top-full max-lg:max-h-[calc(100dvh-5rem)] max-lg:overflow-y-auto flex-col gap-3 border-b border-black/10 bg-white/95 p-4 shadow-lg backdrop-blur-md lg:contents`}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) {
              setOpen(false);
              setAccountMenuOpen(false);
            }
          }}
        >
          <ul
            className="header-nav-links relative flex flex-col gap-1 lg:ml-auto lg:flex-row lg:items-center lg:gap-4"
            aria-label="Main pages"
          >
            {["Home", "Products", "Services", "Blog"].map((label, index) => (
              <li key={label}>
                <Link
                  href={["/", "/products", "/services", "/blog"][index]}
                  aria-current={activeLink === index ? "page" : undefined}
                  className={linkStyle}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>

          <span
            aria-hidden="true"
            className="hidden h-6 w-px shrink-0 bg-black/15 lg:block"
          />

          <ul
            className="flex flex-col gap-2 border-t border-black/10 pt-3 lg:flex-row lg:items-center lg:border-0 lg:pt-0"
            aria-label="Account"
          >
            {authStatus === "loading" ? (
              <li aria-hidden="true" className="flex items-center">
                <span className="block h-9 w-[148px] animate-pulse rounded-md bg-black/10" />
              </li>
            ) : authStatus === "authenticated" && user ? (
              <li ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  className="inline-flex w-full cursor-pointer items-center justify-between gap-3 rounded-full border border-[#dce5ef] bg-white py-1 pl-1 pr-3 text-sm font-semibold text-[#00234b] transition-colors hover:border-[#a9c9f5] focus-visible:outline-2 focus-visible:outline-[#0064e0] aria-expanded:border-[#a9c9f5] aria-expanded:ring-2 aria-expanded:ring-blue-100 lg:w-auto"
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-8 items-center justify-center rounded-full bg-[#0064e0] text-[11px] font-bold text-white"
                    >
                      {initials}
                    </span>
                    <span>My Account</span>
                  </span>
                  <svg
                    className={`size-4 text-black/70 transition-transform duration-200 ${
                      accountMenuOpen ? "rotate-180" : ""
                    }`}
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>

                {accountMenuOpen ? (
                  <div
                    className="mt-2 w-full rounded-2xl border border-[#e3eaf2] bg-white p-2 text-[13px] font-medium leading-5 text-[#334860] lg:absolute lg:right-0 lg:top-full lg:mt-3 lg:max-h-[calc(100dvh-6rem)] lg:w-[304px] lg:overflow-y-auto lg:shadow-[0_12px_36px_-10px_rgba(0,35,75,0.18)]"
                  >
                    <Link
                      href="/account?tab=profile"
                      aria-label="My Profile"
                      className="group mb-2 flex items-center gap-3 rounded-xl bg-[#f1f6fd] p-3 hover:bg-[#e6f0ff] focus-visible:outline-[#0064e0]"
                    >
                      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#00234b] text-sm font-semibold text-white">
                        {initials}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-[#00234b]">
                          {user.firstName} {user.lastName}
                        </span>
                        <span className="block truncate text-xs text-[#526477]" title={user.email}>
                          {user.email}
                        </span>
                        <span className="mt-1 block text-xs font-semibold text-[#0064e0] group-hover:underline">View profile</span>
                      </span>
                    </Link>
                    {[
                      { label: "My Products", href: "/account?tab=products", path: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" },
                      { label: "My Licenses", href: "/account?tab=licenses", path: "M9 12a6.5 6.5 0 1 1 3 3l-2 2H7v3H3v-2z M16 8h.1" },
                      { label: "Downloads", href: "/account?tab=downloads", path: "M12 3v12m-5-5 5 5 5-5 M4 16v4h16v-4" },
                      { label: "Order History", href: "/account?tab=orders", path: "M5 3h14v18l-4-2-3 2-3-2-4 2z M9 8h6M9 12h5" },
                      ...(sellerMenuItem ? [{ ...sellerMenuItem, path: "M3 10l2-7h14l2 7a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0 M5 13v8h14v-8 M10 21v-5h4v5", divider: true }] : []),
                      { label: "Account Settings", href: "/account?tab=settings", path: "M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0" },
                    ].map((item) => (
                      <div key={item.href} className={"divider" in item ? "mt-2 border-t border-[#eaf0f7] pt-2" : undefined}>
                        <Link
                          href={item.href}
                          className="flex min-h-11 items-center gap-3 rounded-lg px-3 transition-colors hover:bg-[#f1f6fd] hover:text-[#0064e0] focus-visible:outline-[#0064e0] lg:min-h-10"
                        >
                          <MenuIcon path={item.path} />
                          {item.label}
                        </Link>
                      </div>
                    ))}
                    <div className="mt-2 border-t border-[#eaf0f7] pt-2">
                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50 lg:min-h-10"
                      >
                        <MenuIcon path="M10 4H4v16h6 M9 12h12m-5-5 5 5-5 5" />
                        {signingOut ? "Signing out..." : "Sign Out"}
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            ) : (
              <li className="flex items-center gap-4">
                <Link
                  href="/sign-in"
                  className="header-sign-in inline-flex h-12 cursor-pointer items-center justify-center whitespace-nowrap rounded px-5 text-base font-semibold leading-[26px] text-[#333333]"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up"
                  className="header-sign-up inline-flex h-12 cursor-pointer items-center justify-center whitespace-nowrap rounded border border-transparent px-5 text-base font-semibold leading-[26px] text-white"
                >
                  Sign up
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

function MenuIcon({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" className="size-[18px] shrink-0" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}
