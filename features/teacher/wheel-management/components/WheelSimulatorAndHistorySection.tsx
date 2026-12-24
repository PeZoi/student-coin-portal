"use client";

import { memo, useMemo, useCallback } from "react";
import Image from "next/image";
import {
  Award,
  TrendingUp,
  TrendingDown,
  History,
  Clock,
  RefreshCw,
  Loader2,
  CheckCircle2,
  Search,
  AlertCircle,
} from "lucide-react";
import {
  WHEEL_CONSTANTS,
  WHEEL_PRIZE_TYPES,
  WHEEL_ASSETS,
} from "@/constants/wheel";
import { WheelPrizeType, WheelSpinHistoryItem } from "../types";
import { WHEEL_PRIZE_TYPES_LIST } from "../constants/prizeConfig";
import { useWheelConfigContext } from "../contexts/WheelConfigContext";
import { useWheelSpinHistoryInfinite } from "../hooks/useWheelSpinHistoryInfinite";
import { WheelPrizeImage } from "./WheelPrizeImage";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";

/**
 * Badge hiển thị phần thưởng tại mỗi dòng lịch sử quay của học sinh
 */
function SpinHistoryPrizeBadge({ item }: { item: WheelSpinHistoryItem }) {
  if (item.reward_coins > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-black shrink-0">
        <WheelPrizeImage type={WHEEL_PRIZE_TYPES.COIN} size={16} />
        <span>+{item.reward_coins.toLocaleString("vi-VN")} xu</span>
      </span>
    );
  }

  if (
    item.reward_coins < 0 ||
    item.prize_type_snapshot === WHEEL_PRIZE_TYPES.DEDUCT_COIN
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-black shrink-0">
        <WheelPrizeImage type={WHEEL_PRIZE_TYPES.DEDUCT_COIN} size={16} />
        <span>
          {item.reward_coins < 0
            ? `${item.reward_coins.toLocaleString("vi-VN")} xu`
            : item.prize_label_snapshot}
        </span>
      </span>
    );
  }

  if (
    item.prize_type_snapshot === WHEEL_PRIZE_TYPES.FREE_SPIN ||
    item.reward_free_spins > 0
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black shrink-0">
        <WheelPrizeImage type={WHEEL_PRIZE_TYPES.FREE_SPIN} size={16} />
        <span>+{item.reward_free_spins || 1} lượt quay</span>
      </span>
    );
  }

  if (item.prize_type_snapshot === WHEEL_PRIZE_TYPES.LUCK) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold shrink-0">
        <WheelPrizeImage type={WHEEL_PRIZE_TYPES.LUCK} size={16} />
        <span className="truncate max-w-[130px]">
          {item.prize_label_snapshot}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 text-xs font-black shrink-0">
      <WheelPrizeImage type={WHEEL_PRIZE_TYPES.GIFT} size={16} />
      <span className="truncate max-w-[130px]">
        {item.prize_label_snapshot}
      </span>
    </span>
  );
}

const SpinHistoryRow = memo(function SpinHistoryRow({
  item,
  index,
}: {
  item: WheelSpinHistoryItem;
  index: number;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 p-2.5 rounded-xl border border-slate-200/70 hover:border-slate-300 bg-white hover:bg-slate-50/50 transition-all">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-6 text-center text-[11px] font-bold text-slate-400 shrink-0 tabular-nums">
          #{index + 1}
        </span>

        <div className="relative w-9 h-9 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
          <Image
            src={item.avatar_url || WHEEL_ASSETS.DEFAULT_AVATAR}
            alt={item.student_name}
            fill
            unoptimized
            sizes="36px"
            className="object-cover"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <StudentDisplayName
              name={item.student_name}
              className="text-xs font-bold text-slate-900 truncate"
            />
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-blue-50 text-[#0A62D6] border border-blue-100 shrink-0">
              {item.class_name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400 mt-0.5">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3 h-3 shrink-0" />
              <span>{item.created_at}</span>
            </span>
            <span className="hidden sm:inline">•</span>
            <span>
              {item.is_free_spin ? (
                <b className="text-emerald-600 font-semibold">Lượt miễn phí</b>
              ) : (
                <span>
                  Phí:{" "}
                  <b className="text-slate-600 tabular-nums">
                    -{item.spin_cost.toLocaleString("vi-VN")} xu
                  </b>
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="self-end sm:self-center shrink-0">
        <SpinHistoryPrizeBadge item={item} />
      </div>
    </div>
  );
});

/**
 * Tab 2 (Top Ô Trúng & Lịch Sử Quay Thưởng):
 * - Cột Trái (6 phần): Top Ô Hay Trúng Nhất (Thực Tế vs Lý Thuyết)
 * - Cột Phải (6 phần): Lịch Sử Quay Thưởng Thực Tế (Lazy-load + Keyset Infinite Scroll + Search/Filter)
 */
export function WheelSimulatorAndHistorySection() {
  const { dynamicStats: stats, mutateConfig } = useWheelConfigContext();

  const onRefreshStats = useCallback(() => {
    void mutateConfig();
  }, [mutateConfig]);

  const {
    spinHistoryItems,
    totalCount,
    isInitialLoading,
    isLoadingMore,
    isRefreshing,
    isReachingEnd,
    isEmpty,
    error,
    searchQuery,
    setSearchQuery,
    prizeTypeFilter,
    setPrizeTypeFilter,
    containerRef,
    sentinelRef,
    handleRefresh,
  } = useWheelSpinHistoryInfinite({
    enabled: true,
    onRefreshStats,
  });

  const hasRealSpins = (stats.total_historical_spins ?? 0) > 0;

  const hitItems = useMemo(
    () => stats.top_frequent_items.filter((item) => item.total_hits > 0),
    [stats.top_frequent_items]
  );

  const accuracyRate = useMemo(() => {
    if (!hasRealSpins || hitItems.length === 0) return null;
    const avgDeviation =
      hitItems.reduce((sum, item) => sum + Math.abs(item.diff_percent), 0) /
      hitItems.length;
    return Math.max(0, Number((100 - avgDeviation).toFixed(1)));
  }, [hasRealSpins, hitItems]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* CỘT TRÁI (6 phần): TOP Ô HAY TRÚNG NHẤT (THỰC TẾ VS LÝ THUYẾT) */}
      <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div className="flex flex-col flex-1">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                Top Ô Hay Trúng Nhất (Thực Tế vs Lý Thuyết)
              </h3>
            </div>
            {accuracyRate !== null ? (
              <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded-full">
                Độ khớp {accuracyRate}%
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 border border-slate-200/70 px-2.5 py-0.5 rounded-full">
                Chưa có lượt quay
              </span>
            )}
          </div>

          {!hasRealSpins || hitItems.length === 0 ? (
            <div className="flex-1 min-h-[380px] flex flex-col items-center justify-center text-center py-10">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-2.5">
                <Award className="w-6 h-6" />
              </div>
              <p className="text-xs sm:text-sm font-bold text-slate-700">
                Chưa có học sinh nào thực hiện lượt quay
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 max-w-xs">
                Khi có học sinh quay trúng thưởng, bảng xếp hạng các ô hay trúng nhất và độ lệch thực tế sẽ tự động tổng hợp tại đây.
              </p>
            </div>
          ) : (
            <div className="mt-3.5 space-y-2.5 flex-1">
              {hitItems.map((item, idx) => {
                const isPositive = item.diff_percent >= 0;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 p-2.5 rounded-xl border border-slate-200/70 hover:border-slate-300 bg-white transition-all hover:shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                          idx === 0
                            ? "bg-amber-100 text-amber-800"
                            : idx === 1
                            ? "bg-slate-200 text-slate-700"
                            : idx === 2
                            ? "bg-orange-100 text-orange-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        #{idx + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <WheelPrizeImage type={item.prize_type} size={18} />
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {item.label}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                            (Ô #{item.slot_order})
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          Đã trúng:{" "}
                          <b className="text-slate-700">
                            {item.total_hits.toLocaleString("vi-VN")} lần
                          </b>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0 text-right pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <div>
                        <div className="text-[10px] text-slate-400">
                          Lý thuyết
                        </div>
                        <div className="text-xs font-bold text-slate-700">
                          {item.expected_rate.toFixed(1)}%
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] text-slate-400">
                          Thực tế
                        </div>
                        <div className="text-xs font-black text-slate-900">
                          {item.actual_rate.toFixed(1)}%
                        </div>
                      </div>

                      <div className="w-16">
                        <span
                          className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                            isPositive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {isPositive ? (
                            <TrendingUp className="w-2.5 h-2.5" />
                          ) : (
                            <TrendingDown className="w-2.5 h-2.5" />
                          )}
                          <span>
                            {isPositive
                              ? `+${item.diff_percent}%`
                              : `${item.diff_percent}%`}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            {hasRealSpins
              ? `* Tổng hợp từ ${(stats.total_historical_spins ?? 0).toLocaleString("vi-VN")} lượt quay thực tế của học sinh.`
              : "* Dữ liệu sẽ tự động cập nhật ngay khi có lượt quay đầu tiên."}
          </span>
        </div>
      </div>

      {/* CỘT PHẢI (6 phần): LỊCH SỬ QUAY THƯỞNG THỰC TẾ */}
      <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div className="flex flex-col flex-1 min-h-0">
          {/* Header Lịch Sử Quay */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <History className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                Lịch Sử Quay Thưởng Thực Tế
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200/80 px-2.5 py-0.5 rounded-full">
                Tổng {totalCount.toLocaleString("vi-VN")} lượt quay
              </span>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isInitialLoading || isRefreshing}
                title="Làm mới lịch sử & thống kê vòng quay"
                className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200/80 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>

          {/* Thanh tìm kiếm & lọc loại phần thưởng */}
          <div className="mt-3 flex flex-col sm:flex-row gap-2 shrink-0">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên học sinh hoặc tên giải..."
                className="w-full h-8.5 pl-8 pr-3 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#0A62D6] text-xs outline-none transition-all"
              />
            </div>

            <select
              value={prizeTypeFilter}
              onChange={(e) =>
                setPrizeTypeFilter(e.target.value as WheelPrizeType | "all")
              }
              aria-label="Lọc theo loại phần thưởng"
              className="h-8.5 px-2.5 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#0A62D6] text-xs font-semibold text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">Tất cả loại giải</option>
              {WHEEL_PRIZE_TYPES_LIST.map((item) => (
                <option key={item.type} value={item.type}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {/* Danh sách cuộn vô tận */}
          <div
            ref={containerRef}
            className="mt-3 h-[345px] overflow-y-auto pr-1.5 space-y-2 [scrollbar-width:thin] [scrollbar-color:#CBD5E1_transparent]"
          >
            {error ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-10">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mb-2.5">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-800">
                  Không thể tải lịch sử lượt quay
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs">
                  Vui lòng kiểm tra kết nối mạng và thử lại.
                </p>
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="mt-3 px-3.5 py-1.5 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs font-bold cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            ) : isInitialLoading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-15 rounded-xl bg-slate-100/80 animate-pulse border border-slate-100"
                />
              ))
            ) : isEmpty ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-10">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-2.5">
                  <History className="w-6 h-6" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-700">
                  {searchQuery || prizeTypeFilter !== "all"
                    ? "Không tìm thấy lượt quay phù hợp"
                    : "Chưa có lịch sử lượt quay nào"}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 max-w-xs">
                  {searchQuery || prizeTypeFilter !== "all"
                    ? "Hãy thử thay đổi từ khóa tìm kiếm hoặc chọn loại giải khác."
                    : "Khi học sinh quay thưởng tại trang Vòng Quay May Mắn, lịch sử sẽ tự động hiển thị tại đây."}
                </p>
              </div>
            ) : (
              <>
                {spinHistoryItems.map((item, index) => (
                  <SpinHistoryRow key={item.id} item={item} index={index} />
                ))}

                {/* Sentinel Element kích hoạt tải thêm */}
                <div
                  ref={sentinelRef}
                  className="py-3 flex items-center justify-center text-xs"
                >
                  {isLoadingMore ? (
                    <div className="inline-flex items-center gap-2 text-slate-500 font-semibold">
                      <Loader2 className="w-4 h-4 animate-spin text-[#0A62D6]" />
                      <span>
                        Đang tải thêm {WHEEL_CONSTANTS.RECENT_WINNERS_LIMIT} lượt quay tiếp theo...
                      </span>
                    </div>
                  ) : isReachingEnd ? (
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>
                        Đã hiển thị toàn bộ {spinHistoryItems.length.toLocaleString("vi-VN")} lượt quay
                      </span>
                    </div>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 shrink-0">
          <span>
            * Tự động tải {WHEEL_CONSTANTS.RECENT_WINNERS_LIMIT} lượt quay mỗi lần cuộn xuống cuối danh sách.
          </span>
          <span>
            Đã tải:{" "}
            <b className="text-slate-600">
              {spinHistoryItems.length}/{totalCount}
            </b>
          </span>
        </div>
      </div>
    </div>
  );
}
