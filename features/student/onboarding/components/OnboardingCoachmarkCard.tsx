"use client";

import React from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Loader2,
  MousePointerClick,
  PawPrint,
  Sparkles,
  X,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { cn } from "@/lib/utils";
import { ONBOARDING_CHAPTER_THEMES } from "../constants/chapterThemes";
import {
  ArrowSide,
  COACHMARK_ARROW_CONFIG,
  COACHMARK_UI_TOKENS,
} from "../constants/tourConfig";
import { ONBOARDING_UI_COPY } from "../constants/tourCopy";
import { useStudentOnboardingContext } from "../contexts/StudentOnboardingContext";
import { useIsMounted } from "../hooks/useIsMounted";

export function OnboardingCoachmarkCard() {
  const isMounted = useIsMounted();
  const {
    mode,
    isReplay,
    stepIndex,
    totalSteps,
    currentStep,
    isFirstStep,
    isLastStep,
    isCompleting,
    isDemoSpinning,
    hasDoneDemoSpin,
    isNavigatingPage,
    isActionRequiredBeforeNext,
    spotlight,
    coachmark,
    handlePrev,
    handleNext,
    handleCloseReplay,
  } = useStudentOnboardingContext();

  const isOpen = mode === "tour";
  if (!isOpen || !isMounted) return null;

  const { targetRect, isWaitingForTarget } = spotlight;
  const { cardRef, placement, positionStyle } = coachmark;
  const chapterTheme = ONBOARDING_CHAPTER_THEMES[currentStep.chapterId];
  const copy = ONBOARDING_UI_COPY.coachmark;
  const arrowConfig =
    targetRect && placement.side !== "center"
      ? COACHMARK_ARROW_CONFIG[placement.side as ArrowSide]
      : null;

  const transitionStatusText = ONBOARDING_UI_COPY.formatNavigatingStatus(
    currentStep.chapterLabel
  );

  const actionInstructionText =
    currentStep.actionType === "demo_spin"
      ? isDemoSpinning
        ? copy.demoSpinRunningHint
        : hasDoneDemoSpin
        ? copy.demoSpinDoneHint
        : copy.demoSpinIdleHint
      : copy.tapHighlightedHint;

  return createPortal(
    <div
      ref={cardRef}
      style={positionStyle}
      className={cn(
        "fixed z-[95] pointer-events-auto transition-all duration-200 ease-out select-none",
        STUDENT_MODAL_THEME.frame,
        "overflow-visible"
      )}
    >
      {/* Mũi tên chỉ thẳng vào khu vực đang hướng dẫn giống Tooltip */}
      {arrowConfig && (
        <div
          className={arrowConfig.className}
          style={arrowConfig.getStyle(placement.arrowOffset)}
        />
      )}

      {/* Khung bo tròn bên trong giữ góc bo sạch khi wrapper dùng overflow-visible cho mũi tên */}
      <div className="rounded-[24px] overflow-hidden">
        {/* Header */}
        <div className={COACHMARK_UI_TOKENS.headerClass}>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-400 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Compass className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-heading font-black uppercase tracking-wide shadow-2xs",
                  chapterTheme.pillClass
                )}
              >
                {currentStep.chapterLabel}
              </span>
              <span className="text-[11px] font-heading font-extrabold text-slate-600 tabular-nums">
                {ONBOARDING_UI_COPY.formatStepCounter(stepIndex, totalSteps)}
              </span>
            </div>
          </div>

          {isReplay && (
            <button
              type="button"
              onClick={handleCloseReplay}
              aria-label={copy.closeAriaLabel}
              className={COACHMARK_UI_TOKENS.closeButtonClass}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className={cn("p-3.5 sm:p-4 space-y-2.5", STUDENT_MODAL_THEME.bodyBg)}>
          <h3 className="font-heading font-black text-sm sm:text-base text-amber-950 leading-snug">
            {currentStep.title}
          </h3>

          {isNavigatingPage || isWaitingForTarget ? (
            <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs sm:text-sm font-bold text-sky-800">
              <Loader2 className="w-4 h-4 animate-spin text-sky-600 shrink-0" />
              <span>{transitionStatusText}</span>
            </div>
          ) : (
            <p className="text-xs sm:text-[13px] font-semibold text-slate-600 leading-relaxed">
              {currentStep.description}
            </p>
          )}

          {currentStep.allowTargetClick &&
            !isNavigatingPage &&
            !isWaitingForTarget && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] sm:text-xs font-extrabold text-emerald-800">
                <MousePointerClick className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{actionInstructionText}</span>
              </div>
            )}

          {currentStep.tip && !isNavigatingPage && !isWaitingForTarget && (
            <div className="flex items-start gap-1.5 px-2.5 py-2 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] sm:text-xs font-bold text-amber-900">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>{currentStep.tip}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={COACHMARK_UI_TOKENS.footerClass}>
          <Button3D
            type="button"
            onClick={handlePrev}
            disabled={isFirstStep || isCompleting || isDemoSpinning}
            variant="blue"
            size="sm"
            className="gap-1 px-3"
          >
            <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{copy.prevButton}</span>
          </Button3D>

          <Button3D
            type="button"
            onClick={handleNext}
            loading={isCompleting}
            disabled={
              isDemoSpinning || isNavigatingPage || isActionRequiredBeforeNext
            }
            variant="yellow"
            size="sm"
            className="gap-1.5 px-4 flex-1 sm:flex-none"
          >
            {isLastStep ? (
              isReplay ? (
                <span>{copy.finishReplayButton}</span>
              ) : (
                <>
                  <PawPrint className="w-4 h-4 shrink-0" />
                  <span>{copy.finishFirstTimeButton}</span>
                </>
              )
            ) : isDemoSpinning ? (
              <span>{copy.demoSpinRunningButton}</span>
            ) : isActionRequiredBeforeNext ? (
              <span>{copy.actionRequiredButton}</span>
            ) : (
              <>
                <span>{copy.nextButton}</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </>
            )}
          </Button3D>
        </div>
      </div>
    </div>,
    document.body
  );
}
