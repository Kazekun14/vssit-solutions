"use client";

import Link from "./top-navigation-link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function HeaderNavigation() {
  const pathname = usePathname();

  return (
    <header className="fixed inset-x-0 top-0 z-30 h-[64px]">
      <Navigation pathname={pathname} />
    </header>
  );
}

function Navigation({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const linksRef = useRef<HTMLUListElement>(null);
  const indicatorRef = useRef<HTMLLIElement>(null);
  const meteorAnimation = useRef<Animation | null>(null);
  const indicatorTarget = useRef<{ x: number; y: number; width: number } | null>(null);
  const activeLink = pathname === "/" ? 0 : pathname === "/products" || pathname.startsWith("/products/") ? 1 : pathname === "/services" || pathname.startsWith("/services/") ? 2 : pathname === "/blog" || pathname.startsWith("/blog/") ? 3 : -1;
  const [previewLink, setPreviewLink] = useState<number | null>(null);
  const [previousPathname, setPreviousPathname] = useState(pathname);
  if (previousPathname !== pathname) {
    setPreviousPathname(pathname);
    setOpen(false);
    setPreviewLink(null);
  }
  const selectedLink = previewLink ?? activeLink;
  const linkStyle = "header-nav-link";

  useEffect(() => {
    const list = linksRef.current;
    if (!list) return;
    const updateIndicator = () => {
      const link = list.querySelectorAll<HTMLAnchorElement>("a")[selectedLink];
      const indicator = indicatorRef.current;
      const shape = indicator?.firstElementChild as HTMLElement | null;
      if (!indicator || !shape) return;
      const wasHidden = indicator.style.visibility !== "visible";
      indicator.style.visibility = link ? "visible" : "hidden";
      if (!link || !link.offsetWidth) return;
      const target = { x: link.offsetLeft + 12, y: link.offsetTop + link.offsetHeight - 2, width: link.offsetWidth - 24 };
      const previous = indicatorTarget.current;
      if (!wasHidden && previous && previous.x === target.x && previous.y === target.y && previous.width === target.width) return;

      // Read the rendered position so rapid reversals follow the moving underline.
      const currentX = new DOMMatrixReadOnly(getComputedStyle(indicator).transform).m41;
      const currentShape = getComputedStyle(shape).clipPath;
      meteorAnimation.current?.cancel();
      const rounded = "polygon(0% 0%, 100% 0%, 100% 50%, 100% 100%, 0% 100%, 0% 50%)";
      const rightward = target.x > currentX;
      const tapered = rightward
        ? "polygon(24% 0%, 100% 0%, 100% 50%, 100% 100%, 24% 100%, 0% 50%)"
        : "polygon(0% 0%, 76% 0%, 100% 50%, 76% 100%, 0% 100%, 0% 50%)";
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (wasHidden && !reducedMotion) {
        // A hidden underline may already be at this link; animate its reveal too.
        meteorAnimation.current = shape.animate([
          { opacity: 0, transform: "scaleX(0)", clipPath: rounded },
          { opacity: 1, transform: "scaleX(1)", clipPath: rounded },
        ], { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      } else if (previous && Math.abs(target.x - currentX) > 1 && !reducedMotion) {
        meteorAnimation.current = shape.animate([
          { clipPath: currentShape === "none" ? rounded : currentShape, offset: 0 },
          { clipPath: tapered, offset: 0.25 },
          { clipPath: tapered, offset: 0.55 },
          { clipPath: rounded, offset: 1 },
        ], { duration: 360, easing: "ease-in-out" });
      }
      list.style.setProperty("--indicator-x", `${target.x}px`);
      list.style.setProperty("--indicator-y", `${target.y}px`);
      list.style.setProperty("--indicator-width", `${target.width}px`);
      indicatorTarget.current = target;
    };
    updateIndicator();
    const observer = new ResizeObserver(updateIndicator);
    observer.observe(list);
    list.querySelectorAll("a").forEach(link => observer.observe(link));
    return () => observer.disconnect();
  }, [selectedLink, open]);

  useEffect(() => () => meteorAnimation.current?.cancel(), []);

  return <nav className="h-full border-b border-white/10 bg-[#00234b] font-sans text-sm font-medium text-white" aria-label="Main navigation"
    onKeyDown={event => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        menuButton.current?.focus();
      }
    }}>
    <div className="relative flex h-full w-full items-center justify-between gap-4 px-[120px] max-[1024px]:px-3 lg:grid lg:grid-cols-[1fr_auto_1fr]">
      <Link href="/" className="flex min-w-0 items-center gap-2 rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:gap-3 lg:justify-self-start" aria-label="VSSIT Solutions home" onClick={() => setOpen(false)}>
        <span className="flex size-9 shrink-0 items-center justify-center p-0.5">
          <Image src="/vssit-solutions-logo.svg" alt="VSSIT Solutions logo" width={32} height={32} className="size-8 object-contain" />
        </span>
        <span className="truncate font-[family-name:var(--font-bebas-neue)] text-xl font-normal tracking-wide">VSSIT Solutions</span>
      </Link>
      <button ref={menuButton} type="button" className="flex size-11 items-center justify-center rounded-md border border-white/20 text-white/80 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:hidden" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="main-menu" onClick={() => setOpen(!open)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
          <path d={open ? "M6 6l12 12M6 18L18 6" : "M4 6h16M4 12h16M4 18h16"} />
        </svg>
      </button>
      <div id="main-menu" className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-3 border-b border-white/10 bg-[#00234b] p-4 shadow-lg lg:contents`} onClick={event => {
        if ((event.target as HTMLElement).closest("a")) setOpen(false);
      }}>
        <ul ref={linksRef} className="header-nav-links relative flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-2" aria-label="Main pages"
          onPointerLeave={() => setPreviewLink(null)}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPreviewLink(null); }}
          onPointerOver={event => {
            const link = (event.target as HTMLElement).closest("a");
            if (link) setPreviewLink(Array.from(event.currentTarget.querySelectorAll("a")).indexOf(link));
          }}
          onFocus={event => {
            const link = (event.target as HTMLElement).closest("a");
            if (link) setPreviewLink(Array.from(event.currentTarget.querySelectorAll("a")).indexOf(link));
          }}>
          {["Home", "Products", "Services", "Blog"].map((label, index) => (
            <li key={label}><Link href={["/", "/products", "/services", "/blog"][index]} aria-current={activeLink === index ? "page" : undefined} className={linkStyle}>{label}</Link></li>
          ))}
          <li ref={indicatorRef} className="header-nav-indicator" aria-hidden="true"><span /></li>
        </ul>
        <ul className="flex items-center gap-2 border-t border-white/10 pt-3 lg:justify-self-end lg:border-0 lg:pt-0" aria-label="Account">
          <li><span className="header-sign-in block cursor-pointer rounded-md px-3 py-2">Sign in</span></li>
          <li><span className="header-sign-up block cursor-pointer rounded-md border border-transparent px-4 py-2 text-[#00234b]">Sign up</span></li>
        </ul>
      </div>
    </div>
  </nav>;
}
