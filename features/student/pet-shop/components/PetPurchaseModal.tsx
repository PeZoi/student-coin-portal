"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  X,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { PetSpriteImage } from "@/components/ui/PetSpriteImage";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { cn } from "@/lib/utils";
import { PetShopItem } from "../types";

interface PetPurchaseModalProps {
  pet: PetShopItem | null;
  isOwned: boolean;
  currentCoins: number;
  isPurchasing?: boolean;
  onClose: () => void;
  onConfirmPurchase: (pet: PetShopItem) => void;
}

function EvolutionSpriteSlot({
  spriteId,
  spriteTier,
  alt,
  isLockedStage,
}: {
  spriteId: number;
  spriteTier?: number | null;
  alt: string;
  isLockedStage: boolean;
}) {
  const [loadedId, setLoadedId] = useState<number | null>(null);
  const isLoaded = loadedId === spriteId;

  return (
    <div
      className={cn(
        "relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white border-2 flex items-center justify-center p-1.5 shadow-xs overflow-hidden",
        isLockedStage
          ? "border-slate-200 bg-slate-100/70"
          : "border-amber-300 ring-2 ring-amber-200/60"
      )}
    >
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-2 rounded-xl bg-slate-200/75 animate-pulse pointer-events-none"
        />
      )}
      <PetSpriteImage
        spriteId={spriteId}
        spriteTier={spriteTier}
        alt={alt}
        fill
        sizes="96px"
        onLoad={() => setLoadedId(spriteId)}
        className={cn(
          "object-contain p-1 select-none pointer-events-none transition-opacity duration-200",
          !isLoaded && "opacity-0",
          isLoaded && isLockedStage && "brightness-0 opacity-85"
        )}
      />
    </div>
  );
}

export function PetPurchaseModal({
  pet,
  isOwned,
  currentCoins,
  isPurchasing = false,
  onClose,
  onConfirmPurchase,
}: PetPurchaseModalProps) {
  const canAfford = pet ? currentCoins >= pet.priceCoins : false;
  const remainingCoins = pet ? currentCoins - pet.priceCoins : 0;
  const missingCoins = pet ? pet.priceCoins - currentCoins : 0;

  return (
    <Modal
      isOpen={Boolean(pet)}
      onClose={onClose}
      maxWidth="lg"
      className={STUDENT_MODAL_THEME.frame}
    >
      {pet && (
        <>
          {/* Header Game UI đồng bộ */}
          <div className={STUDENT_MODAL_THEME.header}>
            <div className="min-w-0">
              <h2
                id="pet-purchase-title"
                className={cn(STUDENT_MODAL_THEME.title, "truncate")}
              >
                {pet.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ"
              className={STUDENT_MODAL_THEME.closeButton}
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>

        {/* Nội dung chính */}
        <div className={cn("p-4 sm:p-5 space-y-4 font-heading flex-1 min-h-0 overflow-y-auto", STUDENT_MODAL_THEME.bodyBg)}>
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
                      <EvolutionSpriteSlot
                        spriteId={evo.spriteId}
                        spriteTier={evo.spriteTier}
                        alt={isLockedStage ? `Bí ẩn cấp ${evo.stage}` : evo.name}
                        isLockedStage={isLockedStage}
                      />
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
                Con đã có {pet.name} trong đội thú cưng rồi!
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
        <div className={STUDENT_MODAL_THEME.footer}>
          <Button3D
            variant={isOwned ? "yellow" : "slate"}
            size="sm"
            onClick={onClose}
            className="px-5"
          >
            {isOwned ? "Đóng" : "Để sau"}
          </Button3D>

          {!isOwned && (
            <Button3D
              variant={canAfford ? "green" : "disabled"}
              size="sm"
              disabled={!canAfford || isPurchasing}
              loading={isPurchasing}
              onClick={() => onConfirmPurchase(pet)}
              className="gap-1.5 px-6"
            >
              {!canAfford && <Lock className="w-4 h-4 flex-shrink-0" />}
              <span>
                {isPurchasing
                  ? "Đang đón..."
                  : canAfford
                  ? "Mua ngay"
                  : "Chưa đủ xu"}
              </span>
            </Button3D>
          )}
        </div>
        </>
      )}
    </Modal>
  );
}
