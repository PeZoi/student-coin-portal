"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  COACHMARK_LAYOUT,
  getCoachmarkCardWidth,
} from "../constants/tourConfig";
import { OnboardingPreferredSide } from "../constants/tourSteps";
import { computeCoachmarkPlacement } from "../utils/coachmarkPosition";
import { SpotlightRect } from "./useOnboardingSpotlight";

interface UseCoachmarkPlacementParams {
  isOpen: boolean;
  stepId: string;
  targetRect: SpotlightRect | null;
  viewport: { width: number; height: number };
  preferredSide?: OnboardingPreferredSide;
  hasInteractiveBadge: boolean;
}

/**
 * Micro-Hook: Đo chiều cao thực tế của Coachmark và tính tọa độ tooltip bám sát target
 */
export function useCoachmarkPlacement({
  isOpen,
  stepId,
  targetRect,
  viewport,
  preferredSide,
  hasInteractiveBadge,
}: UseCoachmarkPlacementParams) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [measuredHeight, setMeasuredHeight] = useState<number>(
    COACHMARK_LAYOUT.DEFAULT_HEIGHT
  );

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextHeight = Math.round(entry.contentRect.height);
      if (nextHeight > 0) {
        setMeasuredHeight((prev) =>
          Math.abs(prev - nextHeight) >= COACHMARK_LAYOUT.HEIGHT_DIFF_EPSILON_PX
            ? nextHeight
            : prev
        );
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen, stepId]);

  const cardWidth = getCoachmarkCardWidth(viewport.width);

  const placement = useMemo(
    () =>
      computeCoachmarkPlacement({
        targetRect,
        viewport,
        cardWidth,
        cardHeight: measuredHeight,
        preferredSide,
        hasInteractiveBadge,
      }),
    [
      targetRect,
      viewport,
      cardWidth,
      measuredHeight,
      preferredSide,
      hasInteractiveBadge,
    ]
  );

  const positionStyle = useMemo<CSSProperties>(() => {
    if (placement.side === "center") {
      return {
        width: `${placement.width}px`,
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
      };
    }

    return {
      width: `${placement.width}px`,
      top: `${placement.top}px`,
      left: `${placement.left}px`,
    };
  }, [placement]);

  return {
    cardRef,
    placement,
    positionStyle,
  };
}
