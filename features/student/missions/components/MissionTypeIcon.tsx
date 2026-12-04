"use client";

import Image from "next/image";
import { AlertCircle, Check, Clock, RotateCcw } from "lucide-react";
import { StudentMissionStatus } from "@/constants";
import { DEFAULT_AI_PROMPT_TEMPLATES } from "@/constants/aiPrompts";
import { cn } from "@/lib/utils";
import { StudentMissionItem } from "../types";

interface MissionTypeIconProps {
  mission: Pick<
    StudentMissionItem,
    "title" | "submissionType" | "studentStatus" | "isOverdue"
  >;
  size?: "sm" | "md";
}

/**
 * Hiển thị ảnh minh họa loại bài tập (tự luận / minh chứng app) + huy hiệu trạng thái trên góc
 * - Dùng chung cho cả danh sách Desktop và Mobile (DRY)
 */
export function MissionTypeIcon({
  mission,
  size = "sm",
}: MissionTypeIconProps) {
  const media = DEFAULT_AI_PROMPT_TEMPLATES[mission.submissionType];
  const isApproved = mission.studentStatus === StudentMissionStatus.APPROVED;
  const isSubmitted = mission.studentStatus === StudentMissionStatus.SUBMITTED;
  const isRejected = mission.studentStatus === StudentMissionStatus.REJECTED;

  return (
    <div
      className={cn(
        "relative rounded-lg border flex items-center justify-center flex-shrink-0 shadow-2xs",
        media.iconBgClass,
        media.iconBorderClass,
        size === "sm" ? "w-7 h-7 sm:w-7.5 sm:h-7.5" : "w-8 h-8"
      )}
    >
      <Image
        src={media.iconSrc}
        alt={mission.title}
        width={24}
        height={24}
        unoptimized
        style={{ height: "auto" }}
        className={cn("object-contain", size === "sm" ? "w-5 h-5" : "w-5.5 h-5.5")}
      />

      {isApproved ? (
        <div
          aria-label="Đã hoàn thành"
          className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-600 text-white flex items-center justify-center border border-white shadow-xs"
        >
          <Check className="w-2.5 h-2.5 stroke-[3.5]" />
        </div>
      ) : isSubmitted ? (
        <div
          aria-label="Chờ cô chấm"
          className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-sky-600 text-white flex items-center justify-center border border-white shadow-xs"
        >
          <Clock className="w-2.5 h-2.5 stroke-[3]" />
        </div>
      ) : isRejected ? (
        <div
          aria-label="Cần sửa lại"
          className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-500 text-white flex items-center justify-center border border-white shadow-xs"
        >
          <RotateCcw className="w-2.5 h-2.5 stroke-[3]" />
        </div>
      ) : mission.isOverdue ? (
        <div
          aria-label="Đã quá hạn"
          className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-600 text-white flex items-center justify-center border border-white shadow-xs"
        >
          <AlertCircle className="w-2.5 h-2.5 stroke-[3]" />
        </div>
      ) : null}
    </div>
  );
}
