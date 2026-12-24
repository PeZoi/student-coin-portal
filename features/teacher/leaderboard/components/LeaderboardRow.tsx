"use client";

import { memo } from "react";
import Image from "next/image";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Gift,
  Minus,
} from "lucide-react";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { TableCell, TableRow } from "@/components/ui/table";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import { cn } from "@/lib/utils";
import { ProgressRankEntry, TopCoinsRankEntry } from "../types";

function RankNumberBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-yellow-100 text-yellow-800 border border-yellow-400 font-heading font-black text-xs tabular-nums">
        1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-200/80 text-slate-700 border border-slate-300 font-heading font-black text-xs tabular-nums">
        2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#F5E6DC] text-[#8C4320] border border-[#D4A484] font-heading font-black text-xs tabular-nums">
        3
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full text-slate-500 font-bold text-xs tabular-nums">
      {rank}
    </span>
  );
}

interface TopCoinsRowProps {
  item: TopCoinsRankEntry;
  showClassBadge: boolean;
  isClosed: boolean;
}

export const TopCoinsRow = memo(function TopCoinsRow({
  item,
  showClassBadge,
  isClosed,
}: TopCoinsRowProps) {
  return (
    <TableRow>
      <TableCell className="px-2.5 sm:px-4">
        <RankNumberBadge rank={item.rank} />
      </TableCell>

      <TableCell className="px-2.5 sm:px-4">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 sm:min-w-[180px]">
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
            <Image
              src={item.avatarUrl}
              alt={item.fullName}
              fill
              sizes="36px"
              unoptimized
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <p className="text-xs sm:text-sm font-bold text-[#0F172A] leading-snug truncate">
                <StudentDisplayName name={item.fullName} />
              </p>
              {showClassBadge && item.className && (
                <span className="inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  {item.className}
                </span>
              )}
            </div>
            {isClosed && item.bonusCoins && item.bonusCoins > 0 ? (
              <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                <Gift className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Đã thưởng +{item.bonusCoins.toLocaleString("vi-VN")} xu</span>
              </span>
            ) : null}
          </div>
        </div>
      </TableCell>

      <TableCell className="hidden sm:table-cell whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tabular-nums">
          <CheckCircle2
            className="w-3.5 h-3.5 text-emerald-600 shrink-0"
            aria-hidden="true"
          />
          <span>{item.completedMissionsCount} bài hoàn thành</span>
        </span>
      </TableCell>

      <TableCell className="hidden md:table-cell whitespace-nowrap">
        {item.deltaCoins === null ? (
          <span className="text-xs text-slate-400 italic">Tháng khởi đầu</span>
        ) : item.deltaCoins > 0 ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#15803D] border border-[#ABEFC6] tabular-nums">
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+{item.deltaCoins.toLocaleString("vi-VN")} xu</span>
          </span>
        ) : item.deltaCoins < 0 ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 tabular-nums">
            <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{item.deltaCoins.toLocaleString("vi-VN")} xu</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <Minus className="w-3 h-3" aria-hidden="true" />
            <span>Giữ nguyên</span>
          </span>
        )}
      </TableCell>

      <TableCell align="right" className="px-2.5 sm:px-4 whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5 font-heading font-black text-sm tabular-nums">
          <Image
            src={WHEEL_ASSETS.COIN}
            alt="Xu"
            width={16}
            height={16}
            unoptimized
            style={{ height: "auto" }}
            className="w-4 h-4 object-contain shrink-0"
          />
          <span className="text-[#B45309]">
            {item.currentMonthCoins.toLocaleString("vi-VN")}
          </span>
          <span className="text-xs font-bold text-amber-600">xu</span>
        </span>
      </TableCell>
    </TableRow>
  );
});

interface ProgressRankRowProps {
  item: ProgressRankEntry;
  showClassBadge: boolean;
  isClosed: boolean;
}

export const ProgressRankRow = memo(function ProgressRankRow({
  item,
  showClassBadge,
  isClosed,
}: ProgressRankRowProps) {
  const deltaSign = item.deltaCoins > 0 ? "+" : "";

  return (
    <TableRow>
      <TableCell className="px-2.5 sm:px-4">
        <RankNumberBadge rank={item.rank} />
      </TableCell>

      <TableCell className="px-2.5 sm:px-4">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 sm:min-w-[180px]">
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
            <Image
              src={item.avatarUrl}
              alt={item.fullName}
              fill
              sizes="36px"
              unoptimized
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <p className="text-xs sm:text-sm font-bold text-[#0F172A] leading-snug truncate">
                <StudentDisplayName name={item.fullName} />
              </p>
              {showClassBadge && item.className && (
                <span className="inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  {item.className}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-[11px] sm:text-xs text-[#64748B]">
                {item.completedMissionsCount} bài
                <span className="hidden sm:inline"> tập hoàn thành tháng này</span>
              </p>
              {isClosed && item.bonusCoins && item.bonusCoins > 0 ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                  <Gift className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>+{item.bonusCoins.toLocaleString("vi-VN")} xu</span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </TableCell>

      <TableCell className="hidden sm:table-cell whitespace-nowrap">
        {item.isNewStudent ? (
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-[#EAF2FF] text-[#0A62D6] border border-[#CFE1FB]">
            Học sinh mới
          </span>
        ) : (
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
            Hạng #{item.prevMonthRank}
          </span>
        )}
      </TableCell>

      <TableCell className="hidden md:table-cell whitespace-nowrap">
        <div className="inline-flex items-center gap-2 text-xs font-semibold tabular-nums">
          <span className="text-[#64748B]">
            {item.prevMonthCoins.toLocaleString("vi-VN")} xu
          </span>
          <span className="text-slate-300">→</span>
          <span className="font-bold text-[#B45309]">
            {item.currentMonthCoins.toLocaleString("vi-VN")} xu
          </span>
        </div>
      </TableCell>

      <TableCell align="right" className="px-2.5 sm:px-4 whitespace-nowrap">
        <div className="inline-flex flex-col items-end">
          {item.isNewStudent ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
              Chưa xét tiến bộ
            </span>
          ) : item.deltaCoins === 0 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
              <Minus className="w-3 h-3" aria-hidden="true" />
              <span>Giữ nguyên</span>
            </span>
          ) : (
            <span
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border tabular-nums",
                item.isImproved
                  ? "bg-[#ECFDF3] text-[#15803D] border-[#ABEFC6]"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              )}
            >
              {item.isImproved ? (
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {deltaSign}
                {item.deltaCoins.toLocaleString("vi-VN")} xu
              </span>
            </span>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
});
