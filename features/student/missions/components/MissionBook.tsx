"use client";

import Image from "next/image";
import { ONBOARDING_TOUR_STEPS } from "@/features/student/onboarding/constants/tourSteps";
import { useStudentOnboardingStore } from "@/features/student/onboarding/stores/useStudentOnboardingStore";
import { useIsBookDesktop, useIsLandscapeMobile } from "@/hooks/useMediaQuery";
import { useStudentMissionsContext } from "../contexts/StudentMissionsContext";
import { MissionDetailSheet } from "./MissionDetailSheet";
import { MissionDetailSide } from "./MissionDetailSide";
import { MissionListMobile } from "./MissionListMobile";
import { MissionListSide } from "./MissionListSide";

export function MissionBook() {
  const isDesktop = useIsBookDesktop();
  const isLandscapeMobile = useIsLandscapeMobile();
  const isMissionsTourActive = useStudentOnboardingStore(
    (s) =>
      s.mode === "tour" &&
      ONBOARDING_TOUR_STEPS.find((step) => step.id === s.currentStepId)
        ?.chapterId === "missions"
  );
  const shouldForceOpenSheetForTour = useStudentOnboardingStore(
    (s) =>
      s.mode === "tour" &&
      Boolean(
        ONBOARDING_TOUR_STEPS.find((step) => step.id === s.currentStepId)
          ?.mobileOpenMissionSheet
      )
  );

  const {
    selectedFilter,
    setSelectedFilter,
    selectedMissionId,
    activeMissionPreview,
    missions,
    counts,
    totalInTab,
    hasMore,
    isInitialLoading,
    isLoadingMore,
    isError,
    retryList,
    containerRef,
    sentinelRef,
    bottomFadeSentinelRef,
    showBottomFade,
    lateSubmissionGraceDays,
    mobileTab,
    isDetailSheetOpen,
    handleCloseDetailSheet,
    handleSelectMission,
    handleBackToMobileList,
  } = useStudentMissionsContext();

  const showDesktopDetail = Boolean(
    selectedMissionId &&
      (mobileTab === "detail" ||
        (isMissionsTourActive && shouldForceOpenSheetForTour))
  );

  const listProps = {
    missions,
    selectedFilter,
    onSelectFilter: setSelectedFilter,
    filterCounts: counts,
    totalInTab,
    hasMore,
    isInitialLoading,
    isLoadingMore,
    isError,
    onRetry: retryList,
    containerRef,
    sentinelRef,
    bottomFadeSentinelRef,
    showBottomFade,
    selectedMissionId,
    onSelectMission: handleSelectMission,
    lateSubmissionGraceDays,
  };

  return (
    <div className="relative w-full max-w-6xl h-full flex flex-col items-center justify-start lg:justify-center min-h-0">
      {isDesktop === undefined ? (
        <div
          aria-hidden="true"
          className="relative h-full max-h-[min(900px,calc(100dvh-76px))] max-w-[min(94vw,600px)] aspect-[725/1080] mx-auto opacity-0 pointer-events-none"
        />
      ) : isDesktop ? (
        /* DESKTOP: 1 QUYỂN SỔ ĐƠN RỘNG RÃI (DANH SÁCH <-> CHI TIẾT) */
        <div className="relative h-full max-h-[min(900px,calc(100dvh-76px))] max-w-[min(94vw,600px)] aspect-[725/1080] mx-auto select-none min-h-0">
          <div className="absolute inset-0 z-0 pointer-events-none select-none transform-gpu will-change-transform">
            <Image
              src="/book/book-mobile.svg"
              alt="Khung sổ tay bài tập"
              fill
              priority
              unoptimized
              className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_24px_48px_rgba(0,18,50,0.38)]"
            />
          </div>

          <div
            style={{ top: "12.5%", bottom: "12%", left: "8.5%", right: "10.5%" }}
            className="absolute flex flex-col z-10 px-3 py-1.5 overflow-hidden min-h-0"
          >
            {showDesktopDetail ? (
              <MissionDetailSide
                key={selectedMissionId}
                missionId={selectedMissionId}
                missionPreview={activeMissionPreview}
                onBack={handleBackToMobileList}
              />
            ) : (
              <MissionListSide {...listProps} />
            )}
          </div>
        </div>
      ) : isLandscapeMobile ? (
        /* LANDSCAPE MOBILE */
        <div className="relative w-full max-w-xl h-[calc(100dvh-24px)] my-auto bg-[#FDF8EA] border-2 border-amber-800/35 rounded-2xl shadow-xl px-3.5 py-2 flex flex-col min-h-0">
          <MissionListMobile {...listProps} />
        </div>
      ) : (
        /* MOBILE & TABLET PORTRAIT */
        <div className="relative h-full w-auto max-h-[min(740px,calc(100dvh-55px))] max-w-[min(96vw,480px)] aspect-[725/1080] mx-auto select-none min-h-0">
          <div className="absolute inset-0 z-0 pointer-events-none select-none transform-gpu will-change-transform">
            <Image
              src="/book/book-mobile.svg"
              alt="Khung sổ tay bài tập"
              fill
              priority
              unoptimized
              className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_16px_36px_rgba(0,18,50,0.35)]"
            />
          </div>

          <div
            style={{ top: "12.5%", bottom: "12%", left: "8.5%", right: "10.5%" }}
            className="absolute flex flex-col z-10 px-2.5 py-1 overflow-hidden min-h-0"
          >
            <MissionListMobile {...listProps} />
          </div>
        </div>
      )}

      {!isDesktop && (
        <MissionDetailSheet
          missionId={selectedMissionId || null}
          missionPreview={activeMissionPreview ?? null}
          isOpen={
            isMissionsTourActive
              ? shouldForceOpenSheetForTour
              : isDetailSheetOpen
          }
          onClose={handleCloseDetailSheet}
        />
      )}
    </div>
  );
}
