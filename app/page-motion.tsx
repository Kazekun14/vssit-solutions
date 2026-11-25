"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";

type MotionState = "in" | "out-above" | "out-below";

function getOutKeyframe(el: HTMLElement, direction: "out-above" | "out-below"): Keyframe {
  const kind = el.getAttribute("data-motion") || "up";
  const sign = direction === "out-above" ? -1 : 1;

  if (kind === "hero-media") {
    return {
      opacity: direction === "out-above" ? 0.3 : 0.25,
      transform:
        direction === "out-above"
          ? "translate3d(0, -16px, 0) scale(1.05)"
          : "translate3d(0, 0, 0) scale(1.07)",
      filter: "blur(4px)",
    };
  }

  if (kind === "card") {
    const y = direction === "out-above" ? -26 : 32;
    return {
      opacity: 0,
      transform: `translate3d(0, ${y}px, 0) scale(0.965)`,
      filter: "blur(5px)",
    };
  }

  if (kind === "scale") {
    const y = direction === "out-above" ? -24 : 28;
    return {
      opacity: 0,
      transform: `translate3d(0, ${y}px, 0) scale(0.96)`,
      filter: "blur(6px)",
    };
  }

  if (kind === "left") {
    const y = direction === "out-above" ? -18 : 14;
    return {
      opacity: 0,
      transform: `translate3d(-24px, ${y}px, 0) scale(0.985)`,
      filter: "blur(4px)",
    };
  }

  if (kind === "right") {
    const y = direction === "out-above" ? -18 : 14;
    return {
      opacity: 0,
      transform: `translate3d(24px, ${y}px, 0) scale(0.985)`,
      filter: "blur(4px)",
    };
  }

  const y = sign * (direction === "out-above" ? 24 : 26);
  return {
    opacity: 0,
    transform: `translate3d(0, ${y}px, 0) scale(0.98)`,
    filter: "blur(5px)",
  };
}

const IN_KEYFRAME: Keyframe = {
  opacity: 1,
  transform: "translate3d(0, 0, 0) scale(1)",
  filter: "blur(0px)",
};

export function PageMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const container = root.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const activeAnimations = new Map<HTMLElement, Animation>();
    const states = new Map<HTMLElement, MotionState>();
    let pageLeaveAnimation: Animation | undefined;
    let departure: ReturnType<typeof setTimeout> | undefined;
    let recovery: ReturnType<typeof setTimeout> | undefined;
    let initialTimer: ReturnType<typeof setTimeout> | undefined;
    let isInitialLoad = true;
    let leaving = false;

    const elements = Array.from(
      container.querySelectorAll<HTMLElement>("[data-motion]")
    );

    const cancelAll = () => {
      clearTimeout(departure);
      clearTimeout(recovery);
      pageLeaveAnimation?.cancel();
      pageLeaveAnimation = undefined;
      activeAnimations.forEach(anim => anim.cancel());
      activeAnimations.clear();
      leaving = false;
    };

    const transitionTo = (el: HTMLElement, nextState: MotionState, immediate = false) => {
      const prevState = states.get(el);
      if (prevState === nextState && !immediate) return;
      states.set(el, nextState);

      const prevAnim = activeAnimations.get(el);
      const computed = prevAnim ? getComputedStyle(el) : null;
      const currentSnapshot: Keyframe | null =
        computed && prevAnim && prevAnim.playState === "running"
          ? {
              opacity: Number(computed.opacity),
              transform: computed.transform === "none" ? "translate3d(0, 0, 0) scale(1)" : computed.transform,
              filter: computed.filter === "none" ? "blur(0px)" : computed.filter,
            }
          : null;

      prevAnim?.cancel();

      if (reducedMotion.matches) {
        const anim = el.animate([IN_KEYFRAME, IN_KEYFRAME], {
          duration: 0,
          fill: "forwards",
        });
        activeAnimations.set(el, anim);
        return;
      }

      const stagger = Number(el.getAttribute("data-stagger") || "0");
      const kind = el.getAttribute("data-motion") || "up";
      const isHero = el.hasAttribute("data-motion-hero");

      if (immediate) {
        const targetFrame =
          nextState === "in" ? IN_KEYFRAME : getOutKeyframe(el, nextState);
        const anim = el.animate([targetFrame, targetFrame], {
          duration: 0,
          fill: "forwards",
        });
        activeAnimations.set(el, anim);
        return;
      }

      if (nextState === "in") {
        const fromDirection = prevState === "out-above" ? "out-above" : "out-below";
        const startFrame = currentSnapshot ?? getOutKeyframe(el, fromDirection);
        const baseDelay = isInitialLoad && isHero ? 70 : 0;
        const delay = baseDelay + stagger * 85;
        const duration = kind === "hero-media" ? 1200 : 740;

        const anim = el.animate([startFrame, IN_KEYFRAME], {
          duration,
          delay,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "forwards",
        });
        activeAnimations.set(el, anim);
      } else {
        const startFrame = currentSnapshot ?? IN_KEYFRAME;
        const endFrame = getOutKeyframe(el, nextState);
        const delay = stagger * 25;

        const anim = el.animate([startFrame, endFrame], {
          duration: 480,
          delay,
          easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          fill: "forwards",
        });
        activeAnimations.set(el, anim);
      }
    };

    const topCutoff = 72;
    elements.forEach(el => {
      if (reducedMotion.matches) {
        transitionTo(el, "in", true);
        return;
      }
      const rect = el.getBoundingClientRect();
      const initialOut: "out-above" | "out-below" =
        rect.bottom <= topCutoff + 16 ? "out-above" : "out-below";
      transitionTo(el, initialOut, true);
    });

    const handleIntersect = (entry: IntersectionObserverEntry) => {
      if (reducedMotion.matches) return;
      const el = entry.target as HTMLElement;
      const ratio = entry.intersectionRatio;
      const enterThreshold = 0.14;
      const exitThreshold = 0.04;

      if (entry.isIntersecting && ratio >= enterThreshold) {
        transitionTo(el, "in");
      } else if (!entry.isIntersecting || ratio <= exitThreshold) {
        const rootTop = entry.rootBounds?.top ?? topCutoff;
        const nextOut: "out-above" | "out-below" =
          entry.boundingClientRect.top < rootTop + 24 ? "out-above" : "out-below";
        transitionTo(el, nextOut);
      }
    };

    const contentObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => handleIntersect(entry));
      },
      {
        rootMargin: "-72px 0px -8% 0px",
        threshold: [0, 0.04, 0.14, 0.35],
      }
    );

if (!reducedMotion.matches) {
      elements.forEach(el => {
        contentObserver.observe(el);
      });

      initialTimer = setTimeout(() => {
        isInitialLoad = false;
      }, 1100);
    }

    // External content links get a brief exit; shared navigation stays stationary.
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        reducedMotion.matches
      ) {
        return;
      }
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (
        !link ||
        !container.contains(link) ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      ) {
        return;
      }
      const destination = new URL(link.href, window.location.href);
      if (
        !["http:", "https:"].includes(destination.protocol) ||
        destination.origin === window.location.origin
      ) {
        return;
      }
      event.preventDefault();
      if (leaving) return;
      leaving = true;
      pageLeaveAnimation = container.animate(
        [
          { opacity: 1, transform: "translateY(0) scale(1)" },
          { opacity: 0, transform: "translateY(-8px) scale(0.99)" },
        ],
        { duration: 180, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }
      );
      departure = setTimeout(() => {
        window.location.assign(destination.href);
        recovery = setTimeout(cancelAll, 1500);
      }, 180);
    };

    document.addEventListener("click", onClick);
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        pageLeaveAnimation?.cancel();
        leaving = false;
      }
    };
    window.addEventListener("pageshow", onPageShow);

    const onReducedMotionChange = () => {
      contentObserver.disconnect();
      if (reducedMotion.matches) {
        elements.forEach(el => transitionTo(el, "in", true));
      } else {
        elements.forEach(el => {
          contentObserver.observe(el);
        });
      }
    };
    reducedMotion.addEventListener("change", onReducedMotionChange);

    return () => {
      clearTimeout(initialTimer);
      contentObserver.disconnect();
      document.removeEventListener("click", onClick);
      window.removeEventListener("pageshow", onPageShow);
      reducedMotion.removeEventListener("change", onReducedMotionChange);
      cancelAll();
    };
  }, [pathname]);

  return (
    <div ref={root} className="page-motion flex flex-1 flex-col">
      {children}
    </div>
  );
}
