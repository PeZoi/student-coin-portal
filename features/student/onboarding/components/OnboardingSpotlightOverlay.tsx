"use client";

import React, { useId } from "react";
import { createPortal } from "react-dom";
import { MousePointerClick } from "lucide-react";
import { SPOTLIGHT_LAYOUT } from "../constants/tourConfig";
import { ONBOARDING_UI_COPY } from "../constants/tourCopy";
import { useStudentOnboardingContext } from "../contexts/StudentOnboardingContext";
import { useIsMounted } from "../hooks/useIsMounted";

/**
 * Lớp phủ tối đục lỗ bo góc mượt 60 FPS bằng SVG Mask
 * - Khi allowTargetClick = true: tạo 4 tấm chắn xung quanh để bé bấm trực tiếp vào target,
 *   kèm hiệu ứng viền xanh tỏa sáng + nhãn "Chạm vào đây!" nhấp nhô dễ nhận biết.
 */
export function OnboardingSpotlightOverlay() {
  const maskId = useId();
  const isMounted = useIsMounted();
  const {
    mode,
    currentStep,
    spotlight,
    coachmark,
    isDemoSpinning,
    hasDoneDemoSpin,
    isActionRequiredBeforeNext,
  } = useStudentOnboardingContext();

  const isOpen = mode === "tour";
  if (!isOpen || !isMounted) return null;

  const { targetRect } = spotlight;
  const isDemoSpinLocked =
    currentStep.actionType === "demo_spin" &&
    (isDemoSpinning || hasDoneDemoSpin);
  const allowTargetClick = Boolean(
    currentStep.allowTargetClick && !isDemoSpinLocked
  );
  const isActionPending = Boolean(
    isActionRequiredBeforeNext && !isDemoSpinLocked
  );
  const isFullWheelDemoSpin = isDemoSpinLocked;

  const showClickableHole = Boolean(allowTargetClick && targetRect);
  const badgeAtTop = coachmark.placement.badgeSide
    ? coachmark.placement.badgeSide === "top"
    : targetRect
    ? targetRect.top > SPOTLIGHT_LAYOUT.BADGE_AUTO_TOP_THRESHOLD
    : false;

  return createPortal(
    <div
      className="fixed inset-0 z-[90] pointer-events-none transition-opacity duration-200"
      aria-hidden="true"
    >
      {/* 4 vùng chắn click bên ngoài lỗ sáng (hoặc chắn toàn màn hình nếu bước chỉ đọc) */}
      {showClickableHole && targetRect ? (
        <>
          <div
            className="fixed left-0 right-0 top-0 pointer-events-auto"
            style={{ height: `${Math.max(0, targetRect.top)}px` }}
          />
          <div
            className="fixed left-0 right-0 bottom-0 pointer-events-auto"
            style={{
              top: `${Math.max(0, targetRect.top + targetRect.height)}px`,
            }}
          />
          <div
            className="fixed left-0 pointer-events-auto"
            style={{
              top: `${Math.max(0, targetRect.top)}px`,
              height: `${Math.max(0, targetRect.height)}px`,
              width: `${Math.max(0, targetRect.left)}px`,
            }}
          />
          <div
            className="fixed right-0 pointer-events-auto"
            style={{
              top: `${Math.max(0, targetRect.top)}px`,
              height: `${Math.max(0, targetRect.height)}px`,
              left: `${Math.max(0, targetRect.left + targetRect.width)}px`,
            }}
          />
        </>
      ) : (
        <div className="fixed inset-0 pointer-events-auto" />
      )}

      {/* Nền tối đục lỗ bo góc bằng SVG Mask */}
      <svg className="w-full h-full block pointer-events-none">
        <defs>
          <mask id={maskId}>
            <rect width="100%" height="100%" fill="white" />
            {targetRect && (
              <rect
                x={targetRect.left}
                y={targetRect.top}
                width={targetRect.width}
                height={targetRect.height}
                rx={SPOTLIGHT_LAYOUT.CORNER_RADIUS}
                ry={SPOTLIGHT_LAYOUT.CORNER_RADIUS}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill={SPOTLIGHT_LAYOUT.BACKDROP_FILL}
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Khung viền phát sáng xung quanh phần tử đang hướng dẫn */}
      {targetRect && (
        <div
          className="fixed pointer-events-none transition-all duration-200 ease-out"
          style={{
            top: `${targetRect.top}px`,
            left: `${targetRect.left}px`,
            width: `${targetRect.width}px`,
            height: `${targetRect.height}px`,
          }}
        >
          {isFullWheelDemoSpin ? (
            <div className="w-full h-full rounded-full border-[3.5px] border-amber-300 shadow-[0_0_0_5px_rgba(251,191,36,0.3),0_0_32px_rgba(251,191,36,0.65)]" />
          ) : allowTargetClick ? (
            <>
              <div className="absolute -inset-1.5 rounded-[24px] border-2 border-emerald-300/80 animate-ping" />
              <div className="w-full h-full rounded-[20px] border-[3.5px] border-emerald-300 shadow-[0_0_0_4px_rgba(16,185,129,0.35),0_0_28px_rgba(52,211,153,0.7)]" />

              {isActionPending && (
                <div
                  className={`absolute left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 border-2 border-white text-white text-[11px] sm:text-xs font-heading font-black whitespace-nowrap shadow-[0_6px_16px_rgba(16,185,129,0.5)] animate-bounce ${
                    badgeAtTop ? "-top-9" : "-bottom-9"
                  }`}
                >
                  <MousePointerClick className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{ONBOARDING_UI_COPY.spotlight.tapHereBadge}</span>
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-full rounded-[20px] border-[3px] border-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.32),0_0_24px_rgba(251,191,36,0.55)] animate-pulse" />
          )}
        </div>
      )}
    </div>,
    document.body
  );
}
