"use client";

import { memo } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Copy,
  Flame,
  TrendingUp,
  Trophy,
  Wallet,
} from "lucide-react";
import { WHEEL_ASSETS } from "@/constants/wheel";
import {
  cn,
  formatNumberInput,
  onlyNumberKeyDown,
  parseFormattedNumber,
} from "@/lib/utils";
import { LEADERBOARD_BOARDS_META } from "../constants";
import {
  BoardRewardTierForm,
  LeaderboardBoardKey,
  LeaderboardConfigFormState,
} from "../types";

interface BoardRewardsConfigCardProps {
  boards: LeaderboardConfigFormState["boards"];
  boardSubtotals: {
    top_coins: number;
    progress_leaders: number;
    progress_risers: number;
    totalPerClass: number;
  };
  onUpdateBoardCoin: (
    boardKey: LeaderboardBoardKey,
    rankField: keyof BoardRewardTierForm,
    coins: number
  ) => void;
  onApplyTopCoinsToAll: () => void;
}

const BOARD_THEME_STYLES = {
  blue: {
    border: "border-[#CFE1FB]",
    headerBg: "bg-[#F5F9FF]",
    iconBg: "bg-[#0A62D6] text-white",
    titleColor: "text-[#0A62D6]",
    Icon: Trophy,
  },
  amber: {
    border: "border-amber-200",
    headerBg: "bg-amber-50/70",
    iconBg: "bg-amber-500 text-white",
    titleColor: "text-amber-700",
    Icon: Flame,
  },
  emerald: {
    border: "border-emerald-200",
    headerBg: "bg-emerald-50/70",
    iconBg: "bg-emerald-600 text-white",
    titleColor: "text-emerald-700",
    Icon: TrendingUp,
  },
} as const;

const RANK_ROWS: readonly {
  field: keyof BoardRewardTierForm;
  label: string;
  badgeText: string;
  badgeClass: string;
}[] = [
  {
    field: "top1Coins",
    label: "Hạng 1",
    badgeText: "Top 1",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
  },
  {
    field: "top2Coins",
    label: "Hạng 2",
    badgeText: "Top 2",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-300",
  },
  {
    field: "top3Coins",
    label: "Hạng 3",
    badgeText: "Top 3",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-300",
  },
] as const;

export const BoardRewardsConfigCard = memo(function BoardRewardsConfigCard({
  boards,
  boardSubtotals,
  onUpdateBoardCoin,
  onApplyTopCoinsToAll,
}: BoardRewardsConfigCardProps) {
  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
      {/* Header Card */}
      <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              Cơ cấu xu thưởng cho cả 3 Bảng xếp hạng
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Cấu hình số xu thưởng riêng biệt cho Top 1, Top 2 và Top 3 của từng bảng thi đua.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onApplyTopCoinsToAll}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Copy className="w-3.5 h-3.5 text-[#0A62D6]" aria-hidden="true" />
          <span>Đồng bộ mức Bảng 1 cho cả 3 bảng</span>
        </button>
      </div>

      {/* 3 Board Cards Grid */}
      <div className="p-6 space-y-5">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {LEADERBOARD_BOARDS_META.map((board) => {
            const tier = boards[board.key];
            const subtotal = boardSubtotals[board.key];
            const isOrderInvalid =
              tier.top1Coins < tier.top2Coins ||
              tier.top2Coins < tier.top3Coins;

            const themeStyles = BOARD_THEME_STYLES[board.accentTheme];
            const BoardIcon = themeStyles.Icon;

            return (
              <div
                key={board.key}
                className={cn(
                  "rounded-2xl border bg-white overflow-hidden flex flex-col justify-between",
                  isOrderInvalid ? "border-rose-300 ring-1 ring-rose-200" : themeStyles.border
                )}
              >
                {/* Board Header */}
                <div className={cn("p-4 border-b", themeStyles.headerBg, themeStyles.border)}>
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs",
                        themeStyles.iconBg
                      )}
                    >
                      <BoardIcon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <h3
                      className={cn(
                        "text-sm font-bold leading-snug",
                        themeStyles.titleColor
                      )}
                    >
                      {board.title}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {board.description}
                  </p>
                </div>

                {/* Top 1 / 2 / 3 Inputs */}
                <div className="p-4 space-y-3 flex-1">
                  {RANK_ROWS.map((row) => {
                    const inputId = `${board.key}-${row.field}`;
                    return (
                      <div key={row.field}>
                        <div className="flex items-center justify-between mb-1">
                          <label
                            htmlFor={inputId}
                            className="text-xs font-semibold text-slate-700"
                          >
                            {row.label}
                          </label>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-md text-[11px] font-bold border",
                              row.badgeClass
                            )}
                          >
                            {row.badgeText}
                          </span>
                        </div>
                        <div className="relative">
                          <input
                            id={inputId}
                            type="text"
                            inputMode="numeric"
                            onKeyDown={onlyNumberKeyDown}
                            value={formatNumberInput(tier[row.field])}
                            onChange={(e) =>
                              onUpdateBoardCoin(
                                board.key,
                                row.field,
                                parseFormattedNumber(e.target.value)
                              )
                            }
                            className={cn(
                              "w-full h-10 pl-3.5 pr-11 rounded-xl bg-white border text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 transition-all",
                              isOrderInvalid
                                ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200/50"
                                : "border-slate-200 focus:border-[#0A62D6] focus:ring-[#0A62D6]/15"
                            )}
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-amber-600 pointer-events-none">
                            xu
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {isOrderInvalid && (
                    <div className="flex items-start gap-1.5 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-700">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        Mức thưởng phải giảm dần theo thứ hạng (Top 1 ≥ Top 2 ≥ Top 3).
                      </span>
                    </div>
                  )}
                </div>

                {/* Board Subtotal Footer */}
                <div className="px-4 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    Tổng quỹ bảng này
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-black text-[#B45309] tabular-nums">
                    <Image
                      src={WHEEL_ASSETS.COIN}
                      alt="Xu"
                      width={16}
                      height={16}
                      unoptimized
                      style={{ height: "auto" }}
                      className="w-4 h-4 object-contain"
                    />
                    <span>{subtotal.toLocaleString("vi-VN")} xu</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tổng ngân sách thưởng dự kiến / lớp / tháng */}
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#0F172A]">
                Tổng ngân sách thưởng tối đa cho mỗi lớp / tháng
              </p>
              <p className="text-[11px] text-[#64748B]">
                Tính tổng Top 1, Top 2, Top 3 của cả 3 bảng thi đua (tối đa 9 suất thưởng / lớp).
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-base font-black text-[#B45309] tabular-nums shrink-0">
            <Image
              src={WHEEL_ASSETS.COIN}
              alt="Xu"
              width={18}
              height={18}
              unoptimized
              style={{ height: "auto" }}
              className="w-4.5 h-4.5 object-contain"
            />
            <span>{boardSubtotals.totalPerClass.toLocaleString("vi-VN")} xu</span>
          </div>
        </div>
      </div>
    </section>
  );
});
