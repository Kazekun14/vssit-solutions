"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, type ComponentProps } from "react";
import { usePathname } from "next/navigation";

type TopNavigationLinkProps = Omit<ComponentProps<typeof Link>, "scroll" | "onNavigate">;

let pendingPath: string | null = null;

export function NavigationScrollReset() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    // Scroll only once the destination has committed, before it is painted.
    if (pendingPath === pathname) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    pendingPath = null;
  }, [pathname]);

  useEffect(() => {
    const cancelPendingReset = () => { pendingPath = null; };
    window.addEventListener("popstate", cancelPendingReset);
    return () => window.removeEventListener("popstate", cancelPendingReset);
  }, []);

  return null;
}

export default function TopNavigationLink(props: TopNavigationLinkProps) {
  return (
    <Link
      {...props}
      scroll={false}
      onNavigate={() => {
        const destination = typeof props.href === "string" ? props.href : props.href.pathname || "/";
        const pathname = new URL(destination, window.location.href).pathname;
        if (pathname === window.location.pathname) {
          pendingPath = null;
          window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        } else {
          pendingPath = pathname;
        }
      }}
    />
  );
}
