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
    activeMission,
    filteredMissions,
    filterCounts,
    lateSubmissionGraceDays,
    isDetailSheetOpen,
    handleCloseDetailSheet,
    handleSelectMission,
  } = useStudentMissionsContext();

  return (
    <div className="relative w-full max-w-6xl h-full flex flex-col items-center justify-start lg:justify-center min-h-0">
      {isDesktop === undefined ? (
        <div
          aria-hidden="true"
          className="relative h-[min(840px,calc(100dvh-76px))] max-w-[min(96vw,1040px)] aspect-1153/1040 mx-auto opacity-0 pointer-events-none"
        />
      ) : isDesktop ? (
        /* DESKTOP VIEW */
        <div className="relative h-[min(840px,calc(100dvh-76px))] max-w-[min(96vw,1040px)] aspect-1153/1040 mx-auto select-none drop-shadow-[0_24px_50px_rgba(0,18,50,0.38)]">
          <Image
            src="/book/book.svg"
            alt="Khung cuốn sách bài tập"
            fill
            priority
            unoptimized
            className="object-contain pointer-events-none select-none z-0"
          />

          <div className="absolute top-[10%] bottom-[17%] left-[8.5%] w-[38.5%] flex flex-col z-10 px-1 py-1">
            <MissionListSide
              missions={filteredMissions}
              selectedFilter={selectedFilter}
              onSelectFilter={setSelectedFilter}
              filterCounts={filterCounts}
              selectedMissionId={selectedMissionId}
              onSelectMission={handleSelectMission}
              lateSubmissionGraceDays={lateSubmissionGraceDays}
            />
          </div>

          <div className="absolute top-[10%] bottom-[17%] left-[53%] w-[38.5%] flex flex-col z-10 pl-1 pr-2.5 py-1">
            <MissionDetailSide
              key={activeMission?.id ?? "empty"}
              mission={activeMission}
            />
          </div>
        </div>
      ) : isLandscapeMobile ? (
        /* LANDSCAPE MOBILE */
        <div className="relative w-full max-w-xl h-[calc(100dvh-24px)] my-auto bg-[#FDF8EA] border-2 border-amber-800/35 rounded-2xl shadow-xl px-3.5 py-2 flex flex-col min-h-0">
          <MissionListMobile
            missions={filteredMissions}
            selectedFilter={selectedFilter}
            onSelectFilter={setSelectedFilter}
            filterCounts={filterCounts}
            selectedMissionId={selectedMissionId}
            onSelectMission={handleSelectMission}
            lateSubmissionGraceDays={lateSubmissionGraceDays}
          />
        </div>
      ) : (
        /* MOBILE & TABLET PORTRAIT */
        <div className="relative h-full w-full max-h-[min(740px,calc(100dvh-55px))] max-w-[min(96vw,480px)] aspect-[725/1080] mx-auto select-none drop-shadow-[0_16px_36px_rgba(0,18,50,0.35)] flex flex-col items-center justify-center min-h-0">
          <Image
            src="/book/book-mobile.svg"
            alt="Khung sổ tay bài tập"
            fill
            priority
            unoptimized
            className="w-full h-full object-contain pointer-events-none select-none z-0"
          />

          <div className="absolute top-[20%] bottom-[22%] left-[6%] right-[6%] flex flex-col z-10 px-3.5 overflow-hidden min-h-0">
            <MissionListMobile
              missions={filteredMissions}
              selectedFilter={selectedFilter}
              onSelectFilter={setSelectedFilter}
              filterCounts={filterCounts}
              selectedMissionId={selectedMissionId}
              onSelectMission={handleSelectMission}
              lateSubmissionGraceDays={lateSubmissionGraceDays}
            />
          </div>
        </div>
      )}

      {!isDesktop && (
        <MissionDetailSheet
          mission={activeMission ?? null}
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
