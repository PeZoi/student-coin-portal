"use client";

import React from "react";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  X,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { cn } from "@/lib/utils";
import { getPetSpriteUrl } from "../data/mockPetsData";
import { PetShopItem } from "../types";

interface PetPurchaseModalProps {
  pet: PetShopItem | null;
  isOwned: boolean;
  currentCoins: number;
  onClose: () => void;
  onConfirmPurchase: (pet: PetShopItem) => void;
}

export function PetPurchaseModal({
  pet,
  isOwned,
  currentCoins,
  onClose,
  onConfirmPurchase,
}: PetPurchaseModalProps) {
  useBodyScrollLock(Boolean(pet));

  if (!pet) return null;

  const canAfford = currentCoins >= pet.priceCoins;
  const remainingCoins = currentCoins - pet.priceCoins;
  const missingCoins = pet.priceCoins - currentCoins;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pet-purchase-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-[28px] bg-white border-4 border-sky-200/80 shadow-[0_22px_55px_rgba(0,25,80,0.45)] overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header Game UI */}
        <div className="bg-gradient-to-r from-[#0080FF] via-[#0095FF] to-[#006ED6] px-5 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="pet-purchase-title"
              className="font-heading font-black text-lg sm:text-xl text-white tracking-wide truncate"
            >
              {pet.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer flex-shrink-0"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Nội dung chính */}
        <div className="p-4 sm:p-5 space-y-4 font-heading">
          {/* Lộ trình tiến hóa trực quan */}
          <div className="rounded-2xl bg-sky-50/80 border-2 border-sky-200/70 p-3.5 sm:p-4">
            <p className="text-xs sm:text-sm font-black text-[#006ED6] text-center mb-3">
              Lộ trình tiến hóa ({pet.evolutionStages} cấp)
            </p>

            <div className="flex items-center justify-center gap-1.5 sm:gap-3">
              {pet.evolutions.map((evo, idx) => {
                // Nếu chưa sở hữu thì che các cấp tiến hóa tiếp theo (cấp 2, cấp 3)
                const isLockedStage = !isOwned && idx > 0;

                return (
                  <React.Fragment key={evo.spriteId}>
                    <div className="flex-1 flex flex-col items-center text-center min-w-0">
                      <div
                        className={cn(
                          "relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white border-2 flex items-center justify-center p-1.5 shadow-xs overflow-hidden",
                          isLockedStage
                            ? "border-slate-200 bg-slate-100/70"
                            : "border-amber-300 ring-2 ring-amber-200/60"
                        )}
                      >
                        <Image
                          src={getPetSpriteUrl(evo.spriteId)}
                          alt={isLockedStage ? `Bí ẩn cấp ${evo.stage}` : evo.name}
                          fill
                          sizes="96px"
                          unoptimized
                          className={cn(
                            "object-contain p-1 select-none pointer-events-none",
                            isLockedStage && "brightness-0 opacity-85"
                          )}
                        />
                      </div>
                      <span
                        className={cn(
                          "mt-1.5 text-[11px] sm:text-xs font-black truncate max-w-full",
                          isLockedStage ? "text-slate-400 tracking-widest" : "text-slate-800"
                        )}
                      >
                        {isLockedStage ? "???" : evo.name}
                      </span>
                      <span
                        className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full mt-0.5",
                          isLockedStage
                            ? "bg-slate-200/70 text-slate-600"
                            : "bg-amber-100 text-amber-800"
                        )}
                      >
                        Cấp {evo.stage}
                      </span>
                    </div>

                    {idx < pet.evolutions.length - 1 && (
                      <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400 flex-shrink-0 mb-7" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Thông tin thanh toán hoặc trạng thái đã sở hữu */}
          {isOwned ? (
            <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-4 flex items-center justify-center gap-2.5 text-emerald-700">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm sm:text-base font-black">
                Bạn đã sở hữu {pet.name} trong đội thú cưng!
              </span>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 border-2 border-slate-200/80 p-3.5 sm:p-4 space-y-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">Giá thú cưng:</span>
                <span className="inline-flex items-center gap-1 font-black text-[#D97706] tabular-nums">
                  <Image
                    src={WHEEL_ASSETS.COIN}
                    alt="Xu"
                    width={16}
                    height={16}
                    unoptimized
                    style={{ height: "auto" }}
                    className="w-4 h-4 object-contain"
                  />
                  <span>{pet.priceCoins.toLocaleString("vi-VN")} xu</span>
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600">
                  Số dư hiện tại:
                </span>
                <span className="font-black text-slate-800 tabular-nums">
                  {currentCoins.toLocaleString("vi-VN")} xu
                </span>
              </div>

              <div className="border-t border-dashed border-slate-200 pt-2 flex items-center justify-between">
                <span className="font-bold text-slate-600">
                  {canAfford ? "Số dư sau khi mua:" : "Còn thiếu:"}
                </span>
                <span
                  className={cn(
                    "font-black tabular-nums",
                    canAfford ? "text-emerald-600" : "text-rose-600"
                  )}
                >
                  {canAfford
                    ? `${remainingCoins.toLocaleString("vi-VN")} xu`
                    : `${missingCoins.toLocaleString("vi-VN")} xu`}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer hành động */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <Button3D
            variant="slate"
            size="md"
            onClick={onClose}
            className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-black px-5"
          >
            {isOwned ? "Đóng" : "Để sau"}
          </Button3D>

          {!isOwned && (
            <Button3D
              variant={canAfford ? "green" : "disabled"}
              size="md"
              disabled={!canAfford}
              onClick={() => onConfirmPurchase(pet)}
              className="gap-1.5 px-6"
            >
              {!canAfford && <Lock className="w-4 h-4 flex-shrink-0" />}
              <span>{canAfford ? "Mua ngay" : "Chưa đủ xu"}</span>
            </Button3D>
          )}
        </div>
      </div>
    </div>
  );
}
