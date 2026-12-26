"use client";

import { useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStudentOnboardingStore } from "../stores/useStudentOnboardingStore";
import { useCoachmarkPlacement } from "./useCoachmarkPlacement";
import { useOnboardingActions } from "./useOnboardingActions";
import { useOnboardingAutoAdvance } from "./useOnboardingAutoAdvance";
import { useOnboardingSpotlight } from "./useOnboardingSpotlight";
import { useOnboardingSteps } from "./useOnboardingSteps";

/**
 * Root Orchestrator Hook (~80 dòng) điều phối toàn bộ hệ thống Hướng dẫn Tân Thủ & Xem lại
 */
export function useStudentOnboardingFlow() {
  const router = useRouter();
  const pathname = usePathname();

  const mode = useStudentOnboardingStore((s) => s.mode);
  const isReplay = useStudentOnboardingStore((s) => s.isReplay);
  const currentStepId = useStudentOnboardingStore((s) => s.currentStepId);
  const isCompleting = useStudentOnboardingStore((s) => s.isCompleting);
  const isDemoSpinning = useStudentOnboardingStore((s) => s.isDemoSpinning);
  const hasDoneDemoSpin = useStudentOnboardingStore((s) => s.hasDoneDemoSpin);
  const hasCompletedOnboarding = useStudentOnboardingStore(
    (s) => s.hasCompletedOnboarding
  );
  const openWelcome = useStudentOnboardingStore((s) => s.openWelcome);
  const setCurrentStepId = useStudentOnboardingStore(
    (s) => s.setCurrentStepId
  );

  const navigateTo = useCallback(
    (route: string) => {
      router.push(route);
    },
    [router]
  );

  const isTourActive = mode === "tour";

  // 1. Lọc bước theo thiết bị và xác định bước hiện tại
  const steps = useOnboardingSteps({
    currentStepId,
    pathname,
    isDemoSpinning,
    hasDoneDemoSpin,
  });

  // 2. Đo tọa độ vùng được highlight (Spotlight)
  const spotlight = useOnboardingSpotlight({
    isActive: isTourActive,
    stepId: steps.currentStep.id,
    route: steps.effectiveRoute,
    pathname,
    targetSelector: steps.effectiveTargetSelector,
  });

  // 3. Điều phối tự động mở Welcome & tự chuyển bước
  useOnboardingAutoAdvance({
    mode,
    isTourActive,
    pathname,
    effectiveRoute: steps.effectiveRoute,
    currentStep: steps.currentStep,
    visibleSteps: steps.visibleSteps,
    resolvedStepIndex: steps.resolvedStepIndex,
    totalSteps: steps.totalSteps,
    hasCompletedOnboarding,
    isDemoSpinning,
    hasDoneDemoSpin,
    openWelcome,
    setCurrentStepId,
    navigateTo,
  });

  // 4. Các thao tác điều khiển của học sinh
  const actions = useOnboardingActions({
    pathname,
    visibleSteps: steps.visibleSteps,
    resolvedStepIndex: steps.resolvedStepIndex,
    isFirstStep: steps.isFirstStep,
    isLastStep: steps.isLastStep,
    isReplay,
    isCompleting,
    isDemoSpinning,
    navigateTo,
  });

  const isNavigatingPage =
    isTourActive &&
    steps.currentStep.route !== "*" &&
    pathname !== steps.currentStep.route;

  const isActionRequiredBeforeNext =
    isTourActive &&
    Boolean(steps.currentStep.allowTargetClick) &&
    Boolean(spotlight.targetRect) &&
    !spotlight.isWaitingForTarget &&
    !(steps.currentStep.actionType === "demo_spin" && hasDoneDemoSpin);

  // 5. Tính toán vị trí Coachmark Tooltip duy nhất dùng chung cho cả Overlay & Card
  const coachmark = useCoachmarkPlacement({
    isOpen: isTourActive,
    stepId: steps.currentStep.id,
    targetRect: spotlight.targetRect,
    viewport: spotlight.viewport,
    preferredSide: steps.currentStep.preferredSide,
    hasInteractiveBadge: isActionRequiredBeforeNext && !isDemoSpinning,
  });

  return {
    mode,
    isReplay,
    stepIndex: steps.resolvedStepIndex,
    totalSteps: steps.totalSteps,
    currentStep: steps.currentStep,
    isFirstStep: steps.isFirstStep,
    isLastStep: steps.isLastStep,
    isCompleting,
    isDemoSpinning,
    hasDoneDemoSpin,
    isNavigatingPage,
    isActionRequiredBeforeNext,
    spotlight,
    coachmark,
    ...actions,
  };
}
