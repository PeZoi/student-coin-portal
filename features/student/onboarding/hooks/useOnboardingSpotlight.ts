"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ONBOARDING_TIMING,
  SPOTLIGHT_LAYOUT,
} from "../constants/tourConfig";

export interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface ViewportSize {
  width: number;
  height: number;
}

const DEFAULT_VIEWPORT: ViewportSize = { width: 1280, height: 800 };

function subscribeResize(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("resize", onStoreChange);
  return () => window.removeEventListener("resize", onStoreChange);
}

let cachedViewport: ViewportSize = DEFAULT_VIEWPORT;

function getViewportSnapshot(): ViewportSize {
  if (typeof window === "undefined") return DEFAULT_VIEWPORT;
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (cachedViewport.width === w && cachedViewport.height === h) {
    return cachedViewport;
  }
  cachedViewport = { width: w, height: h };
  return cachedViewport;
}

function getViewportServerSnapshot(): ViewportSize {
  return DEFAULT_VIEWPORT;
}

interface UseOnboardingSpotlightParams {
  isActive: boolean;
  stepId: string;
  route: string;
  pathname: string;
  targetSelector: string;
  padding?: number;
}

export function useOnboardingSpotlight({
  isActive,
  stepId,
  route,
  pathname,
  targetSelector,
  padding = SPOTLIGHT_LAYOUT.DEFAULT_PADDING,
}: UseOnboardingSpotlightParams) {
  const viewport = useSyncExternalStore(
    subscribeResize,
    getViewportSnapshot,
    getViewportServerSnapshot
  );

  const stepKey = `${stepId}:${route}:${pathname}:${targetSelector}`;
  const [measurement, setMeasurement] = useState<{
    key: string;
    rect: SpotlightRect | null;
    timedOut: boolean;
  }>({
    key: "",
    rect: null,
    timedOut: false,
  });

  useEffect(() => {
    if (!isActive || pathname !== route) return;

    let cancelled = false;
    let rafId = 0;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;
    let observedEl: Element | null = null;
    let hasScrolledToEl = false;

    const measureElement = (el: Element) => {
      if (cancelled) return;
      const domRect = el.getBoundingClientRect();
      if (domRect.width <= 0 || domRect.height <= 0) return;

      const edgePad = SPOTLIGHT_LAYOUT.EDGE_PADDING;
      const minSize = SPOTLIGHT_LAYOUT.MIN_CLAMPED_SIZE;
      const diffEpsilon = SPOTLIGHT_LAYOUT.DIFF_EPSILON_PX;
      const clampedLeft = Math.max(edgePad, domRect.left - padding);
      const clampedTop = Math.max(edgePad, domRect.top - padding);
      const maxWidth = window.innerWidth - clampedLeft - edgePad;
      const maxHeight = window.innerHeight - clampedTop - edgePad;

      const nextRect: SpotlightRect = {
        top: clampedTop,
        left: clampedLeft,
        width: Math.min(domRect.width + padding * 2, Math.max(minSize, maxWidth)),
        height: Math.min(domRect.height + padding * 2, Math.max(minSize, maxHeight)),
      };

      setMeasurement((prev) => {
        if (
          prev.key === stepKey &&
          prev.rect &&
          Math.abs(prev.rect.top - nextRect.top) < diffEpsilon &&
          Math.abs(prev.rect.left - nextRect.left) < diffEpsilon &&
          Math.abs(prev.rect.width - nextRect.width) < diffEpsilon &&
          Math.abs(prev.rect.height - nextRect.height) < diffEpsilon
        ) {
          return prev;
        }
        return { key: stepKey, rect: nextRect, timedOut: false };
      });
    };

    const scheduleMeasure = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = observedEl ?? document.querySelector(targetSelector);
        if (el) {
          measureElement(el);
        }
      });
    };

    const attachToElement = (el: Element) => {
      if (observedEl === el) return;
      observedEl = el;

      if (!hasScrolledToEl) {
        hasScrolledToEl = true;
        el.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "nearest",
        });
        window.setTimeout(
          scheduleMeasure,
          ONBOARDING_TIMING.SPOTLIGHT_SCROLL_SETTLE_MS
        );
      }

      measureElement(el);

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver?.disconnect();
        resizeObserver = new ResizeObserver(scheduleMeasure);
        resizeObserver.observe(el);
      }
    };

    const findTarget = () => {
      const el = document.querySelector(targetSelector);
      if (el) {
        attachToElement(el);
        return true;
      }
      return false;
    };

    // Chờ DOM xuất hiện (hỗ trợ route đang Suspense streaming hoặc mở Sheet trên Mobile)
    const initialTimer = window.setTimeout(() => {
      if (!cancelled && !findTarget()) {
        mutationObserver = new MutationObserver(() => {
          if (findTarget()) {
            mutationObserver?.disconnect();
          }
        });
        mutationObserver.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
        });
      }
    }, ONBOARDING_TIMING.SPOTLIGHT_INITIAL_DELAY_MS);

    // Fallback an toàn nếu phần tử không tồn tại để Tour không bị kẹt
    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled && !observedEl) {
        setMeasurement({ key: stepKey, rect: null, timedOut: true });
      }
    }, ONBOARDING_TIMING.SPOTLIGHT_FALLBACK_TIMEOUT_MS);

    window.addEventListener("scroll", scheduleMeasure, true);
    window.addEventListener("resize", scheduleMeasure);

    return () => {
      cancelled = true;
      window.clearTimeout(initialTimer);
      window.clearTimeout(fallbackTimer);
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener("scroll", scheduleMeasure, true);
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [isActive, pathname, route, targetSelector, padding, stepKey]);

  const isRouteReady = pathname === route;
  const targetRect =
    isActive && isRouteReady && measurement.key === stepKey
      ? measurement.rect
      : null;
  const isWaitingForTarget =
    isActive &&
    (!isRouteReady ||
      (measurement.key !== stepKey && !measurement.timedOut));

  return {
    targetRect,
    isWaitingForTarget,
    viewport,
  };
}
