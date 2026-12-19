"use client";

import { useCallback } from "react";
import { studentFeedback } from "@/features/student/feedback/stores/useStudentFeedbackStore";
import { AppRoutes } from "@/constants";
import { useUserStore } from "@/stores/useUserStore";
import { ONBOARDING_SPECIAL_SELECTORS } from "../constants/tourConfig";
import { ONBOARDING_UI_COPY } from "../constants/tourCopy";
import { OnboardingStepConfig } from "../constants/tourSteps";
import { studentOnboardingService } from "../services/studentOnboardingService";
import { useStudentOnboardingStore } from "../stores/useStudentOnboardingStore";

interface UseOnboardingActionsParams {
  pathname: string;
  visibleSteps: readonly OnboardingStepConfig[];
  resolvedStepIndex: number;
  isFirstStep: boolean;
  isLastStep: boolean;
  isReplay: boolean;
  isCompleting: boolean;
  isDemoSpinning: boolean;
  navigateTo: (route: string) => void;
}

/**
 * Micro-Hook: Quản lý toàn bộ thao tác người dùng trong luồng Hướng dẫn (Bắt đầu, Xem lại, Quay lại, Tiếp theo, Hoàn tất)
 */
export function useOnboardingActions({
  pathname,
  visibleSteps,
  resolvedStepIndex,
  isFirstStep,
  isLastStep,
  isReplay,
  isCompleting,
  isDemoSpinning,
  navigateTo,
}: UseOnboardingActionsParams) {
  const setStudent = useUserStore((s) => s.setStudent);
  const startTourByStepId = useStudentOnboardingStore(
    (s) => s.startTourByStepId
  );
  const setCurrentStepId = useStudentOnboardingStore(
    (s) => s.setCurrentStepId
  );
  const setIsCompleting = useStudentOnboardingStore((s) => s.setIsCompleting);
  const closeOnboarding = useStudentOnboardingStore((s) => s.closeOnboarding);
  const markOnboardingCompletedFirstTime = useStudentOnboardingStore(
    (s) => s.markOnboardingCompletedFirstTime
  );
  const closeMobileDrawerIfOpen = useStudentOnboardingStore(
    (s) => s.closeMobileDrawerIfOpen
  );

  const navigateIfNeeded = useCallback(
    (targetRoute: string) => {
      if (pathname !== targetRoute) {
        navigateTo(targetRoute);
      }
    },
    [pathname, navigateTo]
  );

  const handleStartFromWelcome = useCallback(() => {
    startTourByStepId({ stepId: visibleSteps[0].id, isReplay: false });
    navigateIfNeeded(AppRoutes.STUDENT.DASHBOARD);
  }, [startTourByStepId, visibleSteps, navigateIfNeeded]);

  const handleReplayAll = useCallback(() => {
    closeMobileDrawerIfOpen();
    startTourByStepId({ stepId: visibleSteps[0].id, isReplay: true });
    navigateIfNeeded(AppRoutes.STUDENT.DASHBOARD);
  }, [closeMobileDrawerIfOpen, startTourByStepId, visibleSteps, navigateIfNeeded]);

  const handleReplayChapter = useCallback(
    (stepId: string, route: string) => {
      closeMobileDrawerIfOpen();
      startTourByStepId({ stepId, isReplay: true });
      navigateIfNeeded(route);
    },
    [closeMobileDrawerIfOpen, startTourByStepId, navigateIfNeeded]
  );

  const handlePrev = useCallback(() => {
    if (isCompleting || isDemoSpinning || isFirstStep) return;
    const prevStep = visibleSteps[resolvedStepIndex - 1];
    if (!prevStep) return;

    if (
      prevStep.targetSelector ===
      ONBOARDING_SPECIAL_SELECTORS.MOBILE_MENU_TOGGLE
    ) {
      closeMobileDrawerIfOpen();
    }
    setCurrentStepId(prevStep.id);
  }, [
    isCompleting,
    isDemoSpinning,
    isFirstStep,
    visibleSteps,
    resolvedStepIndex,
    closeMobileDrawerIfOpen,
    setCurrentStepId,
  ]);

  const handleFinish = useCallback(async () => {
    if (isCompleting || isDemoSpinning) return;

    if (isReplay) {
      closeMobileDrawerIfOpen();
      closeOnboarding();
      return;
    }

    setIsCompleting(true);
    try {
      await studentOnboardingService.completeOnboarding();
      setStudent({ has_completed_onboarding: true });
      closeMobileDrawerIfOpen();
      closeOnboarding();
      navigateIfNeeded(AppRoutes.STUDENT.DASHBOARD);
      markOnboardingCompletedFirstTime();
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      studentFeedback.error({
        title: "Chưa lưu được",
        message:
          err.message || ONBOARDING_UI_COPY.errors.completeFailed,
      });
      setIsCompleting(false);
    }
  }, [
    isCompleting,
    isDemoSpinning,
    isReplay,
    closeMobileDrawerIfOpen,
    closeOnboarding,
    setIsCompleting,
    setStudent,
    navigateIfNeeded,
    markOnboardingCompletedFirstTime,
  ]);

  const handleNext = useCallback(() => {
    if (isCompleting || isDemoSpinning) return;
    if (isLastStep) {
      void handleFinish();
      return;
    }
    const nextStep = visibleSteps[resolvedStepIndex + 1];
    if (nextStep) {
      setCurrentStepId(nextStep.id);
    }
  }, [
    isCompleting,
    isDemoSpinning,
    isLastStep,
    handleFinish,
    visibleSteps,
    resolvedStepIndex,
    setCurrentStepId,
  ]);

  const handleCloseReplay = useCallback(() => {
    closeMobileDrawerIfOpen();
    closeOnboarding();
  }, [closeMobileDrawerIfOpen, closeOnboarding]);

  return {
    handleStartFromWelcome,
    handleReplayAll,
    handleReplayChapter,
    handlePrev,
    handleNext,
    handleCloseReplay,
  };
}
