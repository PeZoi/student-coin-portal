"use client";

import { memo, useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRightLeft,
  MoreHorizontal,
  Pencil,
  KeyRound,
  Coins,
  Lock,
  Unlock,
  Trash2,
  RotateCcw,
  Loader2,
} from "lucide-react";
import { StudentItem } from "@/features/teacher/student-management/types";
import { Tooltip } from "@/components/ui/tooltip";
import { useManageStudentsContext } from "@/features/teacher/student-management/contexts/ManageStudentsContext";
import { isStudentPinLocked } from "../hooks/useStudentFilters";

interface StudentRowActionsProps {
  item: StudentItem;
  fullWidth?: boolean;
}

interface MenuPosition {
  top?: number;
  bottom?: number;
  right: number;
  openUpward: boolean;
}

const ESTIMATED_MENU_HEIGHT = 240;
const VIEWPORT_PADDING = 12;

export const StudentRowActions = memo(function StudentRowActions({
  item,
  fullWidth = false,
}: StudentRowActionsProps) {
  const {
    isAdmin,
    canSoftDelete,
    maxFailedAttempts,
    restoringId,
    unlockingId,
    handleOpenChangeClass: onChangeClass,
    handleOpenEditStudent: onEdit,
    handleOpenAdjustCoins: onAdjustCoins,
    handleOpenResetPin: onResetPin,
    handleToggleStudentStatus: onToggleStatus,
    handleUnlockStudent: handleUnlockAction,
    handleOpenDeleteModal: onDelete,
    handleRestoreStudent: onRestore,
    handleOpenPermanentModal: onPermanentDelete,
  } = useManageStudentsContext();

  const isRestoring = restoringId === item.id;
  const isUnlocking = unlockingId === item.id;
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<MenuPosition>({
    top: 0,
    right: 0,
    openUpward: false,
  });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleToggleMenu = () => {
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const openUpward =
        spaceBelow < ESTIMATED_MENU_HEIGHT + VIEWPORT_PADDING &&
        spaceAbove > spaceBelow;

      const rightOffset = Math.max(
        VIEWPORT_PADDING,
        window.innerWidth - rect.right
      );

      if (openUpward) {
        setMenuPos({
          bottom: window.innerHeight - rect.top + 6,
          right: rightOffset,
          openUpward: true,
        });
      } else {
        setMenuPos({
          top: rect.bottom + 6,
          right: rightOffset,
          openUpward: false,
        });
      }
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handleScrollOrResize = () => {
      setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen]);

  const isLockedOrFailed =
    !item.is_deleted &&
    (isStudentPinLocked(item, maxFailedAttempts) ||
      (item.failed_login_attempts ?? 0) > 0);

  return (
    <div
      className={`inline-flex items-center gap-1.5 ${
        fullWidth ? "w-full" : "justify-end"
      }`}
    >
      {/* Nút 1 chạm Mở khóa PIN trực tiếp trên dòng khi bé bị khóa/sai PIN */}
      {isLockedOrFailed && (
        <Tooltip content="Mở khóa PIN tức thì (giữ nguyên PIN cũ)" side="top">
          <button
            type="button"
            disabled={isUnlocking}
            onClick={() => handleUnlockAction(item)}
            aria-label={`Mở khóa PIN cho ${item.full_name}`}
            className={`rounded-xl flex items-center justify-center border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors cursor-pointer shrink-0 shadow-2xs disabled:opacity-60 ${
              fullWidth ? "h-9 px-3 gap-1.5 text-xs font-bold" : "w-9 h-9"
            }`}
          >
            {isUnlocking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Unlock className="w-4 h-4" />
            )}
            {fullWidth && <span>Mở khóa PIN</span>}
          </button>
        </Tooltip>
      )}

      {/* Nút mở menu 3 chấm */}
      <Tooltip
        content={
          item.is_deleted ? "Thao tác khôi phục hoặc xóa" : "Thao tác khác"
        }
        side="top"
      >
        <button
          ref={buttonRef}
          type="button"
          onClick={handleToggleMenu}
          disabled={isRestoring}
          className={`rounded-xl flex items-center justify-center border bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer shrink-0 shadow-2xs ${
            fullWidth
              ? "flex-1 h-9 gap-2 px-3 text-xs font-semibold text-slate-700"
              : "w-9 h-9"
          } ${
            item.is_deleted
              ? "border-rose-200/90 text-rose-600 hover:bg-rose-50/50"
              : "border-slate-200"
          }`}
        >
          {isRestoring ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          ) : (
            <MoreHorizontal className="w-4 h-4" />
          )}
          {fullWidth && (
            <span>
              {item.is_deleted ? "Thao tác xóa/khôi phục" : "Thao tác"}
            </span>
          )}
        </button>
      </Tooltip>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              top: menuPos.top !== undefined ? `${menuPos.top}px` : undefined,
              bottom:
                menuPos.bottom !== undefined
                  ? `${menuPos.bottom}px`
                  : undefined,
              right: `${menuPos.right}px`,
            }}
            className={`fixed z-50 w-52 rounded-xl bg-white border border-slate-200 shadow-xl p-1 text-[13px] animate-in fade-in zoom-in-95 duration-150 ${
              menuPos.openUpward ? "origin-bottom-right" : "origin-top-right"
            }`}
          >
            {item.is_deleted ? (
              <>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onRestore(item);
                    }}
                    disabled={isRestoring}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors text-left font-medium cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4 text-emerald-600" />
                    <span>Khôi phục hồ sơ</span>
                  </button>
                )}

                {isAdmin && (
                  <>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        onPermanentDelete(item);
                      }}
                      disabled={isRestoring}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors text-left font-medium cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500" />
                      <span>Xóa vĩnh viễn</span>
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                {isLockedOrFailed && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      handleUnlockAction(item);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-emerald-700 bg-emerald-50/70 hover:bg-emerald-100/70 transition-colors text-left font-bold cursor-pointer"
                  >
                    <Unlock className="w-4 h-4 text-emerald-600" />
                    <span>Mở khóa PIN tức thì</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onEdit(item);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors text-left font-medium cursor-pointer"
                >
                  <Pencil className="w-4 h-4 text-slate-500" />
                  <span>Chỉnh sửa thông tin</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onChangeClass(item);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors text-left font-medium cursor-pointer"
                >
                  <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
                  <span>Chuyển sang lớp khác</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onAdjustCoins(item);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors text-left font-medium cursor-pointer"
                >
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span>Thưởng xu / Lượt quay</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onResetPin(item);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors text-left font-medium cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-[#0A62D6]" />
                  <span>Đặt lại mã PIN</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onToggleStatus(item);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors text-left font-medium cursor-pointer"
                >
                  {item.is_active ? (
                    <>
                      <Lock className="w-4 h-4 text-amber-500" />
                      <span>Tạm dừng học</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-4 h-4 text-[#15803D]" />
                      <span>Kích hoạt học lại</span>
                    </>
                  )}
                </button>

                {canSoftDelete && (
                  <>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        onDelete(item);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors text-left font-medium cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500" />
                      <span>Xóa hồ sơ học sinh</span>
                    </button>
                  </>
                )}
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  );
});
