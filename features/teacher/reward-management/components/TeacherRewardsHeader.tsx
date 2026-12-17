"use client";

import { memo, useMemo } from "react";
import { Calendar } from "lucide-react";
import {
  TeacherSelect,
  TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import { useTeacherRewardsContext } from "../contexts/TeacherRewardsContext";

const MIN_REWARD_YEAR = 2024;

/**
 * Header của trang Đổi quà Heo Đất (Góc giáo viên)
 * - Hỗ trợ chọn cả Tháng và Năm chốt sổ (cho phép tra cứu dữ liệu các năm trước)
 * - Tự động đọc dữ liệu từ TeacherRewardsContext (Quy tắc 10 AGENTS.md)
 */
export const TeacherRewardsHeader = memo(function TeacherRewardsHeader() {
  const {
    defaultMonth,
    defaultYear,
    selectedMonth,
    selectedYear,
    setSelectedMonth,
    setSelectedYear,
  } = useTeacherRewardsContext();

  const yearOptions: TeacherSelectOption[] = useMemo(() => {
    const years: TeacherSelectOption[] = [];
    for (let y = defaultYear; y >= MIN_REWARD_YEAR; y--) {
      years.push({
        label: `Năm ${y}`,
        triggerLabel: `${y}`,
        value: String(y),
      });
    }
    return [
      ...years,
      {
        label: "Tất cả các năm",
        triggerLabel: "Mọi năm",
        value: "all",
      },
    ];
  }, [defaultYear]);

  const monthOptions: TeacherSelectOption[] = useMemo(() => {
    const targetYear = selectedYear === "all" ? null : selectedYear;
    const maxMonth = targetYear === defaultYear ? defaultMonth : 12;

    const monthItems: TeacherSelectOption[] = Array.from(
      { length: maxMonth },
      (_, i) => {
        const monthNum = maxMonth - i;
        const isCurrent =
          monthNum === defaultMonth && targetYear === defaultYear;
        const label = targetYear
          ? `Tháng ${monthNum}/${targetYear}`
          : `Tháng ${monthNum}`;

        return {
          label,
          triggerLabel: `Kỳ: ${label}`,
          value: String(monthNum),
          badge: isCurrent ? (
            <span
              className="inline-flex items-center gap-1.5 text-xs text-emerald-600 font-medium px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 shrink-0"
              title="Kỳ đổi hiện tại"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Hiện tại
              </span>
            </span>
          ) : undefined,
        };
      }
    );

    return [
      {
        label: targetYear ? `Tất cả tháng (${targetYear})` : "Tất cả các kỳ",
        triggerLabel: targetYear ? `Cả năm ${targetYear}` : "Tất cả các kỳ",
        value: "all",
      },
      ...monthItems,
    ];
  }, [selectedYear, defaultMonth, defaultYear]);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading tracking-tight">
          Đổi quà
        </h1>
        <p className="text-sm sm:text-[15px] text-[#475569] mt-1">
          Xét duyệt và theo dõi các yêu cầu quy đổi xu Heo Đất thành Tiền mặt hoặc Quà tự chọn của học sinh.
        </p>
      </div>

      {/* Cụm chọn Kỳ (Tháng & Năm) */}
      <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
        <div className="flex-1 sm:w-52">
          <TeacherSelect
            icon={<Calendar className="w-4 h-4 text-[#0A62D6]" />}
            size="sm"
            options={monthOptions}
            value={String(selectedMonth)}
            showBadgeInTrigger={false}
            onChange={(val) =>
              setSelectedMonth(val === "all" ? "all" : Number(val))
            }
          />
        </div>
        <div className="w-32 shrink-0">
          <TeacherSelect
            size="sm"
            options={yearOptions}
            value={String(selectedYear)}
            showBadgeInTrigger={false}
            onChange={(val) =>
              setSelectedYear(val === "all" ? "all" : Number(val))
            }
          />
        </div>
      </div>
    </div>
  );
});
