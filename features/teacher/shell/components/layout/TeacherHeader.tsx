"use client";

import { Suspense, useState, useRef, useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useUserStore } from "@/stores/useUserStore";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";
import { UserRole } from "@/constants/auth";
import { AppRoutes } from "@/constants/routes";
import {
  Menu,
  LogOut,
  ChevronDown,
  KeyRound,
  School,
  Search,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Check,
  Users,
  Loader2,
} from "lucide-react";
import { TeacherNotificationBell } from "@/features/teacher/notifications/components/TeacherNotificationBell";
import { useTeacherAccountMenu } from "@/features/teacher/shell/hooks/useTeacherAccountMenu";
import { ChangePasswordModal } from "../modals/ChangePasswordModal";

interface TeacherHeaderProps {
  onToggleSidebar: () => void;
}

function WorkspaceUrlClassSync() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlClassId = searchParams.get("classId");
  const { classes, selectedClassId, setSelectedClassId } =
    useTeacherWorkspaceStore();

  useEffect(() => {
    if (!urlClassId || classes.length === 0) return;
    if (!classes.some((c) => c.id === urlClassId)) return;

    if (urlClassId !== selectedClassId) {
      setSelectedClassId(urlClassId);
    }

    // Xóa param ?classId khỏi URL sau khi đã đồng bộ vào store để giáo viên có thể đổi lớp trên Header
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("classId");
    const nextQuery = nextParams.toString();
    const targetUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
    router.replace(targetUrl, { scroll: false });
  }, [
    classes,
    pathname,
    router,
    searchParams,
    selectedClassId,
    setSelectedClassId,
    urlClassId,
  ]);

  return null;
}

export function TeacherHeader({ onToggleSidebar }: TeacherHeaderProps) {
  const router = useRouter();
  const { student, logout } = useUserStore();
  const isAdmin = student?.role === UserRole.ADMIN;
  const isSuperTeacher = student?.role === UserRole.SUPER_TEACHER;

  const {
    classes,
    selectedClassId,
    setSelectedClassId,
    fetchMyClasses,
    isLoading: isLoadingClasses,
  } = useTeacherWorkspaceStore();

  const [isClassDropdownOpen, setIsClassDropdownOpen] = useState(false);
  const [classSearch, setClassSearch] = useState("");
  const classDropdownRef = useRef<HTMLDivElement | null>(null);
  const {
    menuRef: accountMenuRef,
    isMenuOpen: isAccountMenuOpen,
    openMenu: openAccountMenu,
    toggleMenu: toggleAccountMenu,
    closeMenu: closeAccountMenu,
    isChangePasswordOpen,
    openChangePasswordModal,
    closeChangePasswordModal,
  } = useTeacherAccountMenu();

  // Tự động gọi API lấy danh sách lớp học theo phân quyền khi vào trang quản trị
  // Ưu tiên đồng bộ ?classId= từ URL ngay lúc khởi tạo (khi mở link từ Email)
  useEffect(() => {
    const initialUrlClassId =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("classId")
        : null;
    fetchMyClasses(initialUrlClassId);
  }, [fetchMyClasses]);

  // Đóng dropdown khi click ra ngoài hoặc bấm phím Escape
  useEffect(() => {
    if (!isClassDropdownOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        classDropdownRef.current &&
        !classDropdownRef.current.contains(e.target as Node)
      ) {
        setIsClassDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsClassDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isClassDropdownOpen]);

  // Lớp đang chọn hiện tại (nếu chưa chọn thì lấy lớp đầu tiên)
  const currentClass = useMemo(() => {
    if (!classes.length) return null;
    return classes.find((c) => c.id === selectedClassId) || classes[0];
  }, [classes, selectedClassId]);

  // Lọc danh sách lớp học theo từ khóa tìm kiếm trong popover
  const filteredClasses = useMemo(() => {
    if (!classSearch.trim()) return classes;
    const query = classSearch.toLowerCase().trim();
    return classes.filter((c) => c.class_name.toLowerCase().includes(query));
  }, [classes, classSearch]);

  const displayName =
    student?.full_name || (isAdmin ? "Quản trị viên" : "Giáo viên");

  const roleLabel = isAdmin
    ? "Quản trị viên"
    : isSuperTeacher
    ? "Giáo viên trưởng"
    : "Giáo viên";

  return (
    <>
      <header className="fixed top-0 right-0 left-0 lg:left-64 z-30 h-[calc(4rem+env(safe-area-inset-top,0px))] pt-safe bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-6 flex items-center justify-between gap-2 transition-all">
      <Suspense fallback={null}>
        <WorkspaceUrlClassSync />
      </Suspense>
      {/* 1. KHU VỰC BÊN TRÁI: Toggle Mobile & Selector Lớp học */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 sm:flex-initial">
        {/* Nút Toggle mở Sidebar trên Mobile */}
        <button
          type="button"
          onClick={onToggleSidebar}
          title="Mở menu điều hướng"
          className="lg:hidden w-9 h-9 shrink-0 flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Workspace / Class Selector Container */}
        <div className="relative min-w-0" ref={classDropdownRef}>
          {/* Nút Pill chọn lớp */}
          <button
            type="button"
            onClick={() => setIsClassDropdownOpen((prev) => !prev)}
            title="Bấm để chuyển đổi lớp học"
            className="group inline-flex items-center gap-1.5 sm:gap-2.5 pl-1.5 pr-2 sm:pl-2 sm:pr-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 shadow-2xs transition-all cursor-pointer select-none max-w-full"
          >
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#0A62D6] flex items-center justify-center shrink-0 border border-blue-100/80 group-hover:bg-blue-100/70 transition-colors">
              <School className="w-4 h-4" />
            </div>

            <div className="flex flex-col text-left leading-tight min-w-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden sm:block">
                Lớp học
              </span>
              <span className="text-xs sm:text-[13px] font-bold text-slate-900 truncate max-w-[140px] sm:max-w-[160px]">
                {isLoadingClasses && classes.length === 0
                  ? "Đang tải lớp..."
                  : currentClass
                  ? currentClass.class_name
                  : "Chưa có lớp"}
              </span>
            </div>

            {/* Badge sĩ số học sinh của lớp đang chọn */}
            {currentClass && (
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-[11px] font-semibold text-blue-700 border border-blue-100">
                <Users className="w-3 h-3 text-blue-500" />
                <span>{currentClass.student_count ?? 0} hs</span>
              </span>
            )}

            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform ml-0.5 shrink-0 ${
                isClassDropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Popover Menu Dropdown Danh sách lớp học */}
          {isClassDropdownOpen && (
            <div className="fixed sm:absolute top-[calc(4rem+env(safe-area-inset-top,0px)+0.25rem)] sm:top-full left-3 right-3 sm:left-0 sm:right-auto sm:mt-2 sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              {/* Header của Popover */}
              <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <School className="w-3.5 h-3.5 text-[#0A62D6]" />
                  <span className="text-xs font-bold text-slate-800">
                    Chọn lớp học
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                  {classes.length} lớp
                </span>
              </div>

              {/* Ô tìm kiếm nhanh lớp học nếu danh sách từ 5 lớp trở lên */}
              {classes.length >= 5 && (
                <div className="p-2 border-b border-slate-100">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={classSearch}
                      onChange={(e) => setClassSearch(e.target.value)}
                      placeholder="Tìm kiếm theo tên lớp..."
                      className="w-full h-8 pl-8 pr-2.5 text-xs rounded-lg bg-slate-50 border border-slate-200/80 focus:bg-white focus:border-[#0A62D6] focus:ring-1 focus:ring-[#0A62D6] outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>
              )}

              {/* Danh sách các lớp học thuần túy (Không có Toàn hệ thống) */}
              <div className="max-h-64 overflow-y-auto px-1.5 py-1 space-y-0.5">
                {isLoadingClasses && classes.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin text-[#0A62D6]" />
                    <span>Đang tải danh sách lớp...</span>
                  </div>
                ) : filteredClasses.length === 0 ? (
                  <div className="text-center py-6 px-4">
                    <p className="text-xs font-medium text-slate-500">
                      {classes.length === 0
                        ? "Bạn chưa được phân công phụ trách lớp học nào."
                        : "Không tìm thấy lớp học phù hợp."}
                    </p>
                  </div>
                ) : (
                  filteredClasses.map((cls) => {
                    const isSelected = cls.id === currentClass?.id;
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => {
                          const isSwitchingClass = cls.id !== currentClass?.id;
                          setSelectedClassId(cls.id);
                          setIsClassDropdownOpen(false);
                          setClassSearch("");

                          // Nếu đang ở trang chi tiết Duyệt bài tập (/teacher/submissions/[id]...) -> chuyển về danh sách tổng quan
                          if (
                            isSwitchingClass &&
                            typeof window !== "undefined" &&
                            window.location.pathname.startsWith(
                              `${AppRoutes.TEACHER.SUBMISSIONS}/`
                            )
                          ) {
                            router.push(AppRoutes.TEACHER.SUBMISSIONS);
                          }
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-all cursor-pointer ${
                          isSelected
                            ? "bg-blue-50 text-blue-900 font-semibold"
                            : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                              isSelected
                                ? "bg-[#0A62D6] text-white border-[#0A62D6]"
                                : "bg-slate-100 text-slate-500 border-slate-200/80"
                            }`}
                          >
                            <School className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0 flex flex-col">
                            <span className="text-xs truncate">
                              {cls.class_name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-normal">
                              Sĩ số: {cls.student_count ?? 0} học sinh
                            </span>
                          </div>
                        </div>

                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-[#0A62D6] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. KHU VỰC BÊN PHẢI: Chuông thông báo & Tài khoản Giáo viên */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Popup Chuông thông báo Giáo viên */}
        <TeacherNotificationBell />

        <div className="h-6 w-px bg-slate-200 hidden sm:block" />

        {/* Dropdown Tài khoản Giáo viên (Desktop: Hover/Click, Mobile iOS/Android: Click) */}
        <div
          ref={accountMenuRef}
          onMouseEnter={() => {
            if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
              openAccountMenu();
            }
          }}
          onMouseLeave={() => {
            if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
              closeAccountMenu();
            }
          }}
          className="relative"
        >
          <button
            type="button"
            onClick={toggleAccountMenu}
            aria-expanded={isAccountMenuOpen}
            aria-label={`Tài khoản ${displayName}`}
            className="flex items-center gap-2 sm:gap-2.5 p-1 sm:pl-2 sm:pr-2.5 sm:py-1.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs hover:border-slate-300 hover:bg-slate-50/80 transition-all cursor-pointer"
          >
            {/* Biểu tượng Phù hiệu Chức danh */}
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                isAdmin
                  ? "bg-rose-50 text-rose-600 border-rose-200/70"
                  : isSuperTeacher
                  ? "bg-indigo-50 text-indigo-600 border-indigo-200/70"
                  : "bg-blue-50 text-[#0A62D6] border-blue-200/70"
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="w-4 h-4" />
              ) : isSuperTeacher ? (
                <Sparkles className="w-4 h-4" />
              ) : (
                <GraduationCap className="w-4 h-4" />
              )}
            </div>

            {/* Họ tên & Chức vụ (Ẩn trên mobile để chống vỡ header, hiện trong popover khi bấm) */}
            <div className="hidden sm:flex flex-col text-left leading-tight">
              <span className="text-xs font-bold text-slate-900 max-w-[140px] truncate">
                {displayName}
              </span>
              <span className="text-[10px] font-semibold text-slate-500 mt-0.5">
                {roleLabel}
              </span>
            </div>

            <ChevronDown
              className={`hidden sm:block w-3.5 h-3.5 text-slate-400 transition-transform ${
                isAccountMenuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isAccountMenuOpen && (
            <div className="absolute right-0 top-full pt-1.5 w-52 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="bg-white rounded-2xl shadow-xl border border-slate-200/90 p-1.5 space-y-0.5">
                <div className="sm:hidden px-3 py-2 border-b border-slate-100 mb-1">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {displayName}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                    {roleLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openChangePasswordModal}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#0A62D6] transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>Đổi mật khẩu</span>
                </button>
                <div className="h-px bg-slate-100 my-1" />
                <button
                  type="button"
                  onClick={() => {
                    closeAccountMenu();
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={closeChangePasswordModal}
      />
    </>
  );
}
