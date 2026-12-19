"use client";

import React from "react";
import { Flame, Sparkles, TrendingUp, Trophy, X } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { cn } from "@/lib/utils";

interface StudentLeaderboardRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  rewardConfig: {
    top1BonusCoins: number;
    top2BonusCoins: number;
    top3BonusCoins: number;
    boards?: {
      top_coins: { top1Coins: number; top2Coins: number; top3Coins: number };
      progress_leaders: { top1Coins: number; top2Coins: number; top3Coins: number };
      progress_risers: { top1Coins: number; top2Coins: number; top3Coins: number };
    };
  };
}

/**
 * Modal giải thích luật 3 bảng xếp hạng thi đua thân thiện dành cho học sinh
 */
export function StudentLeaderboardRuleModal({
  isOpen,
  onClose,
  rewardConfig,
}: StudentLeaderboardRuleModalProps) {
  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-ranking-rules-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "w-full max-w-xl max-h-[90dvh] flex flex-col my-auto",
          STUDENT_MODAL_THEME.frame
        )}
      >
        {/* Header Game UI đồng bộ */}
        <div className={STUDENT_MODAL_THEME.header}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-400 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2
                id="student-ranking-rules-title"
                className={cn(STUDENT_MODAL_THEME.title, "uppercase truncate")}
              >
                Luật Xếp Hạng Thi Đua
              </h2>
              <p className={cn(STUDENT_MODAL_THEME.subtitle, "truncate")}>
                Công bằng để bạn nào chăm chỉ cũng có cơ hội lên Top!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className={STUDENT_MODAL_THEME.closeButton}
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Nội dung */}
        <div
          className={cn(
            "p-4 sm:p-5 space-y-3.5 flex-1 min-h-0 overflow-y-auto overscroll-contain font-heading",
            STUDENT_MODAL_THEME.bodyBg
          )}
        >
          {/* 1. Xu học tập */}
          <div className="rounded-2xl bg-sky-50 border-2 border-sky-200/80 p-3.5">
            <div className="flex items-center gap-2 text-sm font-black text-[#006ED6]">
              <Trophy className="w-4 h-4 flex-shrink-0" />
              <span>1. Top Xu Tháng Này</span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-1 leading-relaxed">
              Tính theo tổng <strong>Xu làm bài tập</strong> và{" "}
              <strong>Xu thưởng phát biểu / khen ngợi</strong> từ thầy cô trong
              tháng (<em>không tính xu vòng quay may mắn</em>). Bằng xu sẽ ưu
              tiên bạn hoàn thành nhiều bài tập hơn.
            </p>
          </div>

          {/* 2. Chia 2 bảng Tiến bộ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-amber-50/90 border-2 border-amber-200 p-3.5">
              <div className="flex items-center gap-1.5 text-sm font-black text-amber-700">
                <Flame className="w-4 h-4 flex-shrink-0" />
                <span>2. Tiến Bộ • Dẫn Đầu</span>
              </div>
              <p className="text-xs font-semibold text-slate-700 mt-1 leading-relaxed">
                Dành cho <strong>nửa trên lớp tháng trước</strong> cùng nhau giữ
                vững phong độ và chinh phục mốc xu cao hơn nữa.
              </p>
            </div>

            <div className="rounded-2xl bg-emerald-50/90 border-2 border-emerald-200 p-3.5">
              <div className="flex items-center gap-1.5 text-sm font-black text-emerald-700">
                <TrendingUp className="w-4 h-4 flex-shrink-0" />
                <span>3. Tiến Bộ • Vươn Lên</span>
              </div>
              <p className="text-xs font-semibold text-slate-700 mt-1 leading-relaxed">
                Dành cho <strong>nửa sau lớp tháng trước</strong> cùng nhau bứt
                tốc! Học sinh mới vào lớp trong tháng sẽ bắt đầu xét tiến bộ từ
                tháng sau.
              </p>
            </div>
          </div>

          {/* 3. Công thức + Mức thưởng */}
          <div className="rounded-2xl bg-slate-50 border-2 border-slate-200/80 p-3.5 space-y-2">
            <p className="text-xs sm:text-sm font-black text-slate-800">
              Cách tính Tiến Bộ &amp; Phần Thưởng Cuối Tháng
            </p>
            <div className="rounded-xl bg-[#0B4899] text-white px-3.5 py-2 text-xs sm:text-sm font-black text-center">
              Xu tiến bộ = Xu tháng này − Xu tháng trước
            </div>
            {rewardConfig.boards &&
            (rewardConfig.boards.top_coins.top1Coins !==
              rewardConfig.boards.progress_leaders.top1Coins ||
              rewardConfig.boards.top_coins.top2Coins !==
                rewardConfig.boards.progress_leaders.top2Coins ||
              rewardConfig.boards.top_coins.top3Coins !==
                rewardConfig.boards.progress_leaders.top3Coins ||
              rewardConfig.boards.top_coins.top1Coins !==
                rewardConfig.boards.progress_risers.top1Coins ||
              rewardConfig.boards.top_coins.top2Coins !==
                rewardConfig.boards.progress_risers.top2Coins ||
              rewardConfig.boards.top_coins.top3Coins !==
                rewardConfig.boards.progress_risers.top3Coins) ? (
              <div className="space-y-1 text-xs font-semibold text-slate-600 leading-relaxed">
                <p>
                  • <strong>Top Xu Tháng Này:</strong>{" "}
                  <strong className="text-amber-600">
                    +{rewardConfig.boards.top_coins.top1Coins} / +
                    {rewardConfig.boards.top_coins.top2Coins} / +
                    {rewardConfig.boards.top_coins.top3Coins} xu
                  </strong>
                </p>
                <p>
                  • <strong>Tiến Bộ • Dẫn Đầu:</strong>{" "}
                  <strong className="text-amber-600">
                    +{rewardConfig.boards.progress_leaders.top1Coins} / +
                    {rewardConfig.boards.progress_leaders.top2Coins} / +
                    {rewardConfig.boards.progress_leaders.top3Coins} xu
                  </strong>
                </p>
                <p>
                  • <strong>Tiến Bộ • Vươn Lên:</strong>{" "}
                  <strong className="text-amber-600">
                    +{rewardConfig.boards.progress_risers.top1Coins} / +
                    {rewardConfig.boards.progress_risers.top2Coins} / +
                    {rewardConfig.boards.progress_risers.top3Coins} xu
                  </strong>
                </p>
              </div>
            ) : (
              <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                Top 3 xuất sắc nhất mỗi bảng cuối tháng nhận thưởng nóng:{" "}
                <strong className="text-amber-600">
                  Top 1: +{rewardConfig.top1BonusCoins} xu
                </strong>
                ,{" "}
                <strong className="text-amber-600">
                  Top 2: +{rewardConfig.top2BonusCoins} xu
                </strong>
                ,{" "}
                <strong className="text-amber-600">
                  Top 3: +{rewardConfig.top3BonusCoins} xu
                </strong>
                .
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className={STUDENT_MODAL_THEME.footer}>
          <Button3D
            variant="yellow"
            size="sm"
            onClick={onClose}
            className="px-6"
          >
            Con hiểu rồi ạ!
          </Button3D>
        </div>
      </div>
    </div>
  );
}
