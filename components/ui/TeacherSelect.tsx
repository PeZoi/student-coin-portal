"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Search, X, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TeacherSelectOption {
  label: string;
  value: string;
  badge?: React.ReactNode;
  disabled?: boolean;
  icon?: React.ReactNode;
  triggerLabel?: string;
}

export interface TeacherSelectProps {
  label?: string;
  required?: boolean;
  icon?: React.ReactNode;
  options: TeacherSelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  multiple?: boolean;
  values?: string[];
  onValuesChange?: (values: string[]) => void;
  selectAllLabel?: string;
  placeholder?: string;
  size?: "xs" | "sm" | "md";
  disabled?: boolean;
  error?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  className?: string;
  containerClassName?: string;
  showBadgeInTrigger?: boolean;
}

interface MenuPosition {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  openUpward: boolean;
}

const ESTIMATED_MAX_HEIGHT = 240;

/**
 * Component Select chuyên dụng cho Cổng Quản Trị & Giáo Viên (Teacher Portal)
 * - Thiết kế tối giản, sắc nét, đồng bộ chuẩn Design System (#0A62D6, #E2E8F0, #0F172A)
 * - Render qua Portal (document.body) với fixed z-index cao: KHÔNG BAO GIỜ bị che khuất bởi Modal hay thẻ cha overflow:hidden
 * - Tự động tính toán hướng mở (Auto-flip lên/xuống) chống tràn màn hình
 * - Hỗ trợ tìm kiếm nhanh, badge đính kèm số lượng và icon đại diện
 */
export function TeacherSelect({
  label,
  required = false,
  icon,
  options,
  value = "",
  onChange,
  multiple = false,
  values = [],
  onValuesChange,
  selectAllLabel,
  placeholder = "Chọn một mục...",
  size = "md",
  disabled = false,
  error,
  searchable = false,
  searchPlaceholder = "Tìm kiếm...",
  className,
  containerClassName,
  showBadgeInTrigger = true,
}: TeacherSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [menuPos, setMenuPos] = useState<MenuPosition>({
    left: 0,
    width: 0,
    openUpward: false,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const openViewportWidthRef = useRef<number>(0);

  // Tìm option hiện tại đang được chọn (Single hoặc Multiple)
  const selectedOption = useMemo(
    () => (multiple ? undefined : options.find((opt) => opt.value === value)),
    [multiple, options, value]
  );

  const selectedOptions = useMemo(
    () => (multiple ? options.filter((opt) => values.includes(opt.value)) : []),
    [multiple, options, values]
  );

  const selectableOptionValues = useMemo(
    () => options.filter((opt) => !opt.disabled).map((opt) => opt.value),
    [options]
  );

  const isAllSelected = useMemo(
    () =>
      multiple &&
      selectableOptionValues.length > 0 &&
      selectableOptionValues.every((v) => values.includes(v)),
    [multiple, selectableOptionValues, values]
  );

  const multipleTriggerText = useMemo(() => {
    if (!multiple || selectedOptions.length === 0) return "";
    if (isAllSelected && selectAllLabel) return selectAllLabel;
    const labels = selectedOptions.map((o) => o.triggerLabel || o.label);
    if (labels.length <= 3) return labels.join(", ");
    return `${labels.slice(0, 2).join(", ")} +${labels.length - 2}`;
  }, [isAllSelected, multiple, selectAllLabel, selectedOptions]);

  // Lọc options khi bật tìm kiếm
  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) return options;
    const q = searchQuery.trim().toLowerCase();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.badge !== undefined && String(opt.badge).toLowerCase().includes(q))
    );
  }, [options, searchable, searchQuery]);

  // Tính toán vị trí và hướng mở (Upward / Downward) có tính tới visualViewport (bàn phím ảo mobile)
  const updateMenuPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    const viewportHeight = vv ? vv.height : window.innerHeight;
    const viewportOffsetTop = vv ? vv.offsetTop : 0;
    const viewportBottom = viewportOffsetTop + viewportHeight;
    const spaceBelow = viewportBottom - rect.bottom;
    const spaceAbove = rect.top - viewportOffsetTop;

    const openUpward =
      spaceBelow < ESTIMATED_MAX_HEIGHT && spaceAbove > spaceBelow;

    const screenWidth = typeof window !== "undefined" ? window.innerWidth : 1024;
    const minWidth = size === "xs" ? 108 : 0;
    const width = Math.min(Math.max(rect.width, minWidth), screenWidth - 16);
    const maxLeft = Math.max(8, screenWidth - width - 8);
    const safeLeft = Math.min(Math.max(8, rect.left), maxLeft);

    setMenuPos({
      top: openUpward ? undefined : Math.max(8, rect.bottom + 6),
      bottom: openUpward
        ? Math.max(8, window.innerHeight - rect.top + 6)
        : undefined,
      left: safeLeft,
      width: width,
      openUpward,
    });
  }, [size]);

  const handleToggleOpen = () => {
    if (disabled) return;
    if (!isOpen) {
      openViewportWidthRef.current =
        typeof window !== "undefined" ? window.innerWidth : 0;
      updateMenuPosition();
      setSearchQuery("");
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  const handleSelectOption = (opt: TeacherSelectOption) => {
    if (opt.disabled) return;
    if (multiple) {
      const exists = values.includes(opt.value);
      const next = exists
        ? values.filter((v) => v !== opt.value)
        : [...values, opt.value];
      onValuesChange?.(next);
      return;
    }
    onChange?.(opt.value);
    setIsOpen(false);
    setSearchQuery("");
    triggerRef.current?.focus();
  };

  const handleToggleSelectAll = () => {
    if (!multiple) return;
    if (isAllSelected) {
      onValuesChange?.([]);
    } else {
      onValuesChange?.(selectableOptionValues);
    }
  };

  // Chỉ tự focus ô tìm kiếm trên Desktop dùng chuột để tránh Android/iOS (nhất là Laban Key)
  // tự bung bàn phím ảo làm đổi viewport và đóng dropdown ngay khi vừa mở.
  useEffect(() => {
    if (!isOpen || !searchable) return;
    const isFinePointerDesktop =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine) and (hover: hover)").matches;
    if (!isFinePointerDesktop) return;

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    return () => clearTimeout(timer);
  }, [isOpen, searchable]);

  // Đóng khi chạm ra ngoài hoặc bấm Escape; không tự đóng khi bàn phím ảo mobile làm đổi height/scroll
  useEffect(() => {
    if (!isOpen) return;

    openViewportWidthRef.current = window.innerWidth;
    updateMenuPosition();

    const handlePointerDownOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        searchInputRef.current?.blur();
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    let rafId: number | null = null;
    const scheduleReposition = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (!triggerRef.current) return;
        const rect = triggerRef.current.getBoundingClientRect();
        // Chỉ đóng nếu trigger đã cuộn hẳn ra ngoài khung nhìn và user không đang gõ tìm kiếm
        const isTypingSearch =
          document.activeElement === searchInputRef.current;
        if (
          !isTypingSearch &&
          (rect.bottom < 0 || rect.top > window.innerHeight)
        ) {
          setIsOpen(false);
          return;
        }
        updateMenuPosition();
      });
    };

    const handleScroll = (e: Event) => {
      // Không xử lý khi cuộn bên trong chính danh sách menu options
      if (menuRef.current && menuRef.current.contains(e.target as Node)) {
        return;
      }
      // Khi đang gõ tìm kiếm trên Android/Laban Key, bàn phím tự cuộn trang -> chỉ căn lại vị trí
      if (document.activeElement === searchInputRef.current) {
        scheduleReposition();
        return;
      }
      const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
      if (isCoarsePointer) {
        scheduleReposition();
        return;
      }
      setIsOpen(false);
    };

    const handleResize = () => {
      // Chỉ đổi chiều cao (bàn phím ảo bung/tắt, thanh địa chỉ mobile ẩn/hiện): KHÔNG đóng menu
      if (window.innerWidth === openViewportWidthRef.current) {
        scheduleReposition();
        return;
      }
      openViewportWidthRef.current = window.innerWidth;
      scheduleReposition();
    };

    const vv = window.visualViewport;
    document.addEventListener("pointerdown", handlePointerDownOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleResize);
    vv?.addEventListener("resize", scheduleReposition);
    vv?.addEventListener("scroll", scheduleReposition);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      document.removeEventListener("pointerdown", handlePointerDownOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleResize);
      vv?.removeEventListener("resize", scheduleReposition);
      vv?.removeEventListener("scroll", scheduleReposition);
    };
  }, [isOpen, updateMenuPosition]);

  const heightClass =
    size === "xs"
      ? "h-8 px-2 text-xs font-semibold"
      : size === "sm"
      ? "h-10 px-3.5 text-xs sm:text-sm font-semibold"
      : "h-11 px-3.5 text-sm font-semibold";

  const roundedClass = size === "xs" ? "rounded-lg" : "rounded-xl";

  return (
    <div ref={containerRef} className={cn("relative w-full", containerClassName)}>
      {label && (
        <label className="block text-sm font-semibold text-[#0F172A] mb-1.5 select-none">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleToggleOpen}
        className={cn(
          "w-full bg-white border text-left transition-all flex items-center justify-between cursor-pointer select-none",
          heightClass,
          roundedClass,
          size === "xs" ? "gap-1.5" : "gap-2.5",
          error
            ? "border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
            : isOpen
            ? "border-[#0A62D6] ring-2 ring-[#0A62D6]/20"
            : "border-slate-300 hover:border-slate-400 focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20",
          disabled && "bg-slate-100 text-slate-400 cursor-not-allowed opacity-75",
          className
        )}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {icon && (
            <span className="shrink-0 flex items-center justify-center text-slate-500">
              {icon}
            </span>
          )}

          {multiple ? (
            multipleTriggerText ? (
              <span className="font-semibold text-[#0F172A] truncate">
                {multipleTriggerText}
              </span>
            ) : (
              <span className="font-medium text-slate-400 truncate">
                {placeholder}
              </span>
            )
          ) : selectedOption ? (
            <span className="font-semibold text-[#0F172A] truncate">
              {selectedOption.triggerLabel || selectedOption.label}
            </span>
          ) : (
            <span className="font-medium text-slate-400 truncate">
              {placeholder}
            </span>
          )}

          {showBadgeInTrigger && selectedOption?.badge !== undefined && (
            <span className="ml-auto mr-1 hidden sm:inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
              {selectedOption.badge}
            </span>
          )}
        </div>

        <ChevronDown
          className={cn(
            size === "xs" ? "w-3.5 h-3.5" : "w-4 h-4",
            "text-slate-400 transition-transform duration-200 shrink-0",
            isOpen && "rotate-180 text-[#0A62D6]"
          )}
        />
      </button>

      {/* Error Message */}
      {error && (
        <p className="flex items-center gap-1 text-xs text-rose-600 font-medium mt-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {/* Popover Dropdown Menu Render qua Portal (document.body) */}
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              top: menuPos.top !== undefined ? `${menuPos.top}px` : undefined,
              bottom:
                menuPos.bottom !== undefined ? `${menuPos.bottom}px` : undefined,
              left: `${menuPos.left}px`,
              width: `${menuPos.width}px`,
            }}
            className={cn(
              "fixed z-[9999] bg-white border border-[#E2E8F0] shadow-2xl animate-in fade-in zoom-in-95 duration-150",
              size === "xs" ? "rounded-lg p-1" : "rounded-xl p-1.5",
              menuPos.openUpward ? "origin-bottom" : "origin-top"
            )}
          >
            {/* Ô tìm kiếm nhanh nếu có searchable */}
            {searchable && (
              <div className="p-1 mb-1 border-b border-slate-100">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    className={cn(
                      "w-full h-8 pl-8 pr-7 rounded-lg bg-slate-50 text-[#0F172A] placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#0A62D6]",
                      size === "xs" ? "text-xs" : "text-xs sm:text-sm"
                    )}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="w-4 h-4 rounded-full flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Danh sách Options */}
            <div className="max-h-56 overflow-y-auto space-y-0.5 scrollbar-thin">
              {multiple && selectAllLabel && !searchQuery.trim() && (
                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  className={cn(
                    "w-full text-left font-semibold transition-colors flex items-center justify-between gap-2 cursor-pointer select-none border-b border-slate-100 mb-1 pb-2",
                    size === "xs"
                      ? "px-2 py-1.5 rounded-md text-xs"
                      : "px-3 py-2 rounded-lg text-xs sm:text-sm",
                    isAllSelected
                      ? "bg-[#EAF2FF] text-[#0A62D6]"
                      : "text-[#0F172A] hover:bg-slate-50"
                  )}
                >
                  <span className="truncate">{selectAllLabel}</span>
                  {isAllSelected && (
                    <Check
                      className={cn(
                        size === "xs" ? "w-3.5 h-3.5" : "w-4 h-4",
                        "text-[#0A62D6] shrink-0 stroke-[2.5]"
                      )}
                    />
                  )}
                </button>
              )}

              {filteredOptions.length === 0 ? (
                <div className="py-3 px-2 text-center text-xs text-slate-400">
                  Không tìm thấy kết quả phù hợp
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = multiple
                    ? values.includes(opt.value)
                    : opt.value === value;

                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={opt.disabled}
                      onClick={() => handleSelectOption(opt)}
                      className={cn(
                        "w-full text-left font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer select-none",
                        size === "xs"
                          ? "px-2 py-1.5 rounded-md text-xs"
                          : "px-3 py-2 rounded-lg text-xs sm:text-sm",
                        isSelected
                          ? "bg-[#EAF2FF] text-[#0A62D6] font-semibold"
                          : "text-[#0F172A] hover:bg-slate-50",
                        opt.disabled &&
                          "opacity-40 cursor-not-allowed hover:bg-transparent"
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {opt.icon && (
                          <span className="shrink-0 text-slate-500">
                            {opt.icon}
                          </span>
                        )}
                        <span className="truncate">{opt.label}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {opt.badge !== undefined &&
                          (typeof opt.badge === "string" ||
                          typeof opt.badge === "number" ? (
                            <span
                              className={cn(
                                "text-[11px] font-semibold px-2 py-0.5 rounded-md border",
                                isSelected
                                  ? "bg-white text-[#0A62D6] border-[#CFE1FB]"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                              )}
                            >
                              {opt.badge}
                            </span>
                          ) : (
                            <span className="shrink-0 flex items-center">
                              {opt.badge}
                            </span>
                          ))}

                        {isSelected && (
                          <Check
                            className={cn(
                              size === "xs" ? "w-3.5 h-3.5" : "w-4 h-4",
                              "text-[#0A62D6] shrink-0 stroke-[2.5]"
                            )}
                          />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
