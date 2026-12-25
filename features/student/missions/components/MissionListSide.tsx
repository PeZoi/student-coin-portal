"use client";

import Image from "next/image";
import { memo, RefObject } from "react";
import { ChevronRight, Clock, Loader2, RotateCcw } from "lucide-react";
import { StudentMissionStatus } from "@/constants/missions";
import { formatShortDateTime } from "@/lib/date";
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

interface MissionListSideProps {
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
  selectedMissionId: string;
  onSelectMission: (mission: StudentMissionListItem) => void;
  lateSubmissionGraceDays?: number;
}

interface MissionSideCardProps {
  mission: StudentMissionListItem;
  isFirst: boolean;
  isSelected: boolean;
  lateSubmissionGraceDays: number;
  onSelect: (mission: StudentMissionListItem) => void;
}

const MissionSideCard = memo(function MissionSideCard({
  mission,
  isFirst,
  isSelected,
  lateSubmissionGraceDays,
  onSelect,
}: MissionSideCardProps) {
  const isApproved = mission.studentStatus === StudentMissionStatus.APPROVED;
  const isOverdueItem = checkIsMissionOverdue(mission);

  const assignedText = formatShortDateTime(mission.assignedAt);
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
        "w-full text-left relative rounded-xl p-2 sm:p-2.5 cursor-pointer transition-colors duration-150 motion-reduce:transition-none select-none flex flex-col justify-between gap-1.5 flex-shrink-0 min-h-[58px] sm:min-h-[62px] focus-visible:outline-2 focus-visible:outline-amber-600 focus-visible:outline-offset-1 active:scale-[0.99] shadow-2xs",
        styles.cardClass
      )}
    >
      <div className="flex items-center justify-between gap-2 min-w-0 w-full">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <MissionTypeIcon mission={mission} size="sm" />

          <span
            className={cn(
              "font-heading font-black leading-tight line-clamp-1 sm:line-clamp-2 min-w-0 flex-1",
              styles.titleClass,
              isSelected
                ? "text-[12px] sm:text-[13px]"
                : "text-[11.5px] sm:text-[12.5px]"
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

      <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] w-full pt-0.5">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span className="text-slate-500 font-medium truncate">
            Giao:{" "}
            <span className="text-slate-700 font-bold">{assignedText}</span>
          </span>
          <span className="text-slate-300">•</span>
          <span
            className={cn(
              "inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded font-heading font-bold border truncate",
              styles.dueBadgeClass
            )}
          >
            <Clock className="w-2.5 h-2.5 flex-shrink-0 stroke-[2.5]" />
            <span className="truncate">{dueInfo.text}</span>
          </span>
        </div>

        <div className="inline-flex items-center gap-1 flex-shrink-0 font-heading font-black text-[11.5px] sm:text-[12.5px] text-[#D97706] ml-1">
          <span>{coinDisplay}</span>
          <Image
            src="/wheel/coin.webp"
            alt="Xu"
            width={16}
            height={16}
            unoptimized
            style={{ height: "auto" }}
            className="w-3.5 h-3.5 sm:w-4 sm:h-4 inline-block object-contain"
          />
        </div>
      </div>
    </button>
  );
});

export function MissionListSide({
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
  selectedMissionId,
  onSelectMission,
  lateSubmissionGraceDays = 7,
}: MissionListSideProps) {
  const tabs: {
    id: MissionFilter;
    label: string;
    activeClass: string;
    inactiveClass: string;
  }[] = [
    {
      id: "pending",
      label: `Còn hạn (${filterCounts.pending})`,
      activeClass:
        "bg-[#0284C7] text-white border-sky-300 shadow-[0_2px_0_#0369A1]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
    {
      id: "completed",
      label: `Đã nộp (${filterCounts.completed})`,
      activeClass:
        "bg-[#16A34A] text-white border-emerald-300 shadow-[0_2px_0_#15803D]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
    {
      id: "overdue",
      label: `Chưa nộp (${filterCounts.overdue})`,
      activeClass:
        "bg-[#DC2626] text-white border-rose-300 shadow-[0_2px_0_#B91C1C]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
  ];

  return (
    <div className="w-full flex flex-col h-full min-h-0">
      {/* Tấm biển gỗ tiêu đề: DANH SÁCH BÀI TẬP */}
      <div className="-mt-0.5 mb-1 sm:mb-1.5 flex justify-center flex-shrink-0">
        <MissionWoodBanner title="DANH SÁCH BÀI TẬP" />
      </div>

      {/* Thanh Tabs 3 mục: Còn hạn - Đã nộp - Chưa nộp */}
      <div
        data-tour="missions-filter-tabs"
        role="tablist"
        aria-label="Bộ lọc trạng thái bài tập"
        className="flex items-center justify-between gap-1 w-full bg-amber-900/10 p-0.5 rounded-full border border-amber-900/15 flex-shrink-0 mb-1.5 sm:mb-2"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selectedFilter === tab.id}
            onClick={() => onSelectFilter(tab.id)}
            className={cn(
              "flex-1 text-center py-1 lg:py-1.5 px-1 rounded-full font-heading font-black text-[9.5px] sm:text-[10.5px] lg:text-[11px] tracking-tight border transition-colors duration-150 motion-reduce:transition-none active:scale-95 shadow-xs truncate cursor-pointer",
              selectedFilter === tab.id ? tab.activeClass : tab.inactiveClass
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Danh sách nhiệm vụ (tối ưu compositing GPU + Infinite Scroll phân trang server) */}
      <div
        ref={containerRef}
        data-tour="missions-list-area"
        className="flex-1 flex flex-col gap-1 sm:gap-1.5 lg:gap-2.5 overflow-y-auto overflow-x-hidden overscroll-contain transform-gpu [contain:layout_paint] pl-0.5 pr-1 sm:pr-1.5 pt-0.5 min-h-0 pb-1"
      >
        {isInitialLoading ? (
          <div className="flex flex-col gap-2 py-1 animate-pulse">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-[62px] rounded-xl bg-white/75 border border-amber-200/80 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 flex-1">
                  <div className="w-7.5 h-7.5 rounded-lg bg-amber-200/60 shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3 w-3/4 rounded bg-amber-950/15" />
                    <div className="h-2.5 w-1/2 rounded bg-amber-950/10" />
                  </div>
                </div>
                <div className="h-4 w-10 rounded bg-amber-300/40 shrink-0" />
              </div>
            ))}
          </div>
        ) : isError && missions.length === 0 ? (
          <div className="py-10 flex flex-col items-center gap-2 text-center">
            <p className="text-rose-700 font-heading font-bold text-xs">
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
          <div className="py-8 text-center text-amber-800/60 font-heading font-medium text-xs">
            {selectedFilter === "pending" &&
              "Hiện chưa có bài tập nào đang còn hạn."}
            {selectedFilter === "completed" &&
              "Chưa có bài tập nào được nộp."}
            {selectedFilter === "overdue" &&
              "Tuyệt vời! Không có bài tập nào chưa nộp."}
          </div>
        ) : (
          <>
            {missions.map((mission, index) => (
              <MissionSideCard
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
                className="flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-heading font-bold text-amber-800/70 flex-shrink-0"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-700" />
                <span>
                  Đang tải thêm ({missions.length}/{totalInTab})...
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
