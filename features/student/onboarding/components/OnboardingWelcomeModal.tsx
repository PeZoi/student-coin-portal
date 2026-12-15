"use client";

import React from "react";
import Image from "next/image";
import { Compass, Gift, PawPrint, Sparkles } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/stores/useUserStore";
import { ONBOARDING_UI_COPY } from "../constants/tourCopy";
import { useStudentOnboardingContext } from "../contexts/StudentOnboardingContext";

export function OnboardingWelcomeModal() {
  const { mode, handleStartFromWelcome } = useStudentOnboardingContext();
  const isOpen = mode === "welcome";
  const copy = ONBOARDING_UI_COPY.welcome;
  const displayName =
    useUserStore((s) => s.student?.display_name) || copy.defaultStudentName;

  return (
    <Modal
      isOpen={isOpen}
      closeOnBackdrop={false}
      disabled={true}
      maxWidth="lg"
      className={STUDENT_MODAL_THEME.frame}
    >
      {/* Header */}
      <div className={STUDENT_MODAL_THEME.header}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-amber-100 to-amber-200/80 border-2 border-amber-300 flex items-center justify-center shrink-0 shadow-xs p-1.5">
            <Image
              src={WHEEL_ASSETS.GIFT}
              alt={copy.giftAlt}
              width={32}
              height={32}
              unoptimized
              style={{ height: "auto" }}
              className="w-8 object-contain drop-shadow-xs"
            />
          </div>
          <div className="min-w-0">
            <h2 className={cn(STUDENT_MODAL_THEME.title, "uppercase truncate")}>
              {copy.title}
            </h2>
            <p className={cn(STUDENT_MODAL_THEME.subtitle, "truncate")}>
              {copy.subtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div
        className={cn(
          "p-4 sm:p-6 space-y-4 overflow-y-auto",
          STUDENT_MODAL_THEME.bodyBg
        )}
      >
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-heading font-black border border-sky-200">
            <Compass className="w-3.5 h-3.5 text-sky-500" />
            <span>{copy.badge}</span>
          </div>
          <p className="text-sm sm:text-base font-bold text-amber-950">
            {copy.greetingPrefix}{" "}
            <span className="text-amber-600">{displayName}</span>
            {copy.greetingSuffix}
          </p>
        </div>

        {/* Khung Phần Thưởng Nổi Bật */}
        <div className="relative rounded-3xl border-2 border-dashed border-amber-400 bg-gradient-to-br from-amber-50 via-yellow-50/80 to-orange-50/70 p-3.5 sm:p-4 flex items-center gap-3.5 shadow-xs">
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border-2 border-amber-200 flex items-center justify-center shrink-0 p-2 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 absolute top-1.5 right-1.5 animate-pulse" />
            <Image
              src={WHEEL_ASSETS.GIFT}
              alt={copy.boxAlt}
              width={56}
              height={56}
              unoptimized
              style={{ height: "auto" }}
              className="w-12 sm:w-14 object-contain animate-[floatSlow_3s_ease-in-out_infinite]"
            />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] sm:text-[11px] font-heading font-black uppercase tracking-wide">
              <Gift className="w-3 h-3" />
              <span>{copy.rewardBadge}</span>
            </div>
            <p className="font-heading font-black text-sm sm:text-base text-amber-950 leading-snug">
              {copy.rewardHeadline}
            </p>
          </div>
        </div>

        {/* 3 chặng ngắn gọn */}
        <div className="space-y-2">
          {copy.highlights.map((item) => (
            <div
              key={item.step}
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border shadow-2xs",
                item.rowClass
              )}
            >
              <span
                className={cn(
                  "w-6 h-6 rounded-full text-white font-heading font-black text-xs flex items-center justify-center shrink-0 shadow-2xs",
                  item.badgeClass
                )}
              >
                {item.step}
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-700 leading-snug">
                {item.text}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className={cn(STUDENT_MODAL_THEME.footer)}>
        <Button3D
          type="button"
          onClick={handleStartFromWelcome}
          variant="yellow"
          size="md"
          fullWidth
          className="gap-2"
        >
          <PawPrint className="w-4 h-4 shrink-0" />
          <span>{copy.startButton}</span>
        </Button3D>
      </div>
    </Modal>
  );
}
