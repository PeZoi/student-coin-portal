"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Backpack,
  Bell,
  BookOpen,
  ChevronDown,
  Compass,
  Disc3,
  Gift,
  Home,
  KeyRound,
  LogOut,
  Menu,
  PawPrint,
  ScrollText,
  Trophy,
  X,
} from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { AppRoutes } from "@/constants";
import { useStudentOnboardingStore } from "@/features/student/onboarding/stores/useStudentOnboardingStore";
import { cn } from "@/lib/utils";
import { useStudentNavbar } from "../hooks/useStudentNavbar";
import { useStudentProfileMenu } from "../hooks/useStudentProfileMenu";
import { ChangePinModal } from "./ChangePinModal";
import { StudentCoinHistoryModal } from "./StudentCoinHistoryModal";

const DESKTOP_NAV_ITEMS = [
  { href: AppRoutes.STUDENT.DASHBOARD, label: "Trang chủ", exact: true },
  { href: AppRoutes.STUDENT.PET_SHOP, label: "Cửa hàng thú cưng", exact: false },
  { href: AppRoutes.STUDENT.PETS, label: "Túi đồ", exact: false },
] as const;

const MOBILE_NAV_ITEMS = [
  { href: AppRoutes.STUDENT.DASHBOARD, label: "Trang chủ", icon: Home, exact: true },
  { href: AppRoutes.STUDENT.PET_SHOP, label: "Cửa hàng thú cưng", icon: PawPrint, exact: false },
  { href: AppRoutes.STUDENT.PETS, label: "Túi đồ", icon: Backpack, exact: false },
  { href: AppRoutes.STUDENT.MISSIONS, label: "Bài tập", icon: BookOpen, exact: false },
  { href: AppRoutes.STUDENT.WHEEL, label: "Vòng quay may mắn", icon: Disc3, exact: false },
  { href: AppRoutes.STUDENT.REWARDS, label: "Đổi quà", icon: Gift, exact: false },
  { href: AppRoutes.STUDENT.LEADERBOARD, label: "Bảng xếp hạng", icon: Trophy, exact: false },
  { href: AppRoutes.STUDENT.NOTIFICATIONS, label: "Thông báo", icon: Bell, exact: false },
] as const;

export function StudentNavbar() {
  const openReplayMenu = useStudentOnboardingStore((s) => s.openReplayMenu);
  const registerCloseMobileDrawer = useStudentOnboardingStore(
    (s) => s.registerCloseMobileDrawer
  );
  const {
    student,
    isLoading,
    logout,
    unreadBadgeText,
    isMobileMenuOpen,
    closeMobileMenu,
    toggleMobileMenu,
  } = useStudentNavbar();
  const {
    menuRef: profileMenuRef,
    isMenuOpen: isProfileMenuOpen,
    openMenu: openProfileMenu,
    closeMenu: closeProfileMenu,
    toggleMenu: toggleProfileMenu,
    isChangePinOpen,
    openChangePinModal,
    closeChangePinModal,
    isCoinHistoryOpen,
    openCoinHistoryModal,
    closeCoinHistoryModal,
  } = useStudentProfileMenu();
  const pathname = usePathname();

  useEffect(() => {
    registerCloseMobileDrawer(closeMobileMenu);
    return () => registerCloseMobileDrawer(null);
  }, [registerCloseMobileDrawer, closeMobileMenu]);

  const isRouteActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const isNotifications = pathname.startsWith(AppRoutes.STUDENT.NOTIFICATIONS);

  const activeMenuClass =
    "relative text-[#451A03] font-heading font-black text-xs md:text-xs lg:text-base tracking-wide px-3 md:px-3.5 lg:px-4 py-1 lg:py-1.5 rounded-full bg-gradient-to-b from-[#FFE84D] via-[#FFC72C] to-[#FFAA00] shadow-[0_2px_4px_rgba(0,0,0,0.22),inset_0_1px_1px_rgba(255,255,255,0.85)] border border-amber-300 whitespace-nowrap transition-all";

  const inactiveMenuClass =
    "text-sky-100 hover:text-white font-heading font-bold text-xs md:text-xs lg:text-base tracking-wide px-2 md:px-2.5 lg:px-3 py-1 lg:py-1.5 rounded-full hover:bg-white/15 whitespace-nowrap transition-all hover:scale-105";

  const studentDisplayName = student
    ? `${student.display_name || "Con"} - ${student.class_name || "Lớp"}`
    : isLoading
      ? "Đang tải..."
      : "Chưa đăng nhập";

  const avatarSrc = student?.avatar_url || "/avatar.jpg";
  const avatarAlt = student?.full_name || "Học sinh";

  return (
    <div className="relative w-full">
      <header className="relative z-40 w-full max-w-7xl mx-auto px-3 sm:px-4 md:px-5 lg:px-8 py-1.5 sm:py-2 lg:py-2.5 flex items-center justify-between select-none">
        {/* Brand Logo: Spark the Present */}
        <Link
          href={AppRoutes.STUDENT.DASHBOARD}
          onClick={closeMobileMenu}
          className="group flex items-center flex-shrink-0 transition-transform active:scale-95 py-0.5"
        >
          <div className="relative h-10 sm:h-11 md:h-12 lg:h-16 aspect-[897/482] flex-shrink-0 transition-all duration-300 group-hover:scale-105 group-hover:-translate-y-0.5">
            <Image
              src="/logo.webp"
              alt="Spark the Present"
              fill
              sizes="(max-width: 640px) 90px, (max-width: 1024px) 110px, 150px"
              priority
              className="object-contain drop-shadow-[0_4px_10px_rgba(0,20,60,0.35)] group-hover:drop-shadow-[0_6px_18px_rgba(255,215,0,0.45)] transition-all duration-300"
            />
          </div>
        </Link>

        {/* Desktop Navigation links */}
        <nav className="hidden md:flex items-center gap-1 md:gap-1.5 lg:gap-4 xl:gap-6 flex-shrink-0">
          {DESKTOP_NAV_ITEMS.map((item) => {
            const desktopTourId =
              item.href === AppRoutes.STUDENT.PET_SHOP
                ? "nav-link-pet-shop"
                : item.href === AppRoutes.STUDENT.PETS
                ? "nav-link-pets"
                : undefined;

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                data-tour={desktopTourId}
                className={
                  isRouteActive(item.href, item.exact)
                    ? activeMenuClass
                    : inactiveMenuClass
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User Profile Pill (Hover/Click mở Dropdown: Nhật ký xu, Đổi mã PIN, Hướng dẫn), Thông báo & Mobile Menu Toggle */}
        <div
          data-tour="student-navbar-actions"
          className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0"
        >
          <div
            ref={profileMenuRef}
            onMouseEnter={openProfileMenu}
            onMouseLeave={closeProfileMenu}
            className="relative"
          >
            <button
              type="button"
              onClick={toggleProfileMenu}
              aria-expanded={isProfileMenuOpen}
              className="flex items-center gap-1.5 sm:gap-2 bg-[#003E8A] hover:bg-[#004C9E] pl-1 sm:pl-1.5 pr-2 sm:pr-3 py-1 rounded-full border border-sky-300/35 shadow-md transition-all cursor-pointer"
            >
              <div className="w-7 h-7 sm:w-8 sm:h-8 lg:w-9 lg:h-9 rounded-full overflow-hidden border-2 border-yellow-300 relative shadow-sm flex-shrink-0">
                <Image
                  src={avatarSrc}
                  alt={avatarAlt}
                  fill
                  sizes="36px"
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div className="flex flex-col text-left justify-center">
                <span className="text-[10px] sm:text-xs lg:text-sm font-black text-white font-heading leading-tight truncate max-w-[78px] sm:max-w-[125px] md:max-w-[145px] lg:max-w-[185px] drop-shadow-sm">
                  {studentDisplayName}
                </span>
              </div>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 text-sky-200 transition-transform shrink-0",
                  isProfileMenuOpen && "rotate-180"
                )}
              />
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 top-full pt-2 w-52 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="rounded-2xl bg-[#084FA6]/98 backdrop-blur-md border-2 border-sky-300/40 shadow-[0_18px_40px_rgba(0,15,50,0.45)] p-1.5 space-y-1">
                  <button
                    type="button"
                    onClick={openCoinHistoryModal}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-heading text-xs sm:text-sm font-bold text-white bg-white/5 hover:bg-gradient-to-b hover:from-[#FFE84D] hover:via-[#FFC72C] hover:to-[#FFAA00] hover:text-[#451A03] border border-white/10 hover:border-amber-300 transition-all cursor-pointer group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-amber-400/20 group-hover:bg-[#451A03]/15 text-amber-300 group-hover:text-[#451A03] flex items-center justify-center shrink-0 transition-colors">
                      <ScrollText className="w-4 h-4" />
                    </span>
                    <span>Nhật ký xu</span>
                  </button>

                  <button
                    type="button"
                    onClick={openChangePinModal}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-heading text-xs sm:text-sm font-bold text-white bg-white/5 hover:bg-gradient-to-b hover:from-[#FFE84D] hover:via-[#FFC72C] hover:to-[#FFAA00] hover:text-[#451A03] border border-white/10 hover:border-amber-300 transition-all cursor-pointer group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-sky-400/20 group-hover:bg-[#451A03]/15 text-sky-200 group-hover:text-[#451A03] flex items-center justify-center shrink-0 transition-colors">
                      <KeyRound className="w-4 h-4" />
                    </span>
                    <span>Đổi mã PIN</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      closeProfileMenu();
                      openReplayMenu();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-heading text-xs sm:text-sm font-bold text-white bg-white/5 hover:bg-gradient-to-b hover:from-[#FFE84D] hover:via-[#FFC72C] hover:to-[#FFAA00] hover:text-[#451A03] border border-white/10 hover:border-amber-300 transition-all cursor-pointer group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-emerald-400/20 group-hover:bg-[#451A03]/15 text-emerald-300 group-hover:text-[#451A03] flex items-center justify-center shrink-0 transition-colors">
                      <Compass className="w-4 h-4" />
                    </span>
                    <span>Hướng dẫn sử dụng</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Nút Thông báo thay cho Cài đặt + Badge số thông báo chưa đọc */}
          <Tooltip content="Thông báo" side="bottom">
            <Link
              href={AppRoutes.STUDENT.NOTIFICATIONS}
              prefetch={true}
              onClick={closeMobileMenu}
              aria-label="Thông báo"
              className={cn(
                "relative w-8 h-8 sm:w-8.5 sm:h-8.5 lg:w-9 lg:h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer",
                isNotifications
                  ? "bg-amber-400 border-amber-200 text-[#451A03] shadow-sm"
                  : "bg-white/10 hover:bg-white/20 border-white/20 text-white/90 hover:text-white"
              )}
            >
              <Bell className="w-4 h-4 lg:w-4.5 lg:h-4.5" />
              {unreadBadgeText && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none flex items-center justify-center border-2 border-[#0A66D3] shadow-xs tabular-nums">
                  {unreadBadgeText}
                </span>
              )}
            </Link>
          </Tooltip>

          {/* Nút Đăng xuất */}
          <Tooltip content="Đăng xuất" side="bottom">
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Đăng xuất"
              className="w-8 h-8 sm:w-8.5 sm:h-8.5 lg:w-9 lg:h-9 rounded-full bg-red-500/20 hover:bg-red-500/40 border border-red-400/30 flex items-center justify-center text-red-200 hover:text-white transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4 lg:w-4.5 lg:h-4.5" />
            </button>
          </Tooltip>

          {/* Nút mở Menu Mobile (< md) */}
          <button
            type="button"
            data-tour="mobile-menu-toggle"
            onClick={toggleMobileMenu}
            aria-label={isMobileMenuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={isMobileMenuOpen}
            className={cn(
              "md:hidden w-8 h-8 rounded-full border flex items-center justify-center transition-all cursor-pointer",
              isMobileMenuOpen
                ? "bg-amber-400 border-amber-200 text-[#451A03]"
                : "bg-white/15 hover:bg-white/25 border-white/25 text-white"
            )}
          >
            {isMobileMenuOpen ? (
              <X className="w-4 h-4 stroke-[2.5]" />
            ) : (
              <Menu className="w-4 h-4 stroke-[2.5]" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer (< md) */}
      {isMobileMenuOpen && (
        <>
          <div
            onClick={closeMobileMenu}
            className="md:hidden fixed inset-0 z-30 bg-slate-900/45 backdrop-blur-[1px]"
          />

          <nav
            aria-label="Menu điều hướng học sinh"
            className="md:hidden absolute left-0 right-0 top-full z-40 mx-3 mt-1.5 rounded-2xl bg-[#084FA6]/98 backdrop-blur-md border border-sky-300/30 shadow-[0_18px_40px_rgba(0,15,50,0.45)] p-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              {MOBILE_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.href, item.exact);
                const isNotifItem = item.href === AppRoutes.STUDENT.NOTIFICATIONS;
                const mobileTourId =
                  item.href === AppRoutes.STUDENT.PET_SHOP
                    ? "mobile-nav-link-pet-shop"
                    : item.href === AppRoutes.STUDENT.PETS
                    ? "mobile-nav-link-pets"
                    : undefined;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    data-tour={mobileTourId}
                    onClick={closeMobileMenu}
                    className={cn(
                      "relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-heading text-xs sm:text-sm transition-all",
                      active
                        ? "bg-gradient-to-b from-[#FFE84D] via-[#FFC72C] to-[#FFAA00] text-[#451A03] font-black shadow-sm border border-amber-300"
                        : "bg-white/10 hover:bg-white/15 text-sky-50 font-bold border border-white/10"
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0",
                        active ? "text-[#451A03]" : "text-sky-200"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                    {isNotifItem && unreadBadgeText && (
                      <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center tabular-nums">
                        {unreadBadgeText}
                      </span>
                    )}
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  closeMobileMenu();
                  openReplayMenu();
                }}
                className="col-span-2 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl font-heading text-xs sm:text-sm bg-emerald-400/20 hover:bg-emerald-400/30 text-emerald-100 font-extrabold border border-emerald-300/30 transition-all cursor-pointer"
              >
                <Compass className="w-4 h-4 shrink-0 text-emerald-200" />
                <span>Xem lại Hướng dẫn sử dụng</span>
              </button>
            </div>
          </nav>
        </>
      )}

      <ChangePinModal
        isOpen={isChangePinOpen}
        onClose={closeChangePinModal}
      />
      <StudentCoinHistoryModal
        isOpen={isCoinHistoryOpen}
        onClose={closeCoinHistoryModal}
      />
    </div>
  );
}
