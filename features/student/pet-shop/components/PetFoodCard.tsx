"use client";

import React from "react";
import Image from "next/image";
import { Lock, Sparkles, Zap } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { cn } from "@/lib/utils";
import { getItemSpriteUrl } from "../data/mockFoodData";
import { FoodSize, PetFoodItem } from "../types";

interface PetFoodCardProps {
  food: PetFoodItem;
  canAfford: boolean;
  onSelect: (food: PetFoodItem) => void;
}

const SIZE_BADGES: Record<
  FoodSize,
  {
    bg: string;
    text: string;
    border: string;
    label: string;
  }
> = {
  small: {
    bg: "bg-emerald-100",
    text: "text-emerald-800",
    border: "border-emerald-200",
    label: "Cỡ Nhỏ",
  },
  medium: {
    bg: "bg-sky-100",
    text: "text-sky-800",
    border: "border-sky-200",
    label: "Cỡ Vừa",
  },
  large: {
    bg: "bg-amber-100",
    text: "text-amber-800",
    border: "border-amber-200",
    label: "Cỡ Lớn",
  },
  special: {
    bg: "bg-purple-100",
    text: "text-purple-800",
    border: "border-purple-200",
    label: "Đặc Biệt",
  },
};

const THEME_STYLES: Record<
  PetFoodItem["colorTheme"],
  {
    stageBg: string;
    ringColor: string;
    hoverBorder: string;
  }
> = {
  amber: {
    stageBg: "from-amber-50 via-yellow-50/70 to-white",
    ringColor: "bg-amber-200/50",
    hoverBorder: "hover:border-amber-300",
  },
  emerald: {
    stageBg: "from-emerald-50 via-teal-50/70 to-white",
    ringColor: "bg-emerald-200/45",
    hoverBorder: "hover:border-emerald-300",
  },
  sky: {
    stageBg: "from-sky-50 via-blue-50/70 to-white",
    ringColor: "bg-sky-200/50",
    hoverBorder: "hover:border-sky-300",
  },
  purple: {
    stageBg: "from-purple-50 via-fuchsia-50/70 to-white",
    ringColor: "bg-purple-200/50",
    hoverBorder: "hover:border-purple-300",
  },
  rose: {
    stageBg: "from-rose-50 via-pink-50/70 to-white",
    ringColor: "bg-rose-200/50",
    hoverBorder: "hover:border-rose-300",
  },
};

export function PetFoodCard({ food, canAfford, onSelect }: PetFoodCardProps) {
  const sizeBadge = SIZE_BADGES[food.size];
  const theme = THEME_STYLES[food.colorTheme];

  return (
    <article
      onClick={() => onSelect(food)}
      className={cn(
        "group relative flex flex-col rounded-[22px] sm:rounded-[26px] border-2 bg-white transition-all duration-200 overflow-hidden cursor-pointer select-none shadow-[0_8px_20px_rgba(0,30,90,0.16)] hover:-translate-y-1 hover:shadow-[0_14px_28px_rgba(0,30,90,0.24)]",
        theme.hoverBorder
      )}
    >
      {/* Sân khấu trưng bày vật phẩm */}
      <div
        className={cn(
          "relative w-full pt-8 sm:pt-9 pb-2 px-3 flex flex-col items-center justify-center bg-gradient-to-b overflow-hidden",
          theme.stageBg
        )}
      >
        {/* Badge kích cỡ ở góc trên trái */}
        <div className="absolute top-2.5 left-2.5 z-10">
          <span
            className={cn(
              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-heading font-extrabold border",
              sizeBadge.bg,
              sizeBadge.text,
              sizeBadge.border
            )}
          >
            <span>{sizeBadge.label}</span>
          </span>
        </div>

        {/* Badge EXP tăng trưởng ở góc trên phải */}
        <div className="absolute top-2.5 right-2.5 z-10">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-heading font-black bg-amber-100/95 text-amber-900 border border-amber-300/90 shadow-2xs">
            <Zap className="w-3 h-3 flex-shrink-0 text-amber-600 fill-amber-500" />
            <span>+{food.expGain} EXP</span>
          </span>
        </div>

        {/* Vòng sáng trang trí sau món ăn */}
        <div
          className={cn(
            "absolute w-20 h-20 sm:w-24 sm:h-24 rounded-full blur-md pointer-events-none transition-transform duration-300 group-hover:scale-110",
            theme.ringColor
          )}
        />

        {/* Ảnh sprite Dream World từ PokeAPI với kích thước vừa vặn, chuẩn tỷ lệ */}
        <div className="relative w-20 h-20 sm:w-22 sm:h-22 z-10 transition-transform duration-300 group-hover:scale-110 flex items-center justify-center p-1.5">
          <Image
            src={getItemSpriteUrl(food.filename)}
            alt={food.name}
            fill
            sizes="(max-width: 640px) 80px, 88px"
            unoptimized
            className="object-contain drop-shadow-[0_4px_8px_rgba(15,23,42,0.18)] select-none pointer-events-none"
          />
        </div>
      </div>

      {/* Thông tin & Nút mua */}
      <div className="flex-1 flex flex-col justify-between p-3 sm:p-3.5 pt-1.5 sm:pt-2">
        <div className="text-center mb-2.5">
          <h3 className="font-heading font-black text-sm sm:text-base text-slate-800 leading-tight truncate">
            {food.name}
          </h3>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {food.description}
          </p>
        </div>

        {/* Nút mua xu */}
        <div
          className="w-full"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(food);
          }}
        >
          <Button3D
            variant={canAfford ? "yellow" : "slate"}
            size="sm"
            fullWidth
            className={cn(
              "h-9 sm:h-10 gap-1.5 text-xs sm:text-sm",
              !canAfford && "border border-slate-200 text-slate-600"
            )}
          >
            {!canAfford && <Lock className="w-3.5 h-3.5 flex-shrink-0" />}
            <Image
              src={WHEEL_ASSETS.COIN}
              alt="Xu"
              width={18}
              height={18}
              unoptimized
              style={{ height: "auto" }}
              className="w-4 h-4 sm:w-4.5 sm:h-4.5 object-contain flex-shrink-0"
            />
            <span className="tabular-nums">
              {food.priceCoins.toLocaleString("vi-VN")} xu
            </span>
          </Button3D>
        </div>
      </div>
    </article>
  );
}
