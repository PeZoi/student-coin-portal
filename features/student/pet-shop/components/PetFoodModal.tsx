"use client";

import React from "react";
import Image from "next/image";
import { Sparkles, X, Zap } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { getItemSpriteUrl } from "@/constants";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { PetFoodItem } from "../types";

interface PetFoodModalProps {
  food: PetFoodItem | null;
  currentCoins: number;
  isOpen: boolean;
  isPurchasing?: boolean;
  onClose: () => void;
  onConfirmPurchase: (food: PetFoodItem) => void;
}

export function PetFoodModal({
  food,
  currentCoins,
  isOpen,
  isPurchasing = false,
  onClose,
  onConfirmPurchase,
}: PetFoodModalProps) {
  const canAfford = food ? currentCoins >= food.priceCoins : false;

  return (
    <Modal
      isOpen={isOpen && Boolean(food)}
      onClose={onClose}
      maxWidth="md"
      className="rounded-[28px] border-4 border-amber-200/90 shadow-[0_22px_55px_rgba(0,25,80,0.45)]"
    >
      {food && (
        <>
          {/* Header Modal */}
          <div className="bg-gradient-to-r from-[#F59E0B] via-[#EAB308] to-[#D97706] px-5 py-4 flex items-center justify-between gap-3 flex-shrink-0">
          <div className="min-w-0 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-100 flex-shrink-0" />
            <h2
              id="food-modal-title"
              className="font-heading font-black text-lg sm:text-xl text-white tracking-wide truncate"
            >
              {food.name}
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
        <div className="p-4 sm:p-5 space-y-4 font-heading flex-1 min-h-0 overflow-y-auto">
          {/* Card trình diễn món ăn */}
          <div className="rounded-2xl bg-gradient-to-b from-amber-50/90 to-yellow-50/50 border-2 border-amber-200/70 p-4 flex flex-col items-center text-center">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white border-2 border-amber-200 shadow-sm flex items-center justify-center p-3 mb-3 overflow-hidden">
              <Image
                src={getItemSpriteUrl(food.filename)}
                alt={food.name}
                fill
                sizes="(max-width: 640px) 96px, 112px"
                unoptimized
                className="object-contain p-2 drop-shadow-[0_4px_8px_rgba(0,0,0,0.15)] select-none pointer-events-none"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/95 text-amber-900 border border-amber-300/90 text-xs sm:text-sm font-black shadow-2xs mb-2">
              <Zap className="w-4 h-4 text-amber-600 fill-amber-500" />
              <span>Tăng +{food.expGain} EXP cho Thú cưng</span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-sm">
              {food.description}
            </p>
          </div>

          {/* Dòng tóm tắt giá & số dư xu */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-slate-600 font-bold">Giá bán:</span>
            <span className="font-black text-amber-600 inline-flex items-center gap-1">
              <Image
                src={WHEEL_ASSETS.COIN}
                alt="Xu"
                width={16}
                height={16}
                unoptimized
                style={{ height: "auto" }}
                className="w-4 h-4 object-contain inline-block"
              />
              {food.priceCoins.toLocaleString("vi-VN")} xu
            </span>
          </div>

          {!canAfford && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-center text-xs text-amber-800 font-bold">
              Bé còn thiếu{" "}
              {(food.priceCoins - currentCoins).toLocaleString("vi-VN")} xu nữa
              để mua món thực phẩm này!
            </div>
          )}
        </div>

        {/* Footer hành động */}
        <div className="p-4 sm:p-5 pt-2 flex items-center justify-end gap-2.5 bg-white flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            Đóng
          </button>

          <Button3D
            variant={canAfford ? "yellow" : "slate"}
            size="md"
            disabled={isPurchasing}
            loading={isPurchasing}
            onClick={() => onConfirmPurchase(food)}
            className="h-10 px-5 gap-1.5 text-xs sm:text-sm flex-1 sm:flex-initial"
          >
            <Image
              src={WHEEL_ASSETS.COIN}
              alt="Xu"
              width={18}
              height={18}
              unoptimized
              style={{ height: "auto" }}
              className="w-4.5 h-4.5 object-contain"
            />
            <span>
              {isPurchasing
                ? "Đang mua..."
                : `Mua ngay (${food.priceCoins.toLocaleString("vi-VN")} xu)`}
            </span>
          </Button3D>
        </div>
        </>
      )}
    </Modal>
  );
}
