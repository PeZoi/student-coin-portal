"use client";

import { CalendarClock, Clock, Info, Sparkles } from "lucide-react";
import { TeacherSelect } from "@/components/ui/TeacherSelect";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { FIXED_CUTOFF_DAY_OPTIONS } from "../constants";
import { LeaderboardConfigFormState } from "../types";

interface CutoffScheduleCardProps {
  formState: LeaderboardConfigFormState;
  nextCutoffPreview: string;
  isCurrentMonthClosed?: boolean;
  currentMonthLabel?: string;
  nextEffectiveMonthLabel?: string;
  onUpdateField: <K extends keyof LeaderboardConfigFormState>(
    field: K,
    value: LeaderboardConfigFormState[K]
  ) => void;
}

export function CutoffScheduleCard({
  formState,
  nextCutoffPreview,
  isCurrentMonthClosed,
  currentMonthLabel,
  nextEffectiveMonthLabel,
  onUpdateField,
}: CutoffScheduleCardProps) {
  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
      {/* Header Card */}
      <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] border border-[#CFE1FB] flex items-center justify-center shrink-0">
          <CalendarClock className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Thời gian chốt sổ Bảng xếp hạng
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Thiết lập ngày và giờ đóng kỳ thi đua hàng tháng theo múi giờ Việt Nam (GMT+7).
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 space-y-6">
        {/* Banner thông báo nếu kỳ tháng hiện tại đã chốt sổ */}
        {isCurrentMonthClosed && (
          <div className="rounded-xl bg-blue-50/90 border border-blue-200 p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs text-blue-900 leading-relaxed">
              <p className="font-bold text-sm text-blue-950">
                Kỳ {currentMonthLabel} đã được chốt sổ và trao thưởng
              </p>
              <p className="mt-0.5 text-blue-800">
                Dữ liệu xếp hạng và giải thưởng của {currentMonthLabel} đã được đóng băng cố định để bảo toàn số dư xu của học sinh. Các thiết lập thời gian hoặc mức thưởng mới được lưu dưới đây sẽ tự động áp dụng bắt đầu từ kỳ <strong>{nextEffectiveMonthLabel}</strong>.
              </p>
            </div>
          </div>
        )}
        {/* 1. Chọn chế độ ngày chốt */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-4">
            <p className="text-sm font-bold text-[#0F172A]">
              Quy tắc ngày chốt hàng tháng
            </p>
            <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
              Chọn chốt tự động vào ngày cuối cùng của tháng (28/29/30/31) hoặc cố định một ngày cụ thể.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onUpdateField("cutoffDayMode", "last_day_of_month")}
              className={cn(
                "text-left p-4 rounded-xl border-2 transition-all cursor-pointer",
                formState.cutoffDayMode === "last_day_of_month"
                  ? "border-[#0A62D6] bg-[#F5F9FF] ring-2 ring-[#0A62D6]/10"
                  : "border-slate-200 bg-white hover:border-slate-300"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#0F172A]">
                  Ngày cuối tháng
                </span>
                <span
                  className={cn(
                    "w-4 h-4 rounded-full border-2 flex items-center justify-center",
                    formState.cutoffDayMode === "last_day_of_month"
                      ? "border-[#0A62D6]"
                      : "border-slate-300"
                  )}
                >
                  {formState.cutoffDayMode === "last_day_of_month" && (
                    <span className="w-2 h-2 rounded-full bg-[#0A62D6]" />
                  )}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                Tự nhận diện ngày 28, 29, 30 hoặc 31 tùy theo từng tháng.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onUpdateField("cutoffDayMode", "fixed_day")}
              className={cn(
                "text-left p-4 rounded-xl border-2 transition-all cursor-pointer",
                formState.cutoffDayMode === "fixed_day"
                  ? "border-[#0A62D6] bg-[#F5F9FF] ring-2 ring-[#0A62D6]/10"
                  : "border-slate-200 bg-white hover:border-slate-300"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#0F172A]">
                  Ngày cố định
                </span>
                <span
                  className={cn(
                    "w-4 h-4 rounded-full border-2 flex items-center justify-center",
                    formState.cutoffDayMode === "fixed_day"
                      ? "border-[#0A62D6]"
                      : "border-slate-300"
                  )}
                >
                  {formState.cutoffDayMode === "fixed_day" && (
                    <span className="w-2 h-2 rounded-full bg-[#0A62D6]" />
                  )}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                Chốt cố định vào một ngày chọn sẵn (từ ngày 01 đến ngày 28).
              </p>
            </button>
          </div>
        </div>

        {/* 2. Chi tiết ngày cố định (nếu chọn) & Giờ chốt */}
        <div className="pt-5 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-4">
            <p className="text-sm font-bold text-[#0F172A]">
              Khung giờ chốt chi tiết
            </p>
            <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
              Hiển thị công khai trên thanh chân trang Bảng xếp hạng học sinh để các em biết hạn chót tích xu.
            </p>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {formState.cutoffDayMode === "fixed_day" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Chọn ngày chốt trong tháng
                  </label>
                  <TeacherSelect
                    value={String(formState.cutoffDay)}
                    onChange={(val) =>
                      onUpdateField("cutoffDay", Number(val) || 28)
                    }
                    options={FIXED_CUTOFF_DAY_OPTIONS}
                    placeholder="Chọn ngày chốt"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="leaderboard-cutoff-time"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
                >
                  <span>Giờ chốt sổ (GMT+7)</span>
                  <Tooltip
                    content="Mốc giờ theo múi giờ Việt Nam (Asia/Ho_Chi_Minh). Khuyến nghị 23:59 để học sinh có trọn vẹn cả ngày."
                    side="top"
                  >
                    <Info className="w-3.5 h-3.5 text-slate-400 cursor-help" />
                  </Tooltip>
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="leaderboard-cutoff-time"
                    type="time"
                    value={formState.cutoffTime}
                    onChange={(e) =>
                      onUpdateField("cutoffTime", e.target.value || "23:59")
                    }
                    className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Banner xem trước thời gian chốt kỳ hiện tại */}
            <div className="rounded-xl bg-[#F5F9FF] border border-[#CFE1FB] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[#0A62D6] font-semibold">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Thời điểm chốt sổ kỳ tháng hiện tại:</span>
              </div>
              <span className="text-sm font-black text-[#0A62D6] tabular-nums">
                {nextCutoffPreview} (GMT+7)
              </span>
            </div>
          </div>
        </div>

        {/* 3. Bật/tắt tự động chốt sổ */}
        <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#0F172A]">
              Chế độ tự động chốt sổ cuối kỳ
            </p>
            <p className="text-xs text-[#64748B] mt-0.5">
              Khi bật, hệ thống sẽ đánh dấu sẵn sàng cho tiến trình tự động đóng băng thứ hạng vào đúng mốc giờ đã cài đặt.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={formState.autoCloseEnabled}
            onClick={() =>
              onUpdateField("autoCloseEnabled", !formState.autoCloseEnabled)
            }
            className={cn(
              "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#0A62D6]/30",
              formState.autoCloseEnabled ? "bg-[#0A62D6]" : "bg-slate-200"
            )}
          >
            <span
              className={cn(
                "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200",
                formState.autoCloseEnabled ? "translate-x-5" : "translate-x-0"
              )}
            />
          </button>
        </div>
      </div>
    </section>
  );
}
