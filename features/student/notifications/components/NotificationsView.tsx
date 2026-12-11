"use client";

import { ArrowLeft, Bell, BellOff, CheckCheck, Loader2 } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { AppRoutes } from "@/constants";
import { DashboardBackgroundDecor } from "@/features/student/dashboard/components/DashboardBackgroundDecor";
import { cn } from "@/lib/utils";
import { NOTIFICATION_CATEGORY_TABS } from "../constants";
import {
  StudentNotificationsProvider,
  useStudentNotificationsContext,
} from "../contexts/StudentNotificationsContext";
import { StudentNotificationsInitialData } from "../types";
import { NotificationCard } from "./NotificationCard";

interface NotificationsViewProps {
  initialData: StudentNotificationsInitialData;
}

export function NotificationsView({ initialData }: NotificationsViewProps) {
  return (
    <StudentNotificationsProvider initialData={initialData}>
      <NotificationsContent />
    </StudentNotificationsProvider>
  );
}

function NotificationsContent() {
  const {
    activeTab,
    setActiveTab,
    filteredItems,
    counts,
    unreadCount,
    hasMore,
    isInitialLoading,
    isLoadingMore,
    sentinelRef,
    handleMarkAsRead,
    handleMarkAllAsRead,
  } = useStudentNotificationsContext();

  return (
    <div className="relative w-full flex-1 flex flex-col items-center justify-start px-3 sm:px-6 lg:px-8 pt-2 pb-14 sm:pt-3 sm:pb-20 min-h-full select-none">
      <DashboardBackgroundDecor />

      {/* Thanh đỉnh: Nút Quay lại (Trái) & Trạng thái chưa đọc + Đọc tất cả (Phải) */}
      <div className="relative z-30 w-full max-w-5xl flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4 flex-shrink-0 pt-0.5 px-0.5 sm:px-1">
        <Button3D
          href={AppRoutes.STUDENT.DASHBOARD}
          variant="yellow"
          size="sm"
          className="h-8 sm:h-9 gap-1 sm:gap-1.5 px-3 sm:px-3.5 text-xs sm:text-sm tracking-wide flex-shrink-0 inline-flex items-center justify-center"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
          <span>Quay lại</span>
        </Button3D>

        <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
          <div className="h-8 sm:h-9 px-3 sm:px-3.5 rounded-full bg-[#003E8A]/90 border border-sky-300/35 shadow-sm flex items-center gap-1.5 text-white font-heading text-xs sm:text-sm font-bold">
            <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
            <span>
              Chưa đọc:{" "}
              <strong className="text-amber-300 tabular-nums">
                {unreadCount}
              </strong>
            </span>
          </div>

          {unreadCount > 0 && (
            <Button3D
              type="button"
              variant="green"
              size="sm"
              onClick={handleMarkAllAsRead}
              className="h-8 sm:h-9 px-3 sm:px-3.5 text-xs sm:text-sm gap-1.5"
            >
              <CheckCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Đọc tất cả</span>
            </Button3D>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="relative z-20 w-full max-w-5xl flex flex-col gap-4 sm:gap-5">
        {/* Header Card + Tabs lọc thông báo */}
        <header className="w-full rounded-[24px] sm:rounded-[28px] bg-[#1868CE]/85 backdrop-blur-md border-2 border-sky-200/50 shadow-[0_14px_34px_rgba(0,25,80,0.22)] p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-400 border-2 border-amber-200 text-[#451A03] flex items-center justify-center shrink-0 shadow-sm">
              <Bell className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h1 className="font-heading font-black text-xl sm:text-2xl text-white tracking-wide">
                Hộp Thư Thông Báo
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-sky-100/90">
                Cập nhật kết quả bài tập, đổi quà và hành trình thú cưng của bạn
              </p>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {NOTIFICATION_CATEGORY_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const count = counts[tab.id];
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-heading text-xs sm:text-sm transition-all cursor-pointer",
                    isActive
                      ? "bg-amber-400 text-[#451A03] font-black border border-amber-200 shadow-sm"
                      : "bg-white/15 hover:bg-white/25 text-sky-50 font-bold border border-white/15"
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-black flex items-center justify-center tabular-nums",
                      isActive
                        ? "bg-[#451A03]/15 text-[#451A03]"
                        : "bg-white/20 text-white"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Khung Kính Mờ chứa danh sách thông báo */}
        <section className="w-full rounded-[24px] sm:rounded-[30px] p-3.5 sm:p-5 bg-[#1868CE]/80 backdrop-blur-md border-2 sm:border-4 border-sky-200/55 shadow-[0_16px_40px_rgba(0,25,80,0.28)]">
          {isInitialLoading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-2xl bg-white/80 border border-slate-200"
                />
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-2xl bg-white/95 border border-slate-200 py-12 px-6 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-50 border border-sky-200 text-sky-500 flex items-center justify-center">
                <BellOff className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h2 className="font-heading font-black text-lg text-slate-800">
                  {activeTab === "unread"
                    ? "Bạn đã đọc hết mọi thông báo rồi!"
                    : "Chưa có thông báo nào ở mục này"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  {activeTab === "unread"
                    ? "Tuyệt vời! Tất cả tin nhắn từ cô giáo và thú cưng đều đã được cập nhật."
                    : "Khi có bài tập mới được chấm hoặc quà tặng sẵn sàng, thông báo sẽ hiện ở đây nhé!"}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => (
                <NotificationCard
                  key={item.id}
                  item={item}
                  onMarkAsRead={handleMarkAsRead}
                />
              ))}

              <div ref={sentinelRef} className="h-1" />
              {isLoadingMore && (
                <div className="py-3 flex items-center justify-center gap-2 text-xs font-bold text-white/90">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                  <span>Đang tải thêm thông báo...</span>
                </div>
              )}
              {!hasMore && filteredItems.length > 0 && (
                <div className="pt-2 text-center text-xs font-semibold text-sky-100/80">
                  Đã hiển thị toàn bộ thông báo
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
