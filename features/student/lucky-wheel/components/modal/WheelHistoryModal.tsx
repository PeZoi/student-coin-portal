"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  X,
  History,
  Users,
  User,
  Clock,
  Sparkles,
  RotateCw,
} from "lucide-react";
import {
  WHEEL_PRIZE_TYPES,
  WHEEL_PRIZE_IMAGES,
  WHEEL_ASSETS,
} from "@/constants/wheel";
import { WheelWinner } from "../../types";
import { Button3D } from "@/components/ui/Button3D";
import { cn } from "@/lib/utils";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useWheelHistoryInfinite } from "../../hooks/useWheelHistoryInfinite";

export interface WheelHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  allWinners?: WheelWinner[];
  myHistory?: WheelWinner[];
}

/**
 * Component hiển thị Badge phần thưởng đẹp mắt
 */
function PrizeBadge({
  reward_coins,
  reward_free_spins,
  prize_label_snapshot,
  prize_type_snapshot,
}: Pick<
  WheelWinner,
  | "reward_coins"
  | "reward_free_spins"
  | "prize_label_snapshot"
  | "prize_type_snapshot"
>) {
  if (reward_coins > 0) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-amber-100 via-amber-100/90 to-amber-200/90 border border-amber-300/90 shadow-2xs font-heading font-black text-xs sm:text-[13px] text-[#D97706] flex-shrink-0 transition-transform hover:scale-105 select-none">
        <span>+{reward_coins}</span>
        <Image
          src={WHEEL_PRIZE_IMAGES[WHEEL_PRIZE_TYPES.COIN]}
          alt="Xu"
          width={18}
          height={18}
          unoptimized
          style={{ height: "auto" }}
          className="w-4 h-4 inline-block object-contain drop-shadow-2xs"
        />
      </div>
    );
  }

  if (
    reward_coins < 0 ||
    prize_type_snapshot === WHEEL_PRIZE_TYPES.DEDUCT_COIN
  ) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-rose-50 to-rose-100/90 border border-rose-300 shadow-2xs font-heading font-black text-xs sm:text-[13px] text-rose-700 flex-shrink-0 transition-transform hover:scale-105 select-none">
        <span>{reward_coins < 0 ? reward_coins : prize_label_snapshot}</span>
        <Image
          src={WHEEL_PRIZE_IMAGES[WHEEL_PRIZE_TYPES.DEDUCT_COIN]}
          alt="Trừ xu"
          width={18}
          height={18}
          unoptimized
          style={{ height: "auto" }}
          className="w-4 h-4 inline-block object-contain drop-shadow-2xs"
        />
      </div>
    );
  }

  if (
    prize_type_snapshot === WHEEL_PRIZE_TYPES.FREE_SPIN ||
    (reward_free_spins && reward_free_spins > 0)
  ) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-emerald-50 to-emerald-100/90 border border-emerald-300 shadow-2xs font-heading font-black text-[11px] sm:text-xs text-emerald-800 flex-shrink-0 transition-transform hover:scale-105 select-none">
        <span>+{reward_free_spins || 1} Lượt quay</span>
        <Image
          src={WHEEL_PRIZE_IMAGES[WHEEL_PRIZE_TYPES.FREE_SPIN]}
          alt="Lượt quay"
          width={16}
          height={16}
          unoptimized
          style={{ height: "auto" }}
          className="w-3.5 h-3.5 inline-block object-contain drop-shadow-2xs"
        />
      </div>
    );
  }

  if (prize_type_snapshot === WHEEL_PRIZE_TYPES.LUCK) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-slate-100 border border-slate-300 shadow-2xs font-heading font-bold text-[11px] sm:text-xs text-slate-600 flex-shrink-0 select-none">
        <Image
          src={WHEEL_PRIZE_IMAGES[WHEEL_PRIZE_TYPES.LUCK]}
          alt="May mắn"
          width={16}
          height={16}
          unoptimized
          style={{ height: "auto" }}
          className="w-3.5 h-3.5 inline-block object-contain"
        />
        <span className="truncate max-w-[130px] sm:max-w-[160px]">
          {prize_label_snapshot || "Chúc Bạn May Mắn Lần Sau"}
        </span>
      </div>
    );
  }

  const isCard = prize_label_snapshot.toLowerCase().includes("thẻ");
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full border shadow-2xs font-heading font-black text-[11px] sm:text-xs flex-shrink-0 transition-transform hover:scale-105 select-none",
        isCard
          ? "bg-gradient-to-r from-sky-50 to-blue-100/90 border-sky-300 text-sky-900"
          : "bg-gradient-to-r from-purple-50 to-fuchsia-100/90 border-purple-300 text-purple-900"
      )}
    >
      <Image
        src={WHEEL_PRIZE_IMAGES[WHEEL_PRIZE_TYPES.GIFT]}
        alt="Quà tặng"
        width={16}
        height={16}
        unoptimized
        style={{ height: "auto" }}
        className="w-3.5 h-3.5 inline-block object-contain"
      />
      <span className="truncate max-w-[130px] sm:max-w-[160px]">
        {prize_label_snapshot || "Hộp Quà Thần Kỳ"}
      </span>
    </div>
  );
}

/**
 * Component hiển thị Icon tương ứng với từng loại phần thưởng ở Tab "Bản thân"
 */
function PersonalPrizeIcon({
  prize_type_snapshot,
  reward_coins,
}: Pick<WheelWinner, "prize_type_snapshot" | "reward_coins">) {
  // 1. Ô trúng xu
  if (reward_coins > 0 || prize_type_snapshot === WHEEL_PRIZE_TYPES.COIN) {
    return (
      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-b from-[#FFA238] to-[#E04F00] flex items-center justify-center shadow-[0_2px_0_#8F2800] flex-shrink-0">
        <Image
          src={WHEEL_ASSETS.COIN}
          alt="Xu"
          width={24}
          height={24}
          unoptimized
          style={{ height: "auto" }}
          className="w-5 h-5 sm:w-6 sm:h-6 object-contain drop-shadow"
        />
      </div>
    );
  }

  // 2. Ô trừ xu
  if (
    reward_coins < 0 ||
    prize_type_snapshot === WHEEL_PRIZE_TYPES.DEDUCT_COIN
  ) {
    return (
      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-b from-rose-400 to-rose-600 flex items-center justify-center shadow-[0_2px_0_#9F1239] flex-shrink-0">
        <Image
          src={WHEEL_ASSETS.DEDUCT_COIN}
          alt="Trừ xu"
          width={24}
          height={24}
          unoptimized
          style={{ height: "auto" }}
          className="w-5 h-5 sm:w-6 sm:h-6 object-contain drop-shadow"
        />
      </div>
    );
  }

  // 3. Ô lượt quay miễn phí
  if (prize_type_snapshot === WHEEL_PRIZE_TYPES.FREE_SPIN) {
    return (
      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 flex items-center justify-center shadow-[0_2px_0_#1E40AF] flex-shrink-0">
        <Image
          src={WHEEL_ASSETS.FREE_SPIN}
          alt="Lượt quay"
          width={24}
          height={24}
          unoptimized
          style={{ height: "auto" }}
          className="w-5 h-5 sm:w-6 sm:h-6 object-contain drop-shadow"
        />
      </div>
    );
  }

  // 4. Ô may mắn lần sau (Cỏ 4 lá)
  if (prize_type_snapshot === WHEEL_PRIZE_TYPES.LUCK) {
    return (
      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-b from-emerald-400 to-green-600 flex items-center justify-center shadow-[0_2px_0_#166534] flex-shrink-0">
        <Image
          src={WHEEL_ASSETS.LUCK}
          alt="May mắn"
          width={24}
          height={24}
          unoptimized
          style={{ height: "auto" }}
          className="w-5 h-5 sm:w-6 sm:h-6 object-contain drop-shadow"
        />
      </div>
    );
  }

  // 5. Ô hộp quà thần kỳ / Quà tặng
  return (
    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-b from-fuchsia-400 to-purple-600 flex items-center justify-center shadow-[0_2px_0_#6B21A8] flex-shrink-0">
      <Image
        src={WHEEL_ASSETS.GIFT}
        alt="Quà tặng"
        width={24}
        height={24}
        unoptimized
        style={{ height: "auto" }}
        className="w-5 h-5 sm:w-6 sm:h-6 object-contain drop-shadow"
      />
    </div>
  );
}

/**
 * Skeleton Loader khi đang tải dữ liệu lượt quay
 */
function HistorySkeletonList() {
  return (
    <div className="space-y-2 py-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-2.5 p-2.5 rounded-2xl border-2 bg-white border-amber-100 shadow-2xs animate-pulse"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-100/80 flex-shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3.5 bg-amber-100/90 rounded-md w-3/5" />
            <div className="h-2.5 bg-amber-100/60 rounded-md w-2/5" />
          </div>
          <div className="h-6 w-20 rounded-full bg-amber-100/80 flex-shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function WheelHistoryModal({
  isOpen,
  onClose,
}: WheelHistoryModalProps) {
  useBodyScrollLock(isOpen);
  const [activeTab, setActiveTab] = useState<"all" | "personal">("all");

  // Lazy-load Infinite Scroll: CHỈ CALL API KHI MỞ POPUP (isOpen = true)
  const {
    items,
    totalCount,
    isInitialLoading,
    isLoadingMore,
    isEmpty,
    isReachingEnd,
    containerRef,
    sentinelRef,
  } = useWheelHistoryInfinite({
    isOpen,
    tab: activeTab,
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overscroll-contain animate-in fade-in duration-200 select-none">
      <div className="relative w-full max-w-lg bg-[#FFFDF7] rounded-[24px] sm:rounded-[28px] border-[3px] border-[#D97706] shadow-[0_20px_50px_rgba(0,0,0,0.4)] p-4 sm:p-6 flex flex-col max-h-[90dvh] overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Nút đóng */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 flex items-center justify-center transition-colors shadow-xs cursor-pointer z-10"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* Tiêu đề Modal */}
        <div className="flex items-center gap-2.5 pb-3 border-b border-amber-900/15 flex-shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-400 to-blue-600 flex items-center justify-center text-white shadow-xs">
            <History className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="font-heading font-black text-amber-950 text-base sm:text-lg leading-tight">
              LỊCH SỬ VÒNG QUAY
            </h3>
            <p className="font-heading font-medium text-amber-900/70 text-xs">
              Cập nhật các lượt quay may mắn thời gian thực
            </p>
          </div>
        </div>

        {/* 2 Tab chuyển đổi: Toàn bộ / Bản thân */}
        <div className="grid grid-cols-2 gap-2 p-1.5 mt-3 rounded-2xl bg-amber-100/70 border border-amber-300/80 flex-shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={cn(
              "flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-heading text-xs sm:text-sm transition-all cursor-pointer",
              activeTab === "all"
                ? "bg-gradient-to-b from-amber-400 to-amber-500 text-amber-950 font-black shadow-[0_2px_0_#B45309]"
                : "text-amber-900/75 hover:text-amber-950 hover:bg-white/40 font-bold"
            )}
          >
            <Users className="w-4 h-4" />
            <span>
              Toàn bộ {activeTab === "all" && totalCount > 0 ? `(${totalCount})` : ""}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("personal")}
            className={cn(
              "flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-heading text-xs sm:text-sm transition-all cursor-pointer",
              activeTab === "personal"
                ? "bg-gradient-to-b from-amber-400 to-amber-500 text-amber-950 font-black shadow-[0_2px_0_#B45309]"
                : "text-amber-900/75 hover:text-amber-950 hover:bg-white/40 font-bold"
            )}
          >
            <User className="w-4 h-4" />
            <span>
              Bản thân {activeTab === "personal" && totalCount > 0 ? `(${totalCount})` : ""}
            </span>
          </button>
        </div>

        {/* Thân danh sách cuộn được (Infinite Scroll Container) */}
        <div
          ref={containerRef}
          className="flex-1 overflow-y-auto pr-1 mt-3 space-y-2 [scrollbar-width:thin] [scrollbar-color:rgba(180,83,9,0.3)_transparent]"
        >
          {isInitialLoading ? (
            <HistorySkeletonList />
          ) : isEmpty ? (
            /* EMPTY STATE */
            activeTab === "all" ? (
              <div className="py-12 text-center text-xs sm:text-sm font-heading font-bold text-amber-800/60">
                Chưa có lượt quay nào. Hãy là người đầu tiên thử vận may!
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600 mb-2">
                  <Sparkles className="w-6 h-6" />
                </div>
                <p className="font-heading font-black text-slate-700 text-sm">
                  Bạn chưa có lượt quay nào!
                </p>
                <p className="font-heading font-medium text-slate-500 text-xs mt-0.5">
                  Chạm vào vòng quay để thử vận may ngay nhé!
                </p>
              </div>
            )
          ) : (
            /* DANH SÁCH LƯỢT QUAY */
            <>
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-2xl border-2 bg-white hover:bg-amber-50/60 border-amber-200/80 shadow-[0_2px_0_#FDE68A] transition-all hover:-translate-y-0.5"
                >
                  {/* Cột trái: Avatar (ở Tab Toàn bộ) HOẶC Icon phần thưởng (ở Tab Bản thân) */}
                  {activeTab === "all" ? (
                    <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full p-[2px] bg-gradient-to-b from-[#FDE047] to-[#F59E0B] flex-shrink-0 shadow-[0_2px_0_#B45309]">
                      <div className="relative w-full h-full rounded-full overflow-hidden bg-amber-100">
                        <Image
                          src={item.avatar_url || WHEEL_ASSETS.DEFAULT_AVATAR}
                          alt={item.student_name}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    </div>
                  ) : (
                    <PersonalPrizeIcon
                      prize_type_snapshot={item.prize_type_snapshot}
                      reward_coins={item.reward_coins}
                    />
                  )}

                  {/* Thông tin ở giữa */}
                  <div className="min-w-0 flex-1">
                    <div className="font-heading font-black text-slate-800 text-xs sm:text-[13px] leading-tight truncate">
                      {activeTab === "all" ? item.student_name : item.prize_label_snapshot}
                    </div>
                    <div className="flex items-center gap-1.5 font-heading font-bold text-[10.5px] text-slate-500 mt-0.5">
                      {activeTab === "all" ? (
                        <>
                          <span className="text-amber-700 whitespace-nowrap">
                            {item.class_name}
                          </span>
                          <span className="text-slate-300">•</span>
                        </>
                      ) : (
                        <>
                          <span className="text-emerald-600 flex items-center gap-0.5 whitespace-nowrap">
                            ✓ Đã ghi nhận
                          </span>
                          <span className="text-slate-300">•</span>
                        </>
                      )}
                      <span className="flex items-center gap-0.5 whitespace-nowrap">
                        <Clock className="w-2.5 h-2.5" />
                        {item.created_at}
                      </span>
                    </div>
                  </div>

                  {/* Badge phần thưởng bên phải */}
                  <PrizeBadge
                    reward_coins={item.reward_coins}
                    reward_free_spins={item.reward_free_spins}
                    prize_label_snapshot={item.prize_label_snapshot}
                    prize_type_snapshot={item.prize_type_snapshot}
                  />
                </div>
              ))}

              {/* Sentinel Element & Loading More Indicator (Infinite Scroll) */}
              <div
                ref={sentinelRef}
                className="py-2.5 flex items-center justify-center min-h-[36px]"
              >
                {isLoadingMore && (
                  <div className="flex items-center gap-2 text-xs font-heading font-bold text-amber-700/80 animate-pulse">
                    <RotateCw className="w-4 h-4 animate-spin text-amber-600 stroke-[2.5]" />
                    <span>Đang tải thêm lượt quay...</span>
                  </div>
                )}
                {isReachingEnd && items.length > 0 && (
                  <span className="text-[11px] font-heading font-medium text-amber-900/50 select-none">
                    Đã hiển thị toàn bộ lịch sử
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        {/* Chân Modal */}
        <div className="pt-3 border-t border-amber-900/10 flex justify-end flex-shrink-0 mt-3">
          <Button3D variant="yellow" size="sm" onClick={onClose} className="px-6">
            <span>Đóng</span>
          </Button3D>
        </div>
      </div>
    </div>
  );
}
