"use client";

import { memo, useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  School,
  MoreHorizontal,
  Pencil,
  KeyRound,
  Lock,
  Unlock,
  Trash2,
  RotateCcw,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { TeacherStaffItem } from "@/features/teacher/teacher-management/types";
import { Tooltip } from "@/components/ui/tooltip";
import { useManageTeachersContext } from "@/features/teacher/teacher-management/contexts/ManageTeachersContext";

interface TeacherRowActionsProps {
  item: TeacherStaffItem;
  fullWidth?: boolean;
}

interface MenuPosition {
  top?: number;
  bottom?: number;
  right: number;
  openUpward: boolean;
}

const ESTIMATED_MENU_HEIGHT = 200;
const VIEWPORT_PADDING = 12;

export const TeacherRowActions = memo(function TeacherRowActions({
  item,
  fullWidth = false,
}: TeacherRowActionsProps) {
  const {
    isAdmin,
    canSoftDelete,
    currentUserId,
    maxFailedAttempts,
    restoringId,
    unlockingId,
    handleOpenAssignClasses,
    handleOpenEditTeacher,
    handleOpenResetPassword,
    handleUnlockTeacher,
    handleToggleTeacherStatus,
    handleOpenDeleteModal,
    handleRestoreTeacher,
    handleOpenPermanentModal,
  } = useManageTeachersContext();

  const isSelf = item.id === currentUserId;
  const isRestoring = restoringId === item.id;
  const isUnlocking = unlockingId === item.id;
  const hasLoginLock =
    Boolean(item.locked_until) ||
    (item.failed_login_attempts ?? 0) >= maxFailedAttempts;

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

    const handleScrollOrResize = () => setIsOpen(false);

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

  return (
    <div
      className={`inline-flex items-center gap-1.5 ${
        fullWidth ? "w-full" : "justify-end"
      }`}
    >
      {!item.is_deleted && hasLoginLock && (
        <Tooltip content="Mở khóa đăng nhập tức thì" side="top">
          <button
            type="button"
            disabled={isUnlocking}
            onClick={() => handleUnlockTeacher(item)}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            {isUnlocking ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            )}
            <span>Mở ĐN</span>
          </button>
        </Tooltip>
      )}

      {!item.is_deleted && (
        <Tooltip content="Phân công lớp phụ trách" side="top">
          <button
            type="button"
            onClick={() => handleOpenAssignClasses(item)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#EAF2FF] hover:bg-[#D8E7FD] text-[#0A62D6] text-[13px] font-semibold transition-colors cursor-pointer ${
              fullWidth ? "flex-1 h-10 px-4" : "h-9 px-3"
            }`}
          >
            <School className="w-4 h-4" />
            <span>Gán lớp</span>
          </button>
        </Tooltip>
      )}

      <Tooltip
        content={
          item.is_deleted ? "Thao tác khôi phục hoặc xóa" : "Thao tác khác"
        }
        side="top"
        disabled={isOpen}
      >
        <button
          ref={buttonRef}
          type="button"
          onClick={handleToggleMenu}
          disabled={isRestoring}
          className={`rounded-xl flex items-center justify-center border bg-white hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer shrink-0 ${
            fullWidth
              ? "w-full h-10 gap-2 px-3 text-xs font-semibold"
              : "w-9 h-9"
          } ${
            item.is_deleted
              ? "border-rose-200 text-rose-600 hover:bg-rose-50/50"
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
              isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      handleRestoreTeacher(item);
                    }}
                    disabled={isRestoring}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors text-left font-medium cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4 text-emerald-600" />
                    <span>Khôi phục tài khoản</span>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      handleOpenPermanentModal(item);
                    }}
                    disabled={isRestoring}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors text-left font-medium cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4 text-rose-500" />
                    <span>Xóa vĩnh viễn</span>
                  </button>
                </>
              )
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    handleOpenEditTeacher(item);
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
                    handleOpenResetPassword(item);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors text-left font-medium cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-[#0A62D6]" />
                  <span>Đặt lại mật khẩu</span>
                </button>

                {!isSelf && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      handleToggleTeacherStatus(item);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#0F172A] hover:bg-slate-100 transition-colors text-left font-medium cursor-pointer"
                  >
                    {item.is_active ? (
                      <>
                        <Lock className="w-4 h-4 text-amber-500" />
                        <span>Tạm khóa tài khoản</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-4 h-4 text-[#15803D]" />
                        <span>Mở khóa tài khoản</span>
                      </>
                    )}
                  </button>
                )}

                {canSoftDelete && !isSelf && (
                  <>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        handleOpenDeleteModal(item);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors text-left font-medium cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500" />
                      <span>Xóa tài khoản</span>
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
