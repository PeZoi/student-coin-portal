"use client";

import React from "react";
import Image from "next/image";
import {
  Backpack,
  BookOpen,
  Compass,
  Disc3,
  Gift,
  Home,
  Play,
  Store,
  Trophy,
  X,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { cn } from "@/lib/utils";
import { ONBOARDING_CHAPTER_THEMES } from "../constants/chapterThemes";
import { ONBOARDING_UI_COPY } from "../constants/tourCopy";
import {
  ONBOARDING_CHAPTERS,
  OnboardingChapterId,
} from "../constants/tourSteps";
import { useStudentOnboardingContext } from "../contexts/StudentOnboardingContext";

const CHAPTER_ICONS: Record<OnboardingChapterId, React.ReactNode> = {
  dashboard: <Home className="w-4 h-4 sm:w-5 sm:h-5" />,
  missions: <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />,
  wheel: <Disc3 className="w-4 h-4 sm:w-5 sm:h-5" />,
  rewards: <Gift className="w-4 h-4 sm:w-5 sm:h-5" />,
  leaderboard: <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />,
  pet_shop: <Store className="w-4 h-4 sm:w-5 sm:h-5" />,
  pets: <Backpack className="w-4 h-4 sm:w-5 sm:h-5" />,
};

export function OnboardingReplayMenuModal() {
  const {
    mode,
    handleCloseReplay,
    handleReplayAll,
    handleReplayChapter,
  } = useStudentOnboardingContext();
  const isOpen = mode === "replay_menu";
  const copy = ONBOARDING_UI_COPY.replayMenu;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleCloseReplay}
      closeOnBackdrop={true}
      maxWidth="lg"
      className={STUDENT_MODAL_THEME.frame}
    >
      {/* Header */}
      <div className={STUDENT_MODAL_THEME.header}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-400 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Compass className="w-5 h-5" />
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

        <button
          type="button"
          onClick={handleCloseReplay}
          aria-label={copy.closeAriaLabel}
          className={STUDENT_MODAL_THEME.closeButton}
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>

      {/* Body */}
      <div
        className={cn(
          "p-4 sm:p-5 overflow-y-auto",
          STUDENT_MODAL_THEME.bodyBg
        )}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ONBOARDING_CHAPTERS.map((chapter, index) => {
            const theme = ONBOARDING_CHAPTER_THEMES[chapter.id];
            const isFullSpan = index === 0;

            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() =>
                  handleReplayChapter(chapter.firstStepId, chapter.route)
                }
                className={cn(
                  "group flex items-start gap-3 p-3 rounded-2xl border-2 border-b-4 text-left transition-all cursor-pointer shadow-2xs hover:-translate-y-0.5 active:translate-y-0.5",
                  theme.cardClass,
                  isFullSpan && "sm:col-span-2"
                )}
              >
                <div
                  className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 p-1.5",
                    theme.iconBoxClass
                  )}
                >
                  {theme.imageSrc ? (
                    <Image
                      src={theme.imageSrc}
                      alt={chapter.label}
                      width={28}
                      height={28}
                      unoptimized
                      style={{ height: "auto" }}
                      className="w-7 object-contain drop-shadow-2xs"
                    />
                  ) : (
                    CHAPTER_ICONS[chapter.id]
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={cn(
                        "font-heading font-black text-xs sm:text-sm truncate",
                        theme.titleClass
                      )}
                    >
                      {chapter.label}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0",
                        theme.badgeClass
                      )}
                    >
                      {chapter.stepCount} {copy.stepUnit}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs font-medium text-slate-600 line-clamp-2 mt-0.5 leading-snug">
                    {chapter.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <div className={cn(STUDENT_MODAL_THEME.footer, "justify-between")}>
        <Button3D
          type="button"
          onClick={handleReplayAll}
          variant="yellow"
          size="sm"
          className="gap-1.5 px-4 sm:px-5"
        >
          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
          <span>{copy.replayAllButton}</span>
        </Button3D>

        <Button3D
          type="button"
          onClick={handleCloseReplay}
          variant="blue"
          size="sm"
          className="px-6"
        >
          {copy.closeButton}
        </Button3D>
      </div>
    </Modal>
  );
}
