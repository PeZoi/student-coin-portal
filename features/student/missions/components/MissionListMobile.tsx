"use client";

import Image from "next/image";
import { memo, RefObject } from "react";
import { ChevronRight, Clock, Loader2, RotateCcw } from "lucide-react";
import { StudentMissionStatus } from "@/constants/missions";
import { cn } from "@/lib/utils";
import { checkIsMissionOverdue } from "../utils/missionFilterHelpers";
import {
  MissionFilter,
  StudentMissionFilterCounts,
  StudentMissionListItem,
} from "../types";
import { formatDueLabel } from "../utils/formatDueLabel";
import { getMissionCardStyles } from "../utils/missionCardStyles";
import { MissionTypeIcon } from "./MissionTypeIcon";
import { MissionWoodBanner } from "./MissionWoodBanner";

interface MissionListMobileProps {
  missions: StudentMissionListItem[];
  selectedFilter: MissionFilter;
  onSelectFilter: (filter: MissionFilter) => void;
  filterCounts: StudentMissionFilterCounts;
  totalInTab: number;
  hasMore: boolean;
  isInitialLoading: boolean;
  isLoadingMore: boolean;
  isError: boolean;
  onRetry: () => void;
  containerRef: RefObject<HTMLDivElement | null>;
  sentinelRef: RefObject<HTMLDivElement | null>;
  bottomFadeSentinelRef: RefObject<HTMLDivElement | null>;
  showBottomFade: boolean;
  selectedMissionId?: string;
  onSelectMission: (mission: StudentMissionListItem) => void;
  lateSubmissionGraceDays?: number;
}

interface MissionMobileCardProps {
  mission: StudentMissionListItem;
  isFirst: boolean;
  isSelected: boolean;
  lateSubmissionGraceDays: number;
  onSelect: (mission: StudentMissionListItem) => void;
}

const MissionMobileCard = memo(function MissionMobileCard({
  mission,
  isFirst,
  isSelected,
  lateSubmissionGraceDays,
  onSelect,
}: MissionMobileCardProps) {
  const isApproved = mission.studentStatus === StudentMissionStatus.APPROVED;
  const isOverdueItem = checkIsMissionOverdue(mission);

  const dueInfo = formatDueLabel(mission.dueAt, {
    isCompleted: mission.isCompleted,
    isArchived: mission.isArchived,
    lateSubmissionGraceDays,
    status: mission.status,
    studentStatus: mission.studentStatus,
  });

  const styles = getMissionCardStyles({
    studentStatus: mission.studentStatus,
    isOverdueItem,
    isArchived: mission.isArchived,
    isSelected,
    dueInfo,
  });

  const coinDisplay = isApproved
    ? `+${mission.rewardCoins}`
    : mission.minRewardCoins === mission.maxRewardCoins
    ? `+${mission.maxRewardCoins}`
    : `+${mission.minRewardCoins}~${mission.maxRewardCoins}`;

  return (
    <button
      type="button"
      data-tour={isFirst ? "mission-first-card" : undefined}
      onClick={() => onSelect(mission)}
      aria-pressed={isSelected}
      aria-current={isSelected ? "true" : undefined}
      className={cn(
        "w-full text-left relative rounded-xl p-2.5 sm:p-3 cursor-pointer transition-colors duration-150 motion-reduce:transition-none select-none flex flex-col justify-between gap-1.5 flex-shrink-0 min-h-[64px] sm:min-h-[68px] focus-visible:outline-2 focus-visible:outline-amber-600 focus-visible:outline-offset-1 active:scale-[0.985] shadow-2xs",
        styles.cardClass
      )}
    >
      <div className="flex items-center justify-between gap-2 min-w-0 w-full">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <MissionTypeIcon mission={mission} size="sm" />

          <span
            className={cn(
              "font-heading font-black text-[13px] sm:text-[14px] leading-tight line-clamp-2 min-w-0 flex-1",
              styles.titleClass
            )}
          >
            {mission.title}
          </span>
        </div>

        <ChevronRight
          className={cn(
            "w-4 h-4 flex-shrink-0 transition-colors",
            styles.chevronClass
          )}
        />
      </div>

      <div className="flex items-center justify-between gap-1.5 w-full pt-0.5">
        <span
          className={cn(
            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] sm:text-[11.5px] font-heading font-bold border truncate",
            styles.dueBadgeClass
          )}
        >
          <Clock className="w-3 h-3 flex-shrink-0 stroke-[2.5]" />
          <span className="truncate">{dueInfo.text}</span>
        </span>

        <div className="inline-flex items-center gap-1 flex-shrink-0 font-heading font-black text-[12px] sm:text-[13px] text-[#D97706]">
          <span>{coinDisplay}</span>
          <Image
            src="/wheel/coin.webp"
            alt="Xu"
            width={16}
            height={16}
            unoptimized
            style={{ height: "auto" }}
            className="w-4 h-4 inline-block object-contain"
          />
        </div>
      </div>
    </button>
  );
});

export function MissionListMobile({
  missions,
  selectedFilter,
  onSelectFilter,
  filterCounts,
  totalInTab,
  hasMore,
  isInitialLoading,
  isLoadingMore,
  isError,
  onRetry,
  containerRef,
  sentinelRef,
  bottomFadeSentinelRef,
  showBottomFade,
  selectedMissionId,
  onSelectMission,
  lateSubmissionGraceDays = 7,
}: MissionListMobileProps) {
  const tabs: {
    id: MissionFilter;
    label: string;
    count: number;
    activeClass: string;
    inactiveClass: string;
  }[] = [
    {
      id: "pending",
      label: "Còn hạn",
      count: filterCounts.pending,
      activeClass:
        "bg-[#0284C7] text-white border-sky-300 shadow-[0_2px_0_#0369A1]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
    {
      id: "completed",
      label: "Đã nộp",
      count: filterCounts.completed,
      activeClass:
        "bg-[#16A34A] text-white border-emerald-300 shadow-[0_2px_0_#15803D]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
    {
      id: "overdue",
      label: "Chưa nộp",
      count: filterCounts.overdue,
      activeClass:
        "bg-[#DC2626] text-white border-rose-300 shadow-[0_2px_0_#B91C1C]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
  ];

  return (
    <div className="w-full flex flex-col h-full select-none min-h-0 relative">
      {/* Tấm biển gỗ tiêu đề nhỏ gọn */}
      <div className="-mt-1 mb-1.5 flex justify-center flex-shrink-0">
        <MissionWoodBanner title="BÀI TẬP NHẬN XU" />
      </div>

      {/* Thanh Tabs 3 mục: Còn hạn - Đã nộp - Chưa nộp */}
      <div
        data-tour="missions-filter-tabs"
        role="tablist"
        aria-label="Bộ lọc trạng thái bài tập"
        className="flex items-center justify-between gap-1 w-full bg-amber-900/10 p-0.5 rounded-full border border-amber-900/15 flex-shrink-0 mb-2"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selectedFilter === tab.id}
            onClick={() => onSelectFilter(tab.id)}
            className={cn(
              "flex-1 h-9 sm:h-10 flex items-center justify-center gap-1 px-1.5 rounded-full font-heading font-black text-[11.5px] sm:text-[13px] tracking-tight border transition-colors duration-150 motion-reduce:transition-none active:scale-95 shadow-xs cursor-pointer truncate",
              selectedFilter === tab.id ? tab.activeClass : tab.inactiveClass
            )}
          >
            <span className="truncate">{tab.label}</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] sm:text-[11px] font-bold leading-none shrink-0",
                selectedFilter === tab.id
                  ? "bg-white/30 text-white"
                  : "bg-amber-900/15 text-amber-950/80"
              )}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Danh sách thẻ (tối ưu compositing GPU + Infinite Scroll phân trang server) */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={containerRef}
          data-tour="missions-list-area"
          className="flex-1 flex flex-col gap-2 sm:gap-2.5 overflow-y-auto overflow-x-hidden overscroll-contain transform-gpu [contain:layout_paint] pl-0.5 pr-1 pt-0.5 pb-4 min-h-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {isInitialLoading ? (
            <div className="flex flex-col gap-2 py-1 animate-pulse">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-[68px] rounded-xl bg-white/75 border border-amber-200/80 p-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 flex-1">
                    <div className="w-7.5 h-7.5 rounded-lg bg-amber-200/60 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-3/4 rounded bg-amber-950/15" />
                      <div className="h-2.5 w-1/2 rounded bg-amber-950/10" />
                    </div>
                  </div>
                  <div className="h-4 w-10 rounded bg-amber-300/40 shrink-0" />
                </div>
              ))}
            </div>
          ) : isError && missions.length === 0 ? (
            <div className="py-10 flex flex-col items-center gap-2 text-center">
              <p className="text-rose-700 font-heading font-bold text-xs sm:text-sm">
                Chưa tải được danh sách bài tập.
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500 text-white font-heading font-bold text-xs cursor-pointer active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Thử lại</span>
              </button>
            </div>
          ) : missions.length === 0 ? (
            <div className="py-12 text-center text-amber-800/70 font-heading font-bold text-xs sm:text-sm">
              {selectedFilter === "pending" &&
                "Hiện chưa có bài tập nào đang còn hạn."}
              {selectedFilter === "completed" &&
                "Chưa có bài tập nào được nộp."}
              {selectedFilter === "overdue" &&
                "Không có bài tập nào chưa nộp."}
            </div>
          ) : (
            <>
              {missions.map((mission, index) => (
                <MissionMobileCard
                  key={mission.id}
                  mission={mission}
                  isFirst={index === 0}
                  isSelected={selectedMissionId === mission.id}
                  lateSubmissionGraceDays={lateSubmissionGraceDays}
                  onSelect={onSelectMission}
                />
              ))}

              {(hasMore || isLoadingMore) && (
                <div
                  ref={sentinelRef}
                  className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-heading font-bold text-amber-800/75 flex-shrink-0"
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-700" />
                  <span>
                    Đang tải thêm ({missions.length}/{totalInTab})...
                  </span>
                </div>
              )}

              <div
                ref={bottomFadeSentinelRef}
                aria-hidden="true"
                className="h-px w-full flex-shrink-0"
              />
            </>
          )}
        </div>

        {showBottomFade && (
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-8 pointer-events-none bg-gradient-to-t from-[#FFFDF7] via-[#FFFDF7]/60 to-transparent z-10 transition-opacity duration-200"
          />
        )}
      </div>
    </div>
  );
}
