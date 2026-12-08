"use client";

import { CalendarClock, Check, Copy } from "lucide-react";
import { TeacherSelect, TeacherSelectOption } from "@/components/ui/TeacherSelect";
import { CronJobOrgSchedule } from "@/lib/cron/cronJobOrgClient";
import {
  CRON_INTERVAL_OPTIONS,
  VIETNAM_MONTH_LABELS,
} from "../constants";
import { useCronJobSchedule } from "../hooks/useCronJobSchedule";

interface CronJobScheduleSectionProps {
  schedule: CronJobOrgSchedule;
  onChange: (next: CronJobOrgSchedule) => void;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

const INTERVAL_OPTIONS: TeacherSelectOption[] = CRON_INTERVAL_OPTIONS.map(
  (o) => ({ value: o.value, label: o.label })
);

const HOUR_OPTIONS: TeacherSelectOption[] = Array.from(
  { length: 24 },
  (_, i) => ({ value: String(i), label: pad2(i) })
);

const MINUTE_OPTIONS: TeacherSelectOption[] = Array.from(
  { length: 60 },
  (_, i) => ({ value: String(i), label: pad2(i) })
);

const MDAY_OPTIONS: TeacherSelectOption[] = Array.from(
  { length: 31 },
  (_, i) => ({ value: String(i + 1), label: String(i + 1) })
);

const MONTH_OPTIONS: TeacherSelectOption[] = VIETNAM_MONTH_LABELS.map((mo) => ({
  value: String(mo.value),
  label: mo.label,
}));

export function CronJobScheduleSection({
  schedule,
  onChange,
}: CronJobScheduleSectionProps) {
  const {
    selectedMode,
    intervalValue,
    dailyHour,
    dailyMinute,
    monthlyDay,
    monthlyHour,
    monthlyMinute,
    yearlyDay,
    yearlyMonth,
    yearlyHour,
    yearlyMinute,
    crontabValue,
    crontabError,
    copiedCron,
    nextExecutions,
    expiresEnabled,
    expiresInputVal,
    applyMode,
    handleIntervalChange,
    handleDailyChange,
    handleMonthlyChange,
    handleYearlyChange,
    handleCrontabFocus,
    handleCrontabChange,
    handleCrontabBlur,
    handleCopyCrontab,
    handleToggleExpires,
    handleExpiresDateChange,
  } = useCronJobSchedule({ schedule, onChange });

  return (
    <div className="rounded-2xl border border-slate-200 p-4 space-y-4 bg-slate-50/40">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
          <CalendarClock className="w-4 h-4 text-[#0A62D6]" />
          <span>Lịch thực thi</span>
        </h3>
        <span className="text-[11px] font-medium text-slate-500">
          Múi giờ: <strong className="text-slate-700">{schedule.timezone}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Cột trái: 5 lựa chọn lịch chạy */}
        <div className="lg:col-span-7 space-y-3 text-xs">
          {/* 1. Mỗi X phút / giờ */}
          <div className="flex items-center gap-2.5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="cron-schedule-mode"
                checked={selectedMode === "interval"}
                onChange={() => applyMode("interval")}
                className="accent-[#0A62D6] w-4 h-4 cursor-pointer"
              />
              <span className="font-semibold text-slate-700">Mỗi</span>
            </label>
            <TeacherSelect
              size="xs"
              value={intervalValue}
              onChange={handleIntervalChange}
              options={INTERVAL_OPTIONS}
              containerClassName="w-28"
            />
          </div>

          {/* 2. Mỗi ngày lúc HH:mm */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="cron-schedule-mode"
                checked={selectedMode === "daily"}
                onChange={() => applyMode("daily")}
                className="accent-[#0A62D6] w-4 h-4 cursor-pointer"
              />
              <span className="font-semibold text-slate-700">Mỗi ngày lúc</span>
            </label>
            <TeacherSelect
              size="xs"
              value={String(dailyHour)}
              onChange={(val) => handleDailyChange(Number(val), dailyMinute)}
              options={HOUR_OPTIONS}
              containerClassName="w-18"
            />
            <span className="font-bold text-slate-400">:</span>
            <TeacherSelect
              size="xs"
              value={String(dailyMinute)}
              onChange={(val) => handleDailyChange(dailyHour, Number(val))}
              options={MINUTE_OPTIONS}
              containerClassName="w-18"
            />
          </div>

          {/* 3. Hàng tháng */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="cron-schedule-mode"
                checked={selectedMode === "monthly"}
                onChange={() => applyMode("monthly")}
                className="accent-[#0A62D6] w-4 h-4 cursor-pointer"
              />
              <span className="font-semibold text-slate-700">Ngày</span>
            </label>
            <TeacherSelect
              size="xs"
              value={String(monthlyDay)}
              onChange={(val) =>
                handleMonthlyChange(Number(val), monthlyHour, monthlyMinute)
              }
              options={MDAY_OPTIONS}
              containerClassName="w-18"
            />
            <span className="font-semibold text-slate-700">hàng tháng lúc</span>
            <TeacherSelect
              size="xs"
              value={String(monthlyHour)}
              onChange={(val) =>
                handleMonthlyChange(monthlyDay, Number(val), monthlyMinute)
              }
              options={HOUR_OPTIONS}
              containerClassName="w-18"
            />
            <span className="font-bold text-slate-400">:</span>
            <TeacherSelect
              size="xs"
              value={String(monthlyMinute)}
              onChange={(val) =>
                handleMonthlyChange(monthlyDay, monthlyHour, Number(val))
              }
              options={MINUTE_OPTIONS}
              containerClassName="w-18"
            />
          </div>

          {/* 4. Hàng năm */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="cron-schedule-mode"
                checked={selectedMode === "yearly"}
                onChange={() => applyMode("yearly")}
                className="accent-[#0A62D6] w-4 h-4 cursor-pointer"
              />
              <span className="font-semibold text-slate-700">Hàng năm ngày</span>
            </label>
            <TeacherSelect
              size="xs"
              value={String(yearlyDay)}
              onChange={(val) =>
                handleYearlyChange(
                  Number(val),
                  yearlyMonth,
                  yearlyHour,
                  yearlyMinute
                )
              }
              options={MDAY_OPTIONS}
              containerClassName="w-18"
            />
            <TeacherSelect
              size="xs"
              value={String(yearlyMonth)}
              onChange={(val) =>
                handleYearlyChange(
                  yearlyDay,
                  Number(val),
                  yearlyHour,
                  yearlyMinute
                )
              }
              options={MONTH_OPTIONS}
              containerClassName="w-28"
            />
            <span className="font-semibold text-slate-700">lúc</span>
            <TeacherSelect
              size="xs"
              value={String(yearlyHour)}
              onChange={(val) =>
                handleYearlyChange(
                  yearlyDay,
                  yearlyMonth,
                  Number(val),
                  yearlyMinute
                )
              }
              options={HOUR_OPTIONS}
              containerClassName="w-18"
            />
            <span className="font-bold text-slate-400">:</span>
            <TeacherSelect
              size="xs"
              value={String(yearlyMinute)}
              onChange={(val) =>
                handleYearlyChange(
                  yearlyDay,
                  yearlyMonth,
                  yearlyHour,
                  Number(val)
                )
              }
              options={MINUTE_OPTIONS}
              containerClassName="w-18"
            />
          </div>

          {/* 5. Tùy chỉnh Crontab */}
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="radio"
              name="cron-schedule-mode"
              checked={selectedMode === "custom"}
              onChange={() => applyMode("custom")}
              className="accent-[#0A62D6] w-4 h-4 cursor-pointer"
            />
            <span className="font-semibold text-slate-700">
              Tùy chỉnh biểu thức Crontab (5 trường: phút giờ ngày tháng thứ)
            </span>
          </label>

          {/* Ô nhập / hiển thị Crontab Expression */}
          <div className="pt-1">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Biểu thức Crontab
            </label>
            <div className="relative">
              <input
                type="text"
                readOnly={selectedMode !== "custom"}
                value={crontabValue}
                onFocus={handleCrontabFocus}
                onChange={(e) => handleCrontabChange(e.target.value)}
                onBlur={handleCrontabBlur}
                className="w-full h-9.5 pl-3.5 pr-10 rounded-xl bg-white border border-slate-200 font-mono text-xs font-bold text-[#0F172A] read-only:bg-slate-100/70 focus:outline-none focus:border-[#0A62D6]"
              />
              <button
                type="button"
                onClick={handleCopyCrontab}
                title="Sao chép biểu thức Crontab"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                {copiedCron ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            {crontabError && (
              <p className="mt-1 text-[11px] text-rose-600 font-medium">
                {crontabError}
              </p>
            )}
          </div>
        </div>

        {/* Cột phải: Xem trước 5 lần chạy kế tiếp */}
        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200/80 p-3.5 space-y-2">
          <div className="text-xs font-bold text-[#0F172A]">
            5 lần chạy kế tiếp dự kiến
          </div>
          {nextExecutions.length > 0 ? (
            <ul className="space-y-1.5 text-xs text-slate-600 tabular-nums">
              {nextExecutions.map((label, idx) => (
                <li
                  key={`${label}-${idx}`}
                  className="flex items-center gap-2 py-1 border-b border-slate-100 last:border-b-0"
                >
                  <span className="w-5 h-5 rounded-full bg-blue-50 text-[#0A62D6] text-[10px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="truncate">{label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">
              Không có lịch chạy tiếp theo trong 35 ngày tới hoặc đã hết hạn.
            </p>
          )}
        </div>
      </div>

      {/* Hết hạn lịch (Schedule expires) */}
      <div className="pt-3 border-t border-slate-200/70 flex flex-wrap items-center gap-4">
        <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={expiresEnabled}
            onChange={(e) => handleToggleExpires(e.target.checked)}
            className="w-4 h-4 rounded accent-[#0A62D6] cursor-pointer"
          />
          <span>Lịch tự động hết hạn vào thời điểm</span>
        </label>

        {expiresEnabled && (
          <input
            type="datetime-local"
            value={expiresInputVal}
            onChange={(e) => handleExpiresDateChange(e.target.value)}
            className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0A62D6]"
          />
        )}
      </div>
    </div>
  );
}
