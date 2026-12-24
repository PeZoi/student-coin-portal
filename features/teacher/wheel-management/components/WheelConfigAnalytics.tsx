"use client";

import { WHEEL_CONSTANTS, WHEEL_PRIZE_TYPES } from "@/constants/wheel";
import { WheelSpinner } from "@/features/student/lucky-wheel/components/WheelSpinner";
import {
  BarChart3,
  Coins,
  Dices,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Undo2,
  Wrench,
  X,
} from "lucide-react";
import { useMemo } from "react";
import { useWheelConfigContext } from "../contexts/WheelConfigContext";
import { WheelPrizeImage } from "./WheelPrizeImage";

/**
 * Hàng 1 của Tab 1 (Thiết Lập & Mô Phỏng Vòng Quay):
 * - Cột Trái (6 phần): Thiết Lập Chi Phí & Trạng Thái + Cơ Cấu Tỷ Lệ Theo Loại Giải
 * - Cột Phải (6 phần): Vòng Quay Thử Nghiệm Trực Tiếp + Mô Phỏng 100 Lượt
 */
export function WheelConfigAnalytics() {
  const {
    dynamicStats: stats,
    settings,
    setSettings: onUpdateSettings,
    isEconomyDirty,
    isSavingEconomy,
    handleSaveEconomy: onSaveEconomy,
    handleResetEconomy: onResetEconomy,
    simulator,
  } = useWheelConfigContext();

  const {
    activeSlots,
    isSpinning,
    lastWonSlot,
    batchResult,
    handleResetSimulator,
    handleBatchSimulate,
    clearBatchResult,
  } = simulator;

  // Tính toán các chỉ số kỳ vọng toán học trên mỗi lượt quay (Expected Value)
  const economyMetrics = useMemo(() => {
    const totalWeight = activeSlots.reduce(
      (sum, s) => sum + s.probability_weight,
      0
    );
    if (totalWeight <= 0) {
      return {
        expectedCoinPerSpin: 0,
        netSchoolPerSpin: settings.spin_cost,
        positiveWinRate: 0,
      };
    }

    const expectedCoinPerSpin = Math.round(
      activeSlots.reduce((sum, s) => {
        const prob = s.probability_weight / totalWeight;
        if (s.prize_type === WHEEL_PRIZE_TYPES.COIN) {
          return sum + prob * Math.abs(s.reward_coins);
        }
        if (s.prize_type === WHEEL_PRIZE_TYPES.DEDUCT_COIN) {
          return sum - prob * Math.abs(s.reward_coins);
        }
        return sum;
      }, 0)
    );

    const netSchoolPerSpin = settings.spin_cost - expectedCoinPerSpin;

    const positiveWeight = activeSlots
      .filter(
        (s) =>
          s.prize_type === WHEEL_PRIZE_TYPES.COIN ||
          s.prize_type === WHEEL_PRIZE_TYPES.FREE_SPIN ||
          s.prize_type === WHEEL_PRIZE_TYPES.GIFT
      )
      .reduce((sum, s) => sum + s.probability_weight, 0);

    const positiveWinRate = Number(
      ((positiveWeight / totalWeight) * 100).toFixed(1)
    );

    return {
      expectedCoinPerSpin,
      netSchoolPerSpin,
      positiveWinRate,
    };
  }, [activeSlots, settings.spin_cost]);

  const handleSpinCostChange = (raw: string) => {
    const parsed = Math.floor(Number(raw));
    const clamped = Number.isFinite(parsed)
      ? Math.max(0, Math.min(WHEEL_CONSTANTS.MAX_SPIN_COST, parsed))
      : 0;
    onUpdateSettings({
      ...settings,
      spin_cost: clamped,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* CỘT TRÁI (6 phần): THẺ PHÍ LƯỢT QUAY Ở TRÊN + THẺ CƠ CẤU TỶ LỆ Ở DƯỚI */}
      <div className="lg:col-span-6 flex flex-col gap-5 justify-between">
        {/* THẺ TRÁI - TRÊN: Thiết Lập Chi Phí & Kỳ Vọng Lượt Quay */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Settings className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                  Thiết Lập Chi Phí & Vận Hành Vòng Quay
                </h3>
              </div>

              {isEconomyDirty ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-300 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                  <span>Chưa lưu</span>
                </span>
              ) : settings.is_maintenance ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
                  <Wrench className="w-3 h-3" />
                  <span>Đang bảo trì</span>
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded-full">
                  Đang áp dụng
                </span>
              )}
            </div>

            {/* Dòng điều chỉnh Phí mỗi lượt quay + Nút Lưu */}
            <div className="mt-3.5 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="text-slate-600 font-bold">
                  Phí mỗi lượt quay:
                </span>
                <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl border border-slate-200 shadow-2xs">
                  <input
                    type="number"
                    min={0}
                    max={WHEEL_CONSTANTS.MAX_SPIN_COST}
                    step={1}
                    value={settings.spin_cost}
                    onChange={(e) => handleSpinCostChange(e.target.value)}
                    aria-label="Phí mỗi lượt quay (xu)"
                    className="w-20 h-7 text-xs font-black text-[#0F172A] bg-transparent outline-none text-center"
                  />
                  <span className="font-bold text-amber-600">xu / lượt</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onResetEconomy}
                  disabled={!isEconomyDirty || isSavingEconomy}
                  title={
                    isEconomyDirty
                      ? "Hủy bỏ thay đổi và khôi phục về thiết lập ban đầu"
                      : "Hiện chưa có thay đổi nào để đặt lại"
                  }
                  className={`inline-flex items-center justify-center gap-1.5 h-8.5 px-3 rounded-xl text-xs font-bold transition-all shrink-0 ${
                    isEconomyDirty
                      ? "bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs cursor-pointer active:scale-98"
                      : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60"
                  }`}
                >
                  <Undo2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Đặt lại</span>
                </button>

                <button
                  type="button"
                  onClick={onSaveEconomy}
                  disabled={!isEconomyDirty || isSavingEconomy}
                  className={`inline-flex items-center justify-center gap-1.5 h-8.5 px-3.5 rounded-xl text-white text-xs font-bold transition-all shadow-xs shrink-0 ${
                    isEconomyDirty && !isSavingEconomy
                      ? "bg-emerald-600 hover:bg-emerald-700 ring-2 ring-emerald-500/40 ring-offset-1 cursor-pointer active:scale-98"
                      : "bg-slate-300 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingEconomy ? "Đang lưu..." : "Lưu thiết lập"}</span>
                </button>
              </div>
            </div>

            {/* Hai công tắc vận hành: Lượt miễn phí & Bảo trì */}
            <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-200/70 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-800">
                    Cho phép dùng lượt miễn phí
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Ưu tiên trừ lượt tặng trước khi trừ xu
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-label="Cho phép dùng lượt quay miễn phí"
                  aria-checked={settings.allow_free_spin}
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      allow_free_spin: !settings.allow_free_spin,
                    })
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    settings.allow_free_spin ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition ${
                      settings.allow_free_spin ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-200/70 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-800">
                    Tạm bảo trì vòng quay
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Khóa tạm nút quay phía học sinh
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-label="Tạm bảo trì vòng quay"
                  aria-checked={settings.is_maintenance}
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      is_maintenance: !settings.is_maintenance,
                    })
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    settings.is_maintenance ? "bg-rose-500" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition ${
                      settings.is_maintenance ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* 3 Chỉ số Kỳ Vọng Toán Học (Expected Value) */}
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
              <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-100">
                <div className="flex items-center gap-1 text-[10px] font-semibold text-amber-700">
                  <Coins className="w-3 h-3" />
                  <span>Trả thưởng TB/lượt</span>
                </div>
                <div className="mt-1 text-xs sm:text-sm font-black text-amber-900">
                  {economyMetrics.expectedCoinPerSpin >= 0
                    ? `+${economyMetrics.expectedCoinPerSpin.toLocaleString("vi-VN")} xu`
                    : `${economyMetrics.expectedCoinPerSpin.toLocaleString("vi-VN")} xu`}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-100">
                <div className="flex items-center gap-1 text-[10px] font-semibold text-[#0A62D6]">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Thu hồi ròng/lượt</span>
                </div>
                <div className="mt-1 text-xs sm:text-sm font-black text-slate-900">
                  {economyMetrics.netSchoolPerSpin >= 0
                    ? `+${economyMetrics.netSchoolPerSpin.toLocaleString("vi-VN")} xu`
                    : `${economyMetrics.netSchoolPerSpin.toLocaleString("vi-VN")} xu`}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                  <TrendingUp className="w-3 h-3" />
                  <span>Tỷ lệ ô có quà</span>
                </div>
                <div className="mt-1 text-xs sm:text-sm font-black text-emerald-800">
                  {economyMetrics.positiveWinRate}%
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* THẺ TRÁI - DƯỚI: Cơ Cấu Tỷ Lệ Theo Loại Giải */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#0A62D6] flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                  Cơ Cấu Tỷ Lệ Theo Loại Giải
                </h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                {stats.categories.length} nhóm thưởng
              </span>
            </div>

            {/* Thanh phân bổ đa sắc Stacked Progress Bar */}
            <div className="mt-3.5">
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex shadow-inner">
                {stats.categories.map((cat) => (
                  <div
                    key={cat.type}
                    title={`${cat.label}: ${cat.percentage}%`}
                    style={{
                      width: `${cat.percentage}%`,
                      backgroundColor: cat.color,
                    }}
                    className="h-full transition-all hover:opacity-85"
                  />
                ))}
              </div>

              {/* Chi tiết từng nhóm */}
              <div className="mt-3.5 space-y-2">
                {stats.categories.map((cat) => (
                  <div
                    key={cat.type}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/70 hover:bg-slate-50 border border-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <WheelPrizeImage type={cat.type} size={20} />
                      <span className="text-xs font-semibold text-slate-800 truncate">
                        {cat.label}
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        ({cat.slot_count} ô)
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-black text-slate-900">
                        {cat.percentage}%
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${cat.badgeBg}`}
                      >
                        {cat.badgeText}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              * Tỷ lệ tính toán tự động dựa trên tổng trọng số các ô đang bật.
            </span>
          </div>
        </div>
      </div>

      {/* CỘT PHẢI (6 phần): Vòng Quay Thử Nghiệm Trực Tiếp */}
      <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between overflow-hidden">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                Vòng Quay Thử Nghiệm Trực Tiếp
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleBatchSimulate(100)}
                disabled={isSpinning || activeSlots.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0A62D6] border border-blue-200/70 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Thử 100 lượt</span>
              </button>
              <button
                type="button"
                onClick={handleResetSimulator}
                disabled={isSpinning}
                title="Đặt lại vị trí vòng quay"
                className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-500 border border-slate-200/80 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Đĩa Vòng Quay Thử Nghiệm */}
          <div className="py-2 flex flex-col items-center justify-center">
            <WheelSpinner />

            {lastWonSlot && (
              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                <WheelPrizeImage type={lastWonSlot.prize_type} size={18} />
                <span>
                  Vừa trúng: <b>{lastWonSlot.label}</b> (Ô #{lastWonSlot.slot_order})
                </span>
              </div>
            )}

            {batchResult && (
              <div className="mt-3 w-full rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                  <span className="font-bold text-slate-800">
                    Kết quả mô phỏng {batchResult.totalRuns} lượt • TB:{" "}
                    <b className="text-amber-700">
                      {batchResult.netCoinsPerSpin >= 0
                        ? `+${batchResult.netCoinsPerSpin}`
                        : batchResult.netCoinsPerSpin}{" "}
                      xu/lượt
                    </b>
                  </span>
                  <button
                    type="button"
                    onClick={clearBatchResult}
                    className="p-0.5 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Đóng kết quả mô phỏng"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto pr-1">
                  {batchResult.entries.map((entry) => (
                    <div
                      key={entry.slotId}
                      className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200/60 text-[11px]"
                    >
                      <span className="truncate font-semibold text-slate-700">
                        #{entry.slotOrder} {entry.shortLabel}
                      </span>
                      <span className="shrink-0 font-bold text-slate-900">
                        {entry.hits}x{" "}
                        <span className="text-[10px] font-normal text-slate-400">
                          ({entry.expectedPercent}%)
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-2 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            * Mô phỏng trực tiếp theo trọng số {activeSlots.length} ô đang bật (không trừ xu học sinh).
          </span>
        </div>
      </div>
    </div>
  );
}
