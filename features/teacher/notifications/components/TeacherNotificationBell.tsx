"use client";

import {
  ArrowRight,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Clock,
  Loader2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TEACHER_NOTIFICATION_CATEGORY_META } from "../constants";
import { useTeacherNotificationsPopover } from "../hooks/useTeacherNotificationsPopover";
import { renderTeacherNotificationCategoryIcon } from "./TeacherNotificationCategoryIcon";

export function TeacherNotificationBell() {
  const {
    popoverRef,
    isOpen,
    toggleOpen,
    closePopover,
    activeTab,
    setActiveTab,
    totalCount,
    unreadCount,
    unreadItemsCount,
    items,
    isInitialLoading,
    isLoadingMore,
    isError,
    containerRef,
    sentinelRef,
    handleMarkAsRead,
    handleMarkAllAsRead,
    handleOpenNotification,
    handleViewAll,
    handleRetry,
  } = useTeacherNotificationsPopover();

  return (
    <div className="relative" ref={popoverRef}>
      {/* Nút Chuông thông báo trên Header */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={isOpen}
        aria-label="Mở thông báo"
        title={
          unreadCount > 0
            ? `Bạn có ${unreadCount} thông báo chưa đọc`
            : "Thông báo"
        }
        className={cn(
          "relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer",
          isOpen
            ? "bg-blue-50 text-[#0A62D6] border-blue-200 shadow-2xs"
            : "text-slate-500 hover:text-slate-900 hover:bg-slate-100 border-transparent hover:border-slate-200"
        )}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none flex items-center justify-center shadow-xs ring-2 ring-white tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Danh sách thông báo */}
      {isOpen && (
        <div className="fixed sm:absolute top-[calc(4rem+env(safe-area-inset-top,0px)+0.25rem)] sm:top-full right-3 sm:right-0 left-3 sm:left-auto sm:mt-2 sm:w-[410px] bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* 1. Header Popover */}
          <div className="px-3 sm:px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-white">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#0A62D6] border border-blue-100 flex items-center justify-center shrink-0">
                <Bell className="w-3.5 h-3.5" />
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm font-bold text-[#0F172A] whitespace-nowrap">
                  Thông báo
                </span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200/80 text-[10px] font-extrabold tabular-nums whitespace-nowrap shrink-0">
                    {unreadCount} mới
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#0A62D6] hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <CheckCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Đọc tất cả</span>
                </button>
              )}
              <button
                type="button"
                onClick={closePopover}
                aria-label="Đóng thông báo"
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 2. Tabs Tất cả / Chưa đọc */}
          <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/50">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/60">
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={cn(
                  "py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer tabular-nums",
                  activeTab === "all"
                    ? "bg-white text-[#0F172A] shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                Tất cả{totalCount > 0 ? ` (${totalCount})` : ""}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("unread")}
                className={cn(
                  "py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer tabular-nums",
                  activeTab === "unread"
                    ? "bg-white text-[#0A62D6] shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                Chưa đọc ({unreadItemsCount})
              </button>
            </div>
          </div>

          {/* 3. Danh sách Thông báo (Infinite Scroll) */}
          <div
            ref={containerRef}
            className="max-h-[min(60dvh,380px)] sm:max-h-[380px] overflow-y-auto overscroll-contain divide-y divide-slate-100"
          >
            {isInitialLoading ? (
              <div className="p-4 space-y-3 animate-pulse">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-3/4 rounded bg-slate-200" />
                      <div className="h-3 w-full rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="py-10 px-4 text-center space-y-2">
                <p className="text-xs font-bold text-rose-600">
                  Không thể tải danh sách thông báo.
                </p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="h-8 px-3 rounded-lg bg-blue-50 text-[#0A62D6] text-xs font-semibold cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
                <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-2.5">
                  <BellOff className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-[#0F172A]">
                  {activeTab === "unread"
                    ? "Bạn đã đọc hết thông báo mới"
                    : "Chưa có thông báo nào"}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-[260px]">
                  {activeTab === "unread"
                    ? "Chuyển sang tab Tất cả hoặc bấm Xem tất cả để xem lại lịch sử thông báo."
                    : "Các thông báo về bài nộp, đổi quà và bảng xếp hạng sẽ xuất hiện tại đây."}
                </p>
              </div>
            ) : (
              <>
                {items.map((item) => {
                  const meta =
                    TEACHER_NOTIFICATION_CATEGORY_META[item.category];
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "group relative px-4 py-3 transition-colors",
                        item.isRead
                          ? "bg-white hover:bg-slate-50/80"
                          : "bg-blue-50/45 hover:bg-blue-50/75"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={cn(
                            "w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5",
                            meta.iconBoxClass
                          )}
                        >
                          {renderTeacherNotificationCategoryIcon(item.category)}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenNotification(item)}
                              className="text-left text-xs font-bold text-[#0F172A] hover:text-[#0A62D6] transition-colors leading-snug cursor-pointer"
                            >
                              {item.title}
                            </button>

                            {!item.isRead && (
                              <button
                                type="button"
                                title="Đánh dấu đã đọc"
                                onClick={() => handleMarkAsRead(item.id)}
                                className="w-5 h-5 rounded-md text-[#0A62D6] hover:bg-blue-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                              >
                                <Check className="w-3 h-3 stroke-[2.5]" />
                              </button>
                            )}
                          </div>

                          <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                            {item.message}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={cn(
                                  "px-1.5 py-0.5 rounded-md text-[10px] font-bold border",
                                  meta.badgeClass
                                )}
                              >
                                {meta.label}
                              </span>
                              {item.className && (
                                <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                                  {item.className}
                                </span>
                              )}
                              <span
                                title={item.createdAtLabel}
                                className="inline-flex items-center gap-1 text-[10px] text-slate-400 font-medium"
                              >
                                <Clock className="w-3 h-3" />
                                <span>
                                  {item.relativeTime || item.createdAtLabel}
                                </span>
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleOpenNotification(item)}
                              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#0A62D6] hover:underline cursor-pointer"
                            >
                              <span>Mở xem</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div ref={sentinelRef} className="h-1" />
                {isLoadingMore && (
                  <div className="py-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0A62D6]" />
                    <span>Đang tải thêm thông báo...</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* 4. Footer: Xem tất cả */}
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-center">
            <button
              type="button"
              onClick={handleViewAll}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A62D6] hover:text-[#084EB0] transition-colors cursor-pointer"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
