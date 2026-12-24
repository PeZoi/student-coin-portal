"use client";

import {
  ArrowRight,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Clock,
  Filter,
  Loader2,
  Search,
  X,
} from "lucide-react";
import {
  TeacherSelect,
  TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import { cn } from "@/lib/utils";
import { TEACHER_NOTIFICATION_CATEGORY_META } from "../constants";
import {
  TeacherNotificationsProvider,
  useTeacherNotificationsContext,
} from "../contexts/TeacherNotificationsContext";
import {
  TeacherNotificationCategoryFilter,
  TeacherNotificationPagePayload,
} from "../types";
import { renderTeacherNotificationCategoryIcon } from "./TeacherNotificationCategoryIcon";

const CATEGORY_OPTIONS: TeacherSelectOption[] = [
  { value: "all", label: "Tất cả danh mục" },
  { value: "submission", label: "Bài nộp" },
  { value: "reward", label: "Đổi quà" },
  { value: "leaderboard", label: "Bảng xếp hạng" },
  { value: "system", label: "Hệ thống" },
];

interface TeacherNotificationsPageViewProps {
  initialPage: TeacherNotificationPagePayload;
}

export function TeacherNotificationsPageView({
  initialPage,
}: TeacherNotificationsPageViewProps) {
  return (
    <TeacherNotificationsProvider initialPage={initialPage}>
      <TeacherNotificationsContent />
    </TeacherNotificationsProvider>
  );
}

function TeacherNotificationsContent() {
  const {
    activeTab,
    setActiveTab,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    handleSearchChange,
    totalCount,
    unreadCount,
    items,
    hasMore,
    isInitialLoading,
    isLoadingMore,
    isError,
    sentinelRef,
    hasActiveFilter,
    handleResetFilters,
    handleMarkAsRead,
    handleMarkAllAsRead,
    handleOpenNotification,
    mutatePages,
  } = useTeacherNotificationsContext();

  return (
    <div className="space-y-6 pb-10">
      {/* 1. Header Trang */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-heading font-extrabold text-[#0F172A] tracking-tight">
            Thông báo của tôi
          </h1>
          <p className="hidden sm:block text-xs sm:text-sm text-[#475569] mt-0.5">
            Theo dõi cập nhật bài nộp mới, yêu cầu đổi quà, bảng xếp hạng và thông báo hệ thống.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllAsRead}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Đánh dấu tất cả đã đọc ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* 2. Khung Danh sách Thông báo */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
        {/* Thanh Tab & Bộ lọc */}
        <div className="border-b border-slate-200/80">
          <div className="px-4 pt-3 flex items-center gap-1 border-b border-slate-100 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={cn(
                "relative px-4 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer",
                activeTab === "all"
                  ? "text-[#0A62D6]"
                  : "text-[#475569] hover:text-[#0F172A]"
              )}
            >
              <Bell className="w-4 h-4 shrink-0" />
              <span>Tất cả</span>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-xs font-bold tabular-nums",
                  activeTab === "all"
                    ? "bg-[#EAF2FF] text-[#0A62D6]"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {totalCount}
              </span>
              {activeTab === "all" && (
                <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#0A62D6]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("unread")}
              className={cn(
                "relative px-4 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer",
                activeTab === "unread"
                  ? "text-[#0A62D6]"
                  : "text-[#475569] hover:text-[#0F172A]"
              )}
            >
              <span>Chưa đọc</span>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-xs font-bold tabular-nums",
                  activeTab === "unread"
                    ? "bg-rose-50 text-rose-600"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {unreadCount}
              </span>
              {activeTab === "unread" && (
                <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#0A62D6]" />
              )}
            </button>
          </div>

          <div className="p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="w-full sm:w-56 shrink-0">
              <TeacherSelect
                icon={<Filter className="w-3.5 h-3.5 text-slate-500" />}
                size="sm"
                options={CATEGORY_OPTIONS}
                value={categoryFilter}
                onChange={(val) =>
                  setCategoryFilter(val as TeacherNotificationCategoryFilter)
                }
              />
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Tìm tiêu đề, nội dung, tên lớp..."
                className="w-full h-10 pl-9 pr-8 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  aria-label="Xóa từ khóa"
                  className="w-5 h-5 absolute right-2 top-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Danh sách chi tiết (Infinite Scroll) */}
        {isInitialLoading ? (
          <div className="divide-y divide-slate-100 animate-pulse">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="px-6 py-4 flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-slate-100 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/3 rounded bg-slate-200" />
                  <div className="h-3.5 w-3/4 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="py-12 px-4 text-center space-y-2">
            <p className="text-sm font-bold text-rose-700">
              Không thể tải danh sách thông báo lúc này.
            </p>
            <button
              type="button"
              onClick={() => void mutatePages()}
              className="h-9 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-semibold transition-colors cursor-pointer"
            >
              Thử tải lại
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 px-4 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
              <BellOff className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-[#0F172A]">
              {activeTab === "unread" && !searchQuery && categoryFilter === "all"
                ? "Bạn đã đọc hết tất cả thông báo"
                : "Không tìm thấy thông báo phù hợp"}
            </p>
            <p className="text-xs text-[#64748B] mt-1 max-w-sm">
              {hasActiveFilter
                ? "Thử thay đổi bộ lọc hoặc xóa từ khóa tìm kiếm để xem toàn bộ thông báo."
                : "Các thông báo mới về bài nộp, đổi quà và bảng xếp hạng sẽ hiển thị tại đây."}
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 h-9 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-semibold transition-colors cursor-pointer"
              >
                Xóa bộ lọc hiện tại
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item) => {
              const meta = TEACHER_NOTIFICATION_CATEGORY_META[item.category];
              return (
                <div
                  key={item.id}
                  className={cn(
                    "px-4 sm:px-6 py-4 transition-colors",
                    item.isRead
                      ? "bg-white hover:bg-slate-50/70"
                      : "bg-blue-50/35 hover:bg-blue-50/65"
                  )}
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div
                      className={cn(
                        "w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5",
                        meta.iconBoxClass
                      )}
                    >
                      {renderTeacherNotificationCategoryIcon(
                        item.category,
                        "w-4 h-4 sm:w-5 sm:h-5"
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[11px] font-bold border",
                              meta.badgeClass
                            )}
                          >
                            {meta.label}
                          </span>
                          {item.className && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                              {item.className}
                            </span>
                          )}
                          {!item.isRead && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold uppercase tracking-wider">
                              Mới
                            </span>
                          )}
                        </div>

                        <span
                          title={item.createdAtLabel}
                          className="inline-flex items-center gap-1 text-[11px] sm:text-xs text-slate-400 font-medium"
                        >
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span className="sm:hidden">
                            {item.relativeTime || item.createdAtLabel}
                          </span>
                          <span className="hidden sm:inline">
                            {item.relativeTime
                              ? `${item.relativeTime} · ${item.createdAtLabel}`
                              : item.createdAtLabel}
                          </span>
                        </span>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => handleOpenNotification(item)}
                          className="text-left text-sm font-bold text-[#0F172A] hover:text-[#0A62D6] transition-colors cursor-pointer"
                        >
                          {item.title}
                        </button>
                        <p className="text-xs sm:text-sm text-[#475569] mt-0.5 leading-relaxed">
                          {item.message}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div>
                          {!item.isRead && (
                            <button
                              type="button"
                              onClick={() => handleMarkAsRead(item.id)}
                              className="inline-flex items-center gap-1 h-8 px-2.5 sm:px-3 rounded-lg bg-white hover:bg-blue-50 text-[#0A62D6] border border-blue-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span className="sm:hidden">Đã đọc</span>
                              <span className="hidden sm:inline">Đánh dấu đã đọc</span>
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenNotification(item)}
                          className="inline-flex items-center gap-1 h-8 px-3 sm:px-3.5 rounded-lg bg-[#0A62D6] hover:bg-[#084EB0] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span className="sm:hidden">Mở xem</span>
                          <span className="hidden sm:inline">Mở trang xử lý</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            <div ref={sentinelRef} className="h-1" />
            {isLoadingMore && (
              <div className="py-4 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#0A62D6]" />
                <span>Đang tải thêm thông báo...</span>
              </div>
            )}
            {!hasMore && items.length > 0 && (
              <div className="py-3 text-center text-[11px] font-medium text-slate-400">
                Đã hiển thị toàn bộ thông báo
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
