"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { CronJobOrgSchedule } from "@/lib/cron/cronJobOrgClient";
import { CronScheduleMode } from "../types";
import {
  buildIntervalSchedule,
  computeNextExecutions,
  expiresAtIntToInputValue,
  inputValueToExpiresAtInt,
  parseCrontabExpressionToSchedule,
  parseOrgScheduleToUi,
  scheduleToCrontabExpression,
} from "../utils/scheduleParser";

interface UseCronJobScheduleParams {
  schedule: CronJobOrgSchedule;
  onChange: (next: CronJobOrgSchedule) => void;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Micro-Hook quản lý toàn bộ state và chuyển đổi lịch chạy Cronjob (5 chế độ + Crontab + Dự kiến 5 lần chạy)
 */
export function useCronJobSchedule({
  schedule,
  onChange,
}: UseCronJobScheduleParams) {
  const uiState = useMemo(() => parseOrgScheduleToUi(schedule), [schedule]);
  const [selectedMode, setSelectedMode] = useState<CronScheduleMode>(
    uiState.mode
  );
  const [intervalValue, setIntervalValue] = useState(uiState.intervalValue);
  const [dailyHour, setDailyHour] = useState(uiState.dailyHour);
  const [dailyMinute, setDailyMinute] = useState(uiState.dailyMinute);
  const [monthlyDay, setMonthlyDay] = useState(uiState.monthlyDay);
  const [monthlyHour, setMonthlyHour] = useState(uiState.monthlyHour);
  const [monthlyMinute, setMonthlyMinute] = useState(uiState.monthlyMinute);
  const [yearlyDay, setYearlyDay] = useState(uiState.yearlyDay);
  const [yearlyMonth, setYearlyMonth] = useState(uiState.yearlyMonth);
  const [yearlyHour, setYearlyHour] = useState(uiState.yearlyHour);
  const [yearlyMinute, setYearlyMinute] = useState(uiState.yearlyMinute);

  const [crontabDraft, setCrontabDraft] = useState(() =>
    scheduleToCrontabExpression(schedule)
  );
  const [crontabFocused, setCrontabFocused] = useState(false);
  const [crontabError, setCrontabError] = useState<string | null>(null);
  const [copiedCron, setCopiedCron] = useState(false);

  const computedCrontab = useMemo(
    () => scheduleToCrontabExpression(schedule),
    [schedule]
  );

  const nextExecutions = useMemo(
    () => computeNextExecutions(schedule, 5),
    [schedule]
  );

  const expiresEnabled = schedule.expiresAt > 0;
  const expiresInputVal = expiresAtIntToInputValue(schedule.expiresAt);

  const applyMode = useCallback(
    (mode: CronScheduleMode) => {
      setSelectedMode(mode);
      setCrontabError(null);

      if (mode === "interval") {
        onChange(
          buildIntervalSchedule(
            intervalValue,
            schedule.timezone,
            schedule.expiresAt
          )
        );
      } else if (mode === "daily") {
        onChange({
          timezone: schedule.timezone,
          expiresAt: schedule.expiresAt,
          minutes: [dailyMinute],
          hours: [dailyHour],
          mdays: [-1],
          months: [-1],
          wdays: [-1],
        });
      } else if (mode === "monthly") {
        onChange({
          timezone: schedule.timezone,
          expiresAt: schedule.expiresAt,
          minutes: [monthlyMinute],
          hours: [monthlyHour],
          mdays: [monthlyDay],
          months: [-1],
          wdays: [-1],
        });
      } else if (mode === "yearly") {
        onChange({
          timezone: schedule.timezone,
          expiresAt: schedule.expiresAt,
          minutes: [yearlyMinute],
          hours: [yearlyHour],
          mdays: [yearlyDay],
          months: [yearlyMonth],
          wdays: [-1],
        });
      } else {
        setCrontabDraft(computedCrontab);
      }
    },
    [
      computedCrontab,
      dailyHour,
      dailyMinute,
      intervalValue,
      monthlyDay,
      monthlyHour,
      monthlyMinute,
      onChange,
      schedule.expiresAt,
      schedule.timezone,
      yearlyDay,
      yearlyHour,
      yearlyMinute,
      yearlyMonth,
    ]
  );

  const handleIntervalChange = useCallback(
    (nextVal: string) => {
      setIntervalValue(nextVal);
      setSelectedMode("interval");
      setCrontabError(null);
      onChange(
        buildIntervalSchedule(nextVal, schedule.timezone, schedule.expiresAt)
      );
    },
    [onChange, schedule.expiresAt, schedule.timezone]
  );

  const handleDailyChange = useCallback(
    (nextHour: number, nextMinute: number) => {
      setDailyHour(nextHour);
      setDailyMinute(nextMinute);
      setSelectedMode("daily");
      setCrontabError(null);
      onChange({
        ...schedule,
        hours: [nextHour],
        minutes: [nextMinute],
        mdays: [-1],
        months: [-1],
        wdays: [-1],
      });
    },
    [onChange, schedule]
  );

  const handleMonthlyChange = useCallback(
    (nextDay: number, nextHour: number, nextMinute: number) => {
      setMonthlyDay(nextDay);
      setMonthlyHour(nextHour);
      setMonthlyMinute(nextMinute);
      setSelectedMode("monthly");
      setCrontabError(null);
      onChange({
        ...schedule,
        mdays: [nextDay],
        hours: [nextHour],
        minutes: [nextMinute],
        months: [-1],
        wdays: [-1],
      });
    },
    [onChange, schedule]
  );

  const handleYearlyChange = useCallback(
    (
      nextDay: number,
      nextMonth: number,
      nextHour: number,
      nextMinute: number
    ) => {
      setYearlyDay(nextDay);
      setYearlyMonth(nextMonth);
      setYearlyHour(nextHour);
      setYearlyMinute(nextMinute);
      setSelectedMode("yearly");
      setCrontabError(null);
      onChange({
        ...schedule,
        mdays: [nextDay],
        months: [nextMonth],
        hours: [nextHour],
        minutes: [nextMinute],
        wdays: [-1],
      });
    },
    [onChange, schedule]
  );

  const handleCrontabFocus = useCallback(() => {
    setCrontabFocused(true);
    setCrontabDraft(computedCrontab);
  }, [computedCrontab]);

  const handleCrontabChange = useCallback(
    (raw: string) => {
      setCrontabDraft(raw);
      const parsed = parseCrontabExpressionToSchedule(raw, schedule);
      if (parsed) {
        setCrontabError(null);
        onChange(parsed);
      } else {
        setCrontabError(
          "Biểu thức phải gồm 5 phần hợp lệ (VD: */5 * * * * hoặc 0 3 * * *)."
        );
      }
    },
    [onChange, schedule]
  );

  const handleCrontabBlur = useCallback(() => {
    setCrontabFocused(false);
  }, []);

  const handleCopyCrontab = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(computedCrontab);
      setCopiedCron(true);
      toast.success("Đã sao chép biểu thức Crontab.");
      setTimeout(() => setCopiedCron(false), 1800);
    } catch {
      toast.error("Không thể sao chép vào khay nhớ tạm.");
    }
  }, [computedCrontab]);

  const handleToggleExpires = useCallback(
    (checked: boolean) => {
      if (!checked) {
        onChange({ ...schedule, expiresAt: 0 });
        return;
      }
      const nextWeek = new Date(Date.now() + 7 * 24 * 3600 * 1000);
      const defaultStr = `${nextWeek.getFullYear()}-${pad2(nextWeek.getMonth() + 1)}-${pad2(nextWeek.getDate())}T${pad2(nextWeek.getHours())}:${pad2(nextWeek.getMinutes())}`;
      onChange({
        ...schedule,
        expiresAt: inputValueToExpiresAtInt(defaultStr),
      });
    },
    [onChange, schedule]
  );

  const handleExpiresDateChange = useCallback(
    (raw: string) => {
      onChange({
        ...schedule,
        expiresAt: inputValueToExpiresAtInt(raw),
      });
    },
    [onChange, schedule]
  );

  return {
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
    crontabValue: crontabFocused ? crontabDraft : computedCrontab,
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
  };
}
