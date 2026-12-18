"use client";

import { memo, useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, Sparkles, UserCheck, School, Lock } from "lucide-react";
import { StaffRole } from "@/features/teacher/teacher-management/types";
import {
  MAX_VISIBLE_TEACHER_CLASSES,
  STAFF_ROLE_CONFIG,
} from "@/features/teacher/teacher-management/constants";
import { UserRole } from "@/constants/auth";
import { DEFAULT_AUTH_SECURITY_CONFIG } from "@/constants/system";
import { useMinuteTicker } from "@/hooks/useMinuteTicker";
import { calculateLockRemainingText } from "@/lib/auth/lockout";
import { cn } from "@/lib/utils";

interface RoleBadgeProps {
  role: StaffRole;
}

export const RoleBadge = memo(function RoleBadge({ role }: RoleBadgeProps) {
  const config = STAFF_ROLE_CONFIG[role] ?? STAFF_ROLE_CONFIG.teacher;

  const Icon =
    role === UserRole.ADMIN
      ? ShieldCheck
      : role === UserRole.SUPER_TEACHER
      ? Sparkles
      : UserCheck;

  return (
    <span
      style={{
        backgroundColor: config.badgeBg,
        color: config.badgeText,
        borderColor: config.badgeBorder,
      }}
      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap"
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{config.shortLabel}</span>
    </span>
  );
});

interface LoginLockCountdownBadgeProps {
  lockedUntil: string | null;
  fallbackText?: string | null;
  failedAttempts: number;
  maxFailedAttempts: number;
}

/**
 * Component lá cô lập đăng ký `useMinuteTicker` chỉ cho các dòng đang bị khóa đăng nhập
 */
const LoginLockCountdownBadge = memo(function LoginLockCountdownBadge({
  lockedUntil,
  fallbackText,
  failedAttempts,
  maxFailedAttempts,
}: LoginLockCountdownBadgeProps) {
  const currentMinute = useMinuteTicker();
  const remainingText = calculateLockRemainingText(
    lockedUntil,
    currentMinute,
    fallbackText
  );

  if (remainingText) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 whitespace-nowrap">
        <Lock className="w-3 h-3 text-amber-600 shrink-0" />
        <span>Khóa ĐN ({remainingText})</span>
      </span>
    );
  }

  if (failedAttempts >= maxFailedAttempts) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 whitespace-nowrap">
        <Lock className="w-3 h-3 text-amber-600 shrink-0" />
        <span>Khóa đăng nhập</span>
      </span>
    );
  }

  return null;
});

interface TeacherStatusBadgeProps {
  isActive: boolean;
  isDeleted?: boolean;
  lockedUntil?: string | null;
  lockRemainingText?: string | null;
  failedAttempts?: number;
  maxFailedAttempts?: number;
}

export const TeacherStatusBadge = memo(function TeacherStatusBadge({
  isActive,
  isDeleted,
  lockedUntil,
  lockRemainingText,
  failedAttempts = 0,
  maxFailedAttempts = DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts,
}: TeacherStatusBadgeProps) {
  if (isDeleted) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
        <span>Đã xóa</span>
      </span>
    );
  }

  const hasPotentialLock =
    Boolean(lockedUntil) || failedAttempts >= maxFailedAttempts;

  return (
    <div className="flex flex-col items-start gap-1">
      {isActive ? (
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#15803D] bg-[#ECFDF3] px-2.5 py-1 rounded-full border border-[#22C55E]/30 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] shrink-0" />
          <span>Hoạt động</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#475569] bg-[#F1F5F9] px-2.5 py-1 rounded-full border border-slate-200 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#94A3B8] shrink-0" />
          <span>Tạm khóa</span>
        </span>
      )}

      {hasPotentialLock ? (
        <LoginLockCountdownBadge
          lockedUntil={lockedUntil ?? null}
          fallbackText={lockRemainingText}
          failedAttempts={failedAttempts}
          maxFailedAttempts={maxFailedAttempts}
        />
      ) : failedAttempts > 0 ? (
        <span className="text-[11px] font-medium text-amber-700 bg-amber-50/70 px-2 py-0.5 rounded-full border border-amber-200/70 whitespace-nowrap tabular-nums">
          Sai MK: {failedAttempts}/{maxFailedAttempts}
        </span>
      ) : null}
    </div>
  );
});

interface RemainingClassesBadgeProps {
  remainingClasses: string[];
}

function RemainingClassesBadge({
  remainingClasses,
}: RemainingClassesBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;

    const popupWidth = 190;
    let left = rect.left + rect.width / 2 - popupWidth / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - popupWidth - 12));

    setCoords({
      top: openUpward ? rect.top - 8 : rect.bottom + 8,
      left,
      openUpward,
    });
  }, []);

  const handleOpen = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    updatePosition();
    setIsOpen(true);
  }, [updatePosition]);

  const handleCloseDelayed = useCallback(() => {
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 150);
  }, []);

  const handleToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isOpen) {
        setIsOpen(false);
      } else {
        handleOpen();
      }
    },
    [isOpen, handleOpen]
  );

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node) &&
        popupRef.current &&
        !popupRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleScrollOrResize = () => setIsOpen(false);

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onMouseEnter={handleOpen}
        onMouseLeave={handleCloseDelayed}
        onClick={handleToggle}
        className={cn(
          "px-2 py-0.5 rounded-full text-xs font-semibold border transition-all cursor-pointer select-none",
          isOpen
            ? "bg-[#0A62D6] text-white border-[#0A62D6] shadow-2xs"
            : "bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200"
        )}
      >
        +{remainingClasses.length}
      </button>

      {isOpen &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popupRef}
            onMouseEnter={() => {
              if (closeTimerRef.current) {
                clearTimeout(closeTimerRef.current);
                closeTimerRef.current = null;
              }
            }}
            onMouseLeave={handleCloseDelayed}
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              transform: coords.openUpward ? "translateY(-100%)" : "none",
            }}
            className="fixed z-50 w-[190px] rounded-xl bg-slate-900/95 backdrop-blur-md text-white shadow-xl border border-slate-700/80 p-2.5 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pb-1.5 mb-1.5 border-b border-slate-700/80 flex items-center justify-between">
              <span>Lớp phụ trách khác</span>
              <span className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded text-[10px]">
                {remainingClasses.length}
              </span>
            </div>
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
              {remainingClasses.map((clsName) => (
                <div
                  key={clsName}
                  className="flex items-center gap-2 text-xs font-medium text-slate-200 py-0.5"
                >
                  <span className="w-5 h-5 rounded-md bg-[#0A62D6]/20 text-[#38BDF8] flex items-center justify-center shrink-0">
                    <School className="w-3 h-3" />
                  </span>
                  <span className="truncate">{clsName}</span>
                </div>
              ))}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

interface AssignedClassesListProps {
  classes: string[];
}

export const AssignedClassesList = memo(function AssignedClassesList({
  classes,
}: AssignedClassesListProps) {
  if (!classes || classes.length === 0) {
    return (
      <span className="text-slate-400 text-[13px] italic">Chưa phân công</span>
    );
  }

  const visible = classes.slice(0, MAX_VISIBLE_TEACHER_CLASSES);
  const remainingClasses = classes.slice(MAX_VISIBLE_TEACHER_CLASSES);

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {visible.map((cls) => (
        <span
          key={cls}
          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F0F6FE] text-[#0A62D6] border border-[#CFE1FB] whitespace-nowrap"
        >
          {cls}
        </span>
      ))}
      {remainingClasses.length > 0 && (
        <RemainingClassesBadge remainingClasses={remainingClasses} />
      )}
    </div>
  );
});
