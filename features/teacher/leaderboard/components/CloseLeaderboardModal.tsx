"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Award,
  Flame,
  Loader2,
  Lock,
  SlidersHorizontal,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { AppRoutes } from "@/constants";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useLeaderboardContext } from "../contexts/LeaderboardContext";

interface CloseLeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Modal xác nhận Chốt sổ Bảng xếp hạng tháng & Tự động trao thưởng xu Top 1/2/3
 */
export function CloseLeaderboardModal({
  isOpen,
  onClose,
}: CloseLeaderboardModalProps) {
  useBodyScrollLock(isOpen);

  const {
    activeClassId,
    activeClassName,
    currentMonthLabel,
    isCurrentMonth,
    computed,
    isClosingLeaderboard,
    handleCloseLeaderboard,
  } = useLeaderboardContext();

  if (!isOpen) return null;

  const isAllClasses = !activeClassId || activeClassId === "all";
  const top3Coins = computed.topCoinsBoard
    .filter((s) => s.currentMonthCoins > 0)
    .slice(0, 3);
  const top3Leaders = computed.progressLeadersBoard
    .filter((s) => s.isImproved && !s.isNewStudent)
    .slice(0, 3);
  const top3Risers = computed.progressRisersBoard
    .filter((s) => s.isImproved && !s.isNewStudent)
    .slice(0, 3);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="close-leaderboard-title"
      onClick={() => {
        if (!isClosingLeaderboard) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90dvh] overflow-y-auto overscroll-contain bg-white rounded-2xl border border-[#E2E8F0] shadow-xl my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="close-leaderboard-title"
                className="text-base font-bold text-[#0F172A]"
              >
                Chốt sổ Bảng xếp hạng &amp; Trao thưởng xu
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isAllClasses
                  ? `Phạm vi: Toàn bộ các lớp đang hoạt động • ${currentMonthLabel}`
                  : `Phạm vi: ${activeClassName} • ${currentMonthLabel}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isClosingLeaderboard}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 leading-relaxed">
            <AlertTriangle
              className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-bold">
                Thứ hạng kỳ {currentMonthLabel} sẽ được đóng băng vĩnh viễn sau khi chốt.
              </p>
              <p>
                Hệ thống sẽ tự động cộng xu thưởng vào ví và ghi lịch sử giao dịch cho học sinh đạt Top 1, 2, 3 của cả 3 bảng theo mức thưởng đã thiết lập.
              </p>
              {isCurrentMonth && (
                <p className="font-semibold text-rose-700 pt-0.5">
                  Lưu ý: Kỳ tháng hiện tại vẫn chưa kết thúc. Nếu chốt sổ sớm, xu học tập các em kiếm thêm trong những ngày còn lại sẽ không làm thay đổi bảng xếp hạng kỳ này.
                </p>
              )}
            </div>
          </div>

          {/* Tóm tắt danh sách dự kiến khi chốt 1 lớp cụ thể */}
          {!isAllClasses ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0A62D6]">
                  <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Top Xu Học Tập ({top3Coins.length} suất nhận thưởng)</span>
                </div>
                {top3Coins.length > 0 ? (
                  <ul className="space-y-1 text-xs text-slate-700">
                    {top3Coins.map((s) => (
                      <li
                        key={s.studentId}
                        className="flex items-center justify-between"
                      >
                        <span className="font-semibold truncate">
                          #{s.rank} <StudentDisplayName name={s.fullName} />
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          {s.currentMonthCoins.toLocaleString("vi-VN")} xu tháng này
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">
                    Chưa có học sinh nào có xu học tập trong kỳ này.
                  </p>
                )}
              </div>

              {computed.hasPreviousMonthData && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-amber-200/80 bg-amber-50/30 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700">
                      <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tiến Bộ • Dẫn Đầu ({top3Leaders.length})</span>
                    </div>
                    {top3Leaders.length > 0 ? (
                      <ul className="space-y-1 text-xs text-slate-700">
                        {top3Leaders.map((s) => (
                          <li key={s.studentId} className="truncate font-medium">
                            #{s.rank} <StudentDisplayName name={s.fullName} /> (+{s.deltaCoins})
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-slate-400">
                        Chưa có học sinh tăng trưởng.
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tiến Bộ • Vươn Lên ({top3Risers.length})</span>
                    </div>
                    {top3Risers.length > 0 ? (
                      <ul className="space-y-1 text-xs text-slate-700">
                        {top3Risers.map((s) => (
                          <li key={s.studentId} className="truncate font-medium">
                            #{s.rank} <StudentDisplayName name={s.fullName} /> (+{s.deltaCoins})
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-slate-400">
                        Chưa có học sinh tăng trưởng.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-700 leading-relaxed">
              Hệ thống sẽ lần lượt tính xếp hạng và chốt sổ riêng cho từng lớp đang hoạt động. Các lớp đã chốt trước đó sẽ tự động được bỏ qua để tránh cộng xu trùng lặp.
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-slate-500 pt-1">
            <span>Muốn điều chỉnh mức xu thưởng trước khi chốt?</span>
            <Link
              href={AppRoutes.TEACHER.LEADERBOARD_CONFIG}
              className="inline-flex items-center gap-1 font-semibold text-[#0A62D6] hover:underline"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cấu hình Bảng xếp hạng</span>
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5">
          <button
            type="button"
            disabled={isClosingLeaderboard}
            onClick={onClose}
            className="w-full sm:w-auto h-10 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={isClosingLeaderboard}
            onClick={handleCloseLeaderboard}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-4 sm:px-5 rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            {isClosingLeaderboard ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Lock className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {isClosingLeaderboard
                ? "Đang chốt sổ & phát xu..."
                : "Xác nhận chốt sổ & Trao thưởng"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
