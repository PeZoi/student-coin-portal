"use client";

import Image from "next/image";
import { ChevronRight, Clock } from "lucide-react";
import { StudentMissionStatus } from "@/constants/missions";
import { formatShortDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { checkIsMissionOverdue } from "../hooks/useMissionFilter";
import { MissionFilter, MissionItem } from "../types";
import { formatDueLabel, URGENCY_STYLES } from "../utils/formatDueLabel";
import { MissionTypeIcon } from "./MissionTypeIcon";
import { MissionWoodBanner } from "./MissionWoodBanner";

interface MissionListSideProps {
  missions: MissionItem[];
  selectedFilter: MissionFilter;
  onSelectFilter: (filter: MissionFilter) => void;
  filterCounts: { pending: number; completed: number; overdue: number };
  selectedMissionId: string;
  onSelectMission: (mission: MissionItem) => void;
}

export function MissionListSide({
  missions,
  selectedFilter,
  onSelectFilter,
  filterCounts,
  selectedMissionId,
  onSelectMission,
}: MissionListSideProps) {
  const tabs: {
    id: MissionFilter;
    label: string;
    activeClass: string;
    inactiveClass: string;
  }[] = [
    {
      id: "pending",
      label: `Chưa xong (${filterCounts.pending})`,
      activeClass:
        "bg-[#0284C7] text-white border-sky-300 shadow-[0_2px_0_#0369A1]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
    {
      id: "completed",
      label: `Đã xong (${filterCounts.completed})`,
      activeClass:
        "bg-[#16A34A] text-white border-emerald-300 shadow-[0_2px_0_#15803D]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
    {
      id: "overdue",
      label: `Quá hạn (${filterCounts.overdue})`,
      activeClass:
        "bg-[#DC2626] text-white border-rose-300 shadow-[0_2px_0_#B91C1C]",
      inactiveClass:
        "bg-amber-950/5 text-amber-950/80 hover:bg-amber-950/10 border-transparent",
    },
  ];

  return (
    <div className="w-full flex flex-col h-full">
      {/* Tấm biển gỗ tiêu đề: DANH SÁCH NHIỆM VỤ */}
      <div className="-mt-0.5 mb-1 sm:mb-1.5 flex justify-center flex-shrink-0">
        <MissionWoodBanner title="DANH SÁCH NHIỆM VỤ" />
      </div>

      {/* Thanh Tabs 3 mục: Chưa xong - Đã xong - Quá hạn */}
      <div
        data-tour="missions-filter-tabs"
        role="tablist"
        aria-label="Bộ lọc trạng thái nhiệm vụ"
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
              "flex-1 text-center py-1 lg:py-1.5 px-1 rounded-full font-heading font-black text-[9.5px] sm:text-[10.5px] lg:text-[11px] tracking-tight border transition-all duration-200 motion-reduce:transition-none active:scale-95 shadow-xs truncate cursor-pointer",
              selectedFilter === tab.id ? tab.activeClass : tab.inactiveClass
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Danh sách nhiệm vụ */}
      <div
        data-tour="missions-list-area"
        className="flex-1 flex flex-col gap-1 sm:gap-1.5 lg:gap-3 overflow-y-auto pr-1 sm:pr-1.5 min-h-0 pb-0.5 [scrollbar-width:thin] [scrollbar-color:rgba(180,83,9,0.45)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-amber-950/5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-amber-800/40 hover:[&::-webkit-scrollbar-thumb]:bg-amber-800/70 [&::-webkit-scrollbar-thumb]:rounded-full"
      >
        {missions.length === 0 ? (
          <div className="py-8 text-center text-amber-800/60 font-heading font-medium text-xs">
            {selectedFilter === "pending" &&
              "Tuyệt vời! Không còn nhiệm vụ nào cần làm."}
            {selectedFilter === "completed" &&
              "Chưa có nhiệm vụ nào hoàn thành."}
            {selectedFilter === "overdue" &&
              "Không có nhiệm vụ nào bị quá hạn."}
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

            const assignedText = formatShortDateTime(mission.assignedAt);
            const dueInfo = formatDueLabel(mission.dueAt, {
              isCompleted: mission.isCompleted,
              status: mission.status,
              studentStatus: mission.studentStatus,
            });
            const urgencyStyle = URGENCY_STYLES[dueInfo.urgency];

            const statusConfig = isApproved
              ? {
                  dueBadge: cn(
                    urgencyStyle.bg,
                    urgencyStyle.text,
                    urgencyStyle.border
                  ),
                  cardBase:
                    "bg-[#F0FDF4]/90 hover:bg-white border border-[#86EFAC]/85",
                }
              : isSubmitted
              ? {
                  dueBadge: cn(
                    urgencyStyle.bg,
                    urgencyStyle.text,
                    urgencyStyle.border
                  ),
                  cardBase:
                    "bg-sky-50/85 hover:bg-white border border-sky-200/85",
                }
              : isRejected || isOverdueItem
              ? {
                  dueBadge: cn(
                    urgencyStyle.bg,
                    urgencyStyle.text,
                    urgencyStyle.border,
                    "font-extrabold"
                  ),
                  cardBase:
                    "bg-[#FFF1F2]/90 hover:bg-white border border-rose-300/85",
                }
              : {
                  dueBadge: cn(
                    urgencyStyle.bg,
                    urgencyStyle.text,
                    urgencyStyle.border
                  ),
                  cardBase:
                    "bg-white/90 hover:bg-white border border-amber-950/15",
                };

            const cardStyle = isSelected
              ? "bg-[#FFFBEB] border-2 border-amber-600 shadow-[0_2px_8px_rgba(217,119,6,0.22)]"
              : statusConfig.cardBase;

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
                  "w-full text-left relative rounded-xl p-2 sm:p-2.5 cursor-pointer transition-all duration-150 motion-reduce:transition-none select-none flex flex-col justify-between gap-1.5 flex-shrink-0 min-h-[58px] sm:min-h-[62px] focus-visible:outline-2 focus-visible:outline-amber-600 focus-visible:outline-offset-1 active:scale-[0.99] shadow-xs",
                  cardStyle
                )}
              >
                <div className="flex items-center justify-between gap-2 min-w-0 w-full">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <MissionTypeIcon mission={mission} size="sm" />

                    <span
                      className={cn(
                        "font-heading font-black leading-tight line-clamp-1 sm:line-clamp-2 min-w-0 flex-1",
                        isSelected
                          ? "text-[#78350F] text-[12px] sm:text-[13px]"
                          : isOverdueItem || isRejected
                          ? "text-rose-950 text-[11.5px] sm:text-[12.5px]"
                          : "text-amber-950 text-[11.5px] sm:text-[12.5px]"
                      )}
                    >
                      {mission.title}
                    </span>
                  </div>

                  <ChevronRight
                    className={cn(
                      "w-4 h-4 flex-shrink-0 transition-colors",
                      isSelected
                        ? "stroke-[2.5] text-[#D97706]"
                        : "text-amber-800/40"
                    )}
                  />
                </div>

                <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[10px] w-full pt-0.5">
                  <div className="flex items-center gap-1.5 min-w-0 truncate">
                    <span className="text-slate-500 font-medium truncate">
                      Giao:{" "}
                      <span className="text-slate-700 font-bold">
                        {assignedText}
                      </span>
                    </span>
                    <span className="text-slate-300">•</span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded font-heading font-bold border truncate",
                        statusConfig.dueBadge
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
                      className="w-3.5 h-3.5 sm:w-4 sm:h-4 inline-block object-contain drop-shadow-2xs"
                    />
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
