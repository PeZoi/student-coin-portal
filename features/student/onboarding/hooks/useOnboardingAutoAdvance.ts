"use client";

import { useEffect } from "react";
import { UserRole } from "@/constants";
import { useUserStore } from "@/stores/useUserStore";
import {
  ONBOARDING_SPECIAL_SELECTORS,
  ONBOARDING_TIMING,
} from "../constants/tourConfig";
import { OnboardingStepConfig } from "../constants/tourSteps";
import { OnboardingMode } from "../stores/useStudentOnboardingStore";

interface UseOnboardingAutoAdvanceParams {
  mode: OnboardingMode;
  isTourActive: boolean;
  pathname: string;
  effectiveRoute: string;
  currentStep: OnboardingStepConfig;
  visibleSteps: readonly OnboardingStepConfig[];
  resolvedStepIndex: number;
  totalSteps: number;
  hasCompletedOnboarding: boolean | null;
  isDemoSpinning: boolean;
  hasDoneDemoSpin: boolean;
  openWelcome: () => void;
  setCurrentStepId: (stepId: string) => void;
  navigateTo: (route: string) => void;
}

/**
 * Micro-Hook: Điều phối các tác vụ tự động (bật Popup chào mừng, tự chuyển bước khi chuyển trang/click/quay thử)
 */
export function useOnboardingAutoAdvance({
  mode,
  isTourActive,
  pathname,
  effectiveRoute,
  currentStep,
  visibleSteps,
  resolvedStepIndex,
  totalSteps,
  hasCompletedOnboarding,
  isDemoSpinning,
  hasDoneDemoSpin,
  openWelcome,
  setCurrentStepId,
  navigateTo,
}: UseOnboardingAutoAdvanceParams) {
  const student = useUserStore((s) => s.student);

  // Ưu tiên trạng thái từ Server DB; fallback sang profile vừa đăng nhập/rehydrate để không delay UX cho học sinh mới
  const resolvedCompletedStatus =
    hasCompletedOnboarding ??
    (student?.role === UserRole.STUDENT &&
    student.has_completed_onboarding === false
      ? false
      : null);

  // 1. Tự động bật Popup Chào Mừng cho học sinh mới
  useEffect(() => {
    if (resolvedCompletedStatus === false && mode === "idle") {
      const timer = window.setTimeout(
        openWelcome,
        ONBOARDING_TIMING.WELCOME_DELAY_MS
      );
      return () => window.clearTimeout(timer);
    }
  }, [resolvedCompletedStatus, mode, openWelcome]);

  // 2. Tự tiến bước khi bé bấm điều hướng sang trang đích hoặc đồng bộ route
  useEffect(() => {
    if (!isTourActive) return;

    if (
      currentStep.autoAdvanceOnNavigateTo &&
      pathname === currentStep.autoAdvanceOnNavigateTo &&
      resolvedStepIndex < totalSteps - 1
    ) {
      const nextStep = visibleSteps[resolvedStepIndex + 1];
      if (nextStep) {
        const timer = window.setTimeout(() => {
          setCurrentStepId(nextStep.id);
        }, ONBOARDING_TIMING.NAVIGATE_ADVANCE_DELAY_MS);
        return () => window.clearTimeout(timer);
      }
    }

    if (currentStep.route !== "*" && pathname !== currentStep.route) {
      navigateTo(currentStep.route);
    }
  }, [
    isTourActive,
    pathname,
    currentStep.route,
    currentStep.autoAdvanceOnNavigateTo,
    resolvedStepIndex,
    totalSteps,
    visibleSteps,
    setCurrentStepId,
    navigateTo,
  ]);

  // 3. Tự tiến bước khi bước yêu cầu chạm trực tiếp vào phần tử trên cùng trang
  useEffect(() => {
    if (
      !isTourActive ||
      !currentStep.autoAdvanceOnTargetClick ||
      pathname !== effectiveRoute ||
      resolvedStepIndex >= totalSteps - 1
    ) {
      return;
    }

    const handleDocumentClick = (e: MouseEvent) => {
      const targetEl = document.querySelector(currentStep.targetSelector);
      const clickedNode = e.target as Node | null;
      if (!targetEl || !clickedNode || !targetEl.contains(clickedNode)) return;

      const clickableItem = targetEl.matches(
        ONBOARDING_SPECIAL_SELECTORS.CLICKABLE_ELEMENTS
      )
        ? targetEl
        : (clickedNode as HTMLElement).closest?.(
            ONBOARDING_SPECIAL_SELECTORS.CLICKABLE_ELEMENTS
          );

      if (
        clickableItem &&
        (clickableItem === targetEl || targetEl.contains(clickableItem))
      ) {
        const nextStep = visibleSteps[resolvedStepIndex + 1];
        if (nextStep) {
          window.setTimeout(() => {
            setCurrentStepId(nextStep.id);
          }, ONBOARDING_TIMING.TARGET_CLICK_ADVANCE_DELAY_MS);
        }
      }
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () =>
      document.removeEventListener("click", handleDocumentClick, true);
  }, [
    isTourActive,
    currentStep.autoAdvanceOnTargetClick,
    currentStep.targetSelector,
    effectiveRoute,
    pathname,
    resolvedStepIndex,
    totalSteps,
    visibleSteps,
    setCurrentStepId,
  ]);

  // 4. Tự tiến bước sau khi quay thử vòng quay kết thúc
  useEffect(() => {
    if (
      !isTourActive ||
      currentStep.actionType !== "demo_spin" ||
      !hasDoneDemoSpin ||
      isDemoSpinning ||
      resolvedStepIndex >= totalSteps - 1
    ) {
      return;
    }

    const nextStep = visibleSteps[resolvedStepIndex + 1];
    if (!nextStep) return;

    const timer = window.setTimeout(() => {
      setCurrentStepId(nextStep.id);
    }, ONBOARDING_TIMING.DEMO_SPIN_ADVANCE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [
    isTourActive,
    currentStep.actionType,
    hasDoneDemoSpin,
    isDemoSpinning,
    resolvedStepIndex,
    totalSteps,
    visibleSteps,
    setCurrentStepId,
  ]);
}
