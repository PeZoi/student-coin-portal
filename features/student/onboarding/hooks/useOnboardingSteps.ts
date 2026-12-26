"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  ONBOARDING_BREAKPOINTS,
  ONBOARDING_SPECIAL_SELECTORS,
} from "../constants/tourConfig";
import { ONBOARDING_TOUR_STEPS } from "../constants/tourSteps";

function subscribeWindowWidth(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("resize", onStoreChange);
  return () => window.removeEventListener("resize", onStoreChange);
}

function getIsDesktopNav(): boolean {
  if (typeof window === "undefined") return true;
  return window.innerWidth >= ONBOARDING_BREAKPOINTS.DESKTOP_NAV_MIN_WIDTH;
}

function getIsDesktopNavServer(): boolean {
  return true;
}

interface UseOnboardingStepsParams {
  currentStepId: string;
  pathname: string;
  isDemoSpinning: boolean;
  hasDoneDemoSpin: boolean;
}

/**
 * Micro-Hook: Lọc danh sách bước phù hợp kích thước màn hình và tính bước hiện tại
 */
export function useOnboardingSteps({
  currentStepId,
  pathname,
  isDemoSpinning,
  hasDoneDemoSpin,
}: UseOnboardingStepsParams) {
  const isDesktopNav = useSyncExternalStore(
    subscribeWindowWidth,
    getIsDesktopNav,
    getIsDesktopNavServer
  );

  const visibleSteps = useMemo(
    () =>
      ONBOARDING_TOUR_STEPS.filter((step) => {
        if (!step.viewportScope) return true;
        return step.viewportScope === "desktop_only"
          ? isDesktopNav
          : !isDesktopNav;
      }),
    [isDesktopNav]
  );

  const resolvedStepIndex = useMemo(() => {
    const idx = visibleSteps.findIndex((s) => s.id === currentStepId);
    return idx >= 0 ? idx : 0;
  }, [visibleSteps, currentStepId]);

  const currentStep = visibleSteps[resolvedStepIndex] ?? visibleSteps[0];
  const totalSteps = visibleSteps.length;
  const isFirstStep = resolvedStepIndex === 0;
  const isLastStep = resolvedStepIndex === totalSteps - 1;

  const effectiveTargetSelector =
    currentStep.actionType === "demo_spin" &&
    (isDemoSpinning || hasDoneDemoSpin)
      ? ONBOARDING_SPECIAL_SELECTORS.WHEEL_SPINNER_FULL
      : currentStep.targetSelector;

  const effectiveRoute =
    currentStep.route === "*" ? pathname : currentStep.route;

  return {
    visibleSteps,
    resolvedStepIndex,
    currentStep,
    totalSteps,
    isFirstStep,
    isLastStep,
    effectiveTargetSelector,
    effectiveRoute,
  };
}
