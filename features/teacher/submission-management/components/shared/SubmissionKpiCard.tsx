import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SubmissionKpiCardProps {
  label: string;
  mobileLabel?: string;
  value: string | number;
  unit?: string;
  mobileUnit?: string;
  hideUnitOnMobile?: boolean;
  icon: ReactNode;
  iconWrapperClassName: string;
  valueClassName?: string;
  badge?: ReactNode;
  className?: string;
}

/**
 * Thẻ KPI chuẩn hóa dùng chung cho cả MissionsOverviewView (4 thẻ) và MissionDetailHeader (5 thẻ)
 */
export function SubmissionKpiCard({
  label,
  mobileLabel,
  value,
  unit,
  mobileUnit,
  hideUnitOnMobile = true,
  icon,
  iconWrapperClassName,
  valueClassName = "text-[#0F172A]",
  badge,
  className,
}: SubmissionKpiCardProps) {
  return (
    <div
      className={cn(
        "bg-white p-3 sm:p-4 xl:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0",
        className
      )}
    >
      <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
        <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
          {mobileLabel ? (
            <>
              <span className="sm:hidden">{mobileLabel}</span>
              <span className="hidden sm:inline">{label}</span>
            </>
          ) : (
            label
          )}
        </span>
        <div
          className={cn(
            "w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5 sm:[&>svg]:w-5 sm:[&>svg]:h-5",
            iconWrapperClassName
          )}
        >
          {icon}
        </div>
      </div>

      <div className="mt-2 sm:mt-3 flex items-baseline gap-1 sm:gap-1.5 flex-wrap min-w-0">
        <span
          className={cn(
            "text-2xl sm:text-3xl font-heading font-extrabold tracking-tight tabular-nums",
            valueClassName
          )}
        >
          {value}
        </span>
        {mobileUnit && (
          <span className="sm:hidden text-[11px] font-semibold text-slate-500 tabular-nums whitespace-nowrap">
            {mobileUnit}
          </span>
        )}
        {unit && (
          <span
            className={cn(
              "text-xs sm:text-sm font-semibold text-slate-500 tabular-nums",
              (hideUnitOnMobile || mobileUnit) && "hidden sm:inline"
            )}
          >
            {unit}
          </span>
        )}
        {badge}
      </div>
    </div>
  );
}
