import { create } from "zustand";
import { ONBOARDING_TOUR_STEPS } from "../constants/tourSteps";

export type OnboardingMode = "idle" | "welcome" | "tour" | "replay_menu";

interface StudentOnboardingState {
  mode: OnboardingMode;
  isReplay: boolean;
  currentStepId: string;
  isCompleting: boolean;
  isDemoSpinning: boolean;
  hasDoneDemoSpin: boolean;
  hasCompletedOnboarding: boolean | null;
  shouldTriggerStarterGacha: boolean;
  pendingStarterGachaAfterOnboarding: boolean;
  closeMobileDrawerHandler: (() => void) | null;

  openWelcome: () => void;
  openReplayMenu: () => void;
  startTourByStepId: (options?: { stepId?: string; isReplay?: boolean }) => void;
  setCurrentStepId: (stepId: string) => void;
  setIsCompleting: (completing: boolean) => void;
  closeOnboarding: () => void;
  syncServerOnboardingStatus: (params: {
    hasCompletedOnboarding: boolean;
    shouldShowStarterGacha: boolean;
  }) => void;
  markOnboardingCompletedFirstTime: () => void;
  clearPendingStarterGacha: () => void;
  registerCloseMobileDrawer: (handler: (() => void) | null) => void;
  closeMobileDrawerIfOpen: () => void;
  setDemoSpinState: (isSpinning: boolean, hasCompleted?: boolean) => void;
}

const DEFAULT_STEP_ID = ONBOARDING_TOUR_STEPS[0]?.id ?? "dashboard-piggy";

export const useStudentOnboardingStore = create<StudentOnboardingState>(
  (set, get) => ({
    mode: "idle",
    isReplay: false,
    currentStepId: DEFAULT_STEP_ID,
    isCompleting: false,
    isDemoSpinning: false,
    hasDoneDemoSpin: false,
    hasCompletedOnboarding: null,
    shouldTriggerStarterGacha: false,
    pendingStarterGachaAfterOnboarding: false,
    closeMobileDrawerHandler: null,

    openWelcome: () =>
      set({
        mode: "welcome",
        isReplay: false,
        currentStepId: DEFAULT_STEP_ID,
        isCompleting: false,
        isDemoSpinning: false,
        hasDoneDemoSpin: false,
      }),

    openReplayMenu: () =>
      set({
        mode: "replay_menu",
        isCompleting: false,
      }),

    startTourByStepId: (options) => {
      const targetId = options?.stepId ?? DEFAULT_STEP_ID;
      const targetStep = ONBOARDING_TOUR_STEPS.find((s) => s.id === targetId);
      set({
        mode: "tour",
        isReplay: options?.isReplay ?? false,
        currentStepId: targetStep ? targetStep.id : DEFAULT_STEP_ID,
        isCompleting: false,
        isDemoSpinning: false,
        hasDoneDemoSpin: false,
      });
    },

    setCurrentStepId: (stepId) => {
      const nextStep = ONBOARDING_TOUR_STEPS.find((s) => s.id === stepId);
      if (!nextStep) return;
      set((state) => ({
        currentStepId: nextStep.id,
        hasDoneDemoSpin:
          nextStep.actionType === "demo_spin" ? false : state.hasDoneDemoSpin,
      }));
    },

    setIsCompleting: (completing) => set({ isCompleting: completing }),

    closeOnboarding: () =>
      set({
        mode: "idle",
        isReplay: false,
        currentStepId: DEFAULT_STEP_ID,
        isCompleting: false,
        isDemoSpinning: false,
        hasDoneDemoSpin: false,
      }),

    syncServerOnboardingStatus: ({
      hasCompletedOnboarding,
      shouldShowStarterGacha,
    }) =>
      set({
        hasCompletedOnboarding,
        shouldTriggerStarterGacha: shouldShowStarterGacha,
      }),

    markOnboardingCompletedFirstTime: () =>
      set((state) => ({
        hasCompletedOnboarding: true,
        pendingStarterGachaAfterOnboarding: state.shouldTriggerStarterGacha,
      })),

    clearPendingStarterGacha: () =>
      set({ pendingStarterGachaAfterOnboarding: false }),

    registerCloseMobileDrawer: (handler) =>
      set({ closeMobileDrawerHandler: handler }),

    closeMobileDrawerIfOpen: () => {
      get().closeMobileDrawerHandler?.();
    },

    setDemoSpinState: (isSpinning, hasCompleted) =>
      set((state) => ({
        isDemoSpinning: isSpinning,
        hasDoneDemoSpin: hasCompleted ?? state.hasDoneDemoSpin,
      })),
  })
);
