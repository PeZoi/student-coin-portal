"use client";

import Image from "next/image";
import React, { useEffect, useRef, useState } from "react";
import { ChevronRight, Clock } from "lucide-react";
import { StudentMissionStatus } from "@/constants/missions";
import { cn } from "@/lib/utils";
import { checkIsMissionOverdue } from "../hooks/useMissionFilter";
import { MissionFilter, MissionItem } from "../types";
import { formatDueLabel, URGENCY_STYLES } from "../utils/formatDueLabel";
import { MissionTypeIcon } from "./MissionTypeIcon";
import { MissionWoodBanner } from "./MissionWoodBanner";

interface MissionListMobileProps {
  missions: MissionItem[];
  selectedFilter: MissionFilter;
  onSelectFilter: (filter: MissionFilter) => void;
  filterCounts: { pending: number; completed: number; overdue: number };
  selectedMissionId?: string;
  onSelectMission: (mission: MissionItem) => void;
  lateSubmissionGraceDays?: number;
}

export function MissionListMobile({
  missions,
  selectedFilter,
  onSelectFilter,
  filterCounts,
  selectedMissionId,
  onSelectMission,
  lateSubmissionGraceDays = 7,
}: MissionListMobileProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showBottomFade, setShowBottomFade] = useState(true);

  const tabs: {
    id: MissionFilter;
    label: string;
    count: number;
    activeClass: string;
    inactiveClass: string;
  }[] = [
    {
      id: "pending",
      label: "Chưa xong",
      count: filterCounts.pending,
      activeClass:
        "bg-[#0284C7] text-white border-sky-300 shadow-[0_2px_0_#0369A1]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
    {
      id: "completed",
      label: "Đã xong",
      count: filterCounts.completed,
      activeClass:
        "bg-[#16A34A] text-white border-emerald-300 shadow-[0_2px_0_#15803D]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
    {
      id: "overdue",
      label: "Quá hạn",
      count: filterCounts.overdue,
      activeClass:
        "bg-[#DC2626] text-white border-rose-300 shadow-[0_2px_0_#B91C1C]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
  ];

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const isAtBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10;
    setShowBottomFade(!isAtBottom);
  };

  useEffect(() => {
    handleScroll();
  }, [missions]);

  return (
    <div className="w-full flex flex-col h-full select-none min-h-0 relative">
      {/* Tấm biển gỗ tiêu đề nhỏ gọn */}
      <div className="-mt-1 mb-1.5 flex justify-center flex-shrink-0">
        <MissionWoodBanner title="BÀI TẬP NHẬN XU" />
      </div>

      {/* Thanh Tabs 3 mục */}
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
              "flex-1 h-9 sm:h-10 flex items-center justify-center gap-1.5 px-2 rounded-full font-heading font-black text-xs sm:text-[13px] tracking-tight border transition-all duration-200 motion-reduce:transition-none active:scale-95 shadow-xs cursor-pointer truncate",
              selectedFilter === tab.id ? tab.activeClass : tab.inactiveClass
            )}
          >
            <span>{tab.label}</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] sm:text-[11px] font-bold leading-none",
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

      {/* Danh sách thẻ */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          data-tour="missions-list-area"
          className="flex-1 flex flex-col gap-2 sm:gap-2.5 overflow-y-auto overscroll-contain pr-1 pb-4 min-h-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {missions.length === 0 ? (
            <div className="py-12 text-center text-amber-800/70 font-heading font-bold text-xs sm:text-sm">
              {selectedFilter === "pending" &&
                "Tuyệt vời! Bạn không còn bài tập nào cần làm."}
              {selectedFilter === "completed" &&
                "Chưa có bài tập nào được hoàn thành."}
              {selectedFilter === "overdue" &&
                "Không có bài tập nào bị quá hạn."}
            </div>
          ) : (
            missions.map((mission, index) => {
              const isSelected = selectedMissionId === mission.id;
              const isApproved =
                mission.studentStatus === StudentMissionStatus.APPROVED;
              const isSubmitted =
                mission.studentStatus === StudentMissionStatus.SUBMITTED;
              const isRejected =
                mission.studentStatus === StudentMissionStatus.REJECTED;
              const isOverdueItem = checkIsMissionOverdue(mission);

              const dueInfo = formatDueLabel(mission.dueAt, {
                isCompleted: mission.isCompleted,
                isArchived: mission.isArchived,
                lateSubmissionGraceDays,
                status: mission.status,
                studentStatus: mission.studentStatus,
              });
              const urgencyStyle = URGENCY_STYLES[dueInfo.urgency];

              const coinDisplay = isApproved
                ? `+${mission.rewardCoins}`
                : mission.minRewardCoins === mission.maxRewardCoins
                ? `+${mission.maxRewardCoins}`
                : `+${mission.minRewardCoins}~${mission.maxRewardCoins}`;

              return (
                <button
                  type="button"
                  key={mission.id}
                  data-tour={index === 0 ? "mission-first-card" : undefined}
                  onClick={() => onSelectMission(mission)}
                  aria-pressed={isSelected}
                  aria-current={isSelected ? "true" : undefined}
                  className={cn(
                    "w-full text-left relative rounded-xl p-2.5 sm:p-3 cursor-pointer transition-all duration-150 motion-reduce:transition-none select-none flex flex-col justify-between gap-1.5 flex-shrink-0 min-h-[64px] sm:min-h-[68px] focus-visible:outline-2 focus-visible:outline-amber-600 focus-visible:outline-offset-1 active:scale-[0.985] shadow-xs",
                    isSelected
                      ? "bg-[#FFFBEB] border-2 border-amber-600 shadow-[0_2px_8px_rgba(217,119,6,0.25)]"
                      : isApproved
                      ? "bg-[#F0FDF4]/90 hover:bg-white border border-[#86EFAC]/85"
                      : isSubmitted
                      ? "bg-sky-50/85 hover:bg-white border border-sky-200/85"
                      : isRejected || isOverdueItem
                      ? "bg-[#FFF1F2]/90 hover:bg-white border border-rose-300/85"
                      : "bg-white/90 hover:bg-white border border-amber-950/15"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 min-w-0 w-full">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <MissionTypeIcon mission={mission} size="sm" />

                      <span className="font-heading font-black text-amber-950 text-[13px] sm:text-[14px] leading-tight line-clamp-2 min-w-0 flex-1">
                        {mission.title}
                      </span>
                    </div>

                    <ChevronRight className="w-4 h-4 text-amber-800/40 flex-shrink-0" />
                  </div>

                  <div className="flex items-center justify-between gap-1.5 w-full pt-0.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] sm:text-[11.5px] font-heading font-bold border truncate",
                        urgencyStyle.bg,
                        urgencyStyle.text,
                        urgencyStyle.border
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
                        className="w-4 h-4 inline-block object-contain drop-shadow-2xs"
                      />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {showBottomFade && missions.length > 3 && (
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-8 pointer-events-none bg-gradient-to-t from-[#FFFDF7] via-[#FFFDF7]/60 to-transparent z-10 transition-opacity duration-200"
          />
        )}
      </div>
    </div>
  );
}
