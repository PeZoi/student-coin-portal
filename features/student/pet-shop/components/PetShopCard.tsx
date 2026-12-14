"use client";

import React from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Lock,
  Star,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { getPetStaticSpriteUrl } from "@/constants";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { cn } from "@/lib/utils";
import { PetElement, PetShopItem } from "../types";

interface PetShopCardProps {
  pet: PetShopItem;
  isOwned: boolean;
  canAfford: boolean;
  onSelect: (pet: PetShopItem) => void;
}

const ELEMENT_STYLES: Record<
  PetElement,
  {
    stageBg: string;
    ringColor: string;
    hoverBorder: string;
  }
> = {
  grass: {
    stageBg: "from-emerald-50 via-teal-50/70 to-white",
    ringColor: "bg-emerald-200/45",
    hoverBorder: "hover:border-emerald-300",
  },
  fire: {
    stageBg: "from-orange-50 via-amber-50/70 to-white",
    ringColor: "bg-orange-200/45",
    hoverBorder: "hover:border-orange-300",
  },
  water: {
    stageBg: "from-sky-50 via-blue-50/70 to-white",
    ringColor: "bg-sky-200/50",
    hoverBorder: "hover:border-sky-300",
  },
  electric: {
    stageBg: "from-amber-50 via-yellow-50/70 to-white",
    ringColor: "bg-amber-200/50",
    hoverBorder: "hover:border-amber-300",
  },
  fighting: {
    stageBg: "from-indigo-50 via-violet-50/70 to-white",
    ringColor: "bg-indigo-200/45",
    hoverBorder: "hover:border-indigo-300",
  },
  normal: {
    stageBg: "from-stone-100 via-amber-50/50 to-white",
    ringColor: "bg-stone-200/55",
    hoverBorder: "hover:border-stone-300",
  },
};

export function PetShopCard({
  pet,
  isOwned,
  canAfford,
  onSelect,
}: PetShopCardProps) {
  const elementStyle = ELEMENT_STYLES[pet.element];
  const isThreeStage = pet.evolutionStages === 3;

  return (
    <article
      onClick={() => onSelect(pet)}
      className={cn(
        "group relative flex flex-col rounded-[22px] sm:rounded-[26px] border-2 transition-all duration-200 overflow-hidden cursor-pointer select-none",
        isOwned
          ? "bg-slate-50/95 border-emerald-200/90 shadow-sm hover:shadow-md"
          : cn(
              "bg-white border-white shadow-[0_8px_20px_rgba(0,30,90,0.16)] hover:-translate-y-1 hover:shadow-[0_14px_28px_rgba(0,30,90,0.24)]",
              elementStyle.hoverBorder
            )
      )}
    >
      {/* Sân khấu trưng bày thú cưng */}
      <div
        className={cn(
          "relative w-full pt-6 sm:pt-7 pb-2 px-3 flex flex-col items-center justify-center bg-gradient-to-b overflow-hidden",
          isOwned ? "from-emerald-50/70 via-slate-50 to-slate-50" : elementStyle.stageBg
        )}
      >
        {/* Dấu mộc tròn màu đỏ ĐÃ MUA đặt ở góc trên bên phải, tự thu nhỏ theo kích thước thẻ để không che pet */}
        {isOwned && (
          <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-20 pointer-events-none">
            <div className="relative rotate-12 w-[56px] h-[56px] sm:w-16 sm:h-16 aspect-square shrink-0 rounded-full border-2 border-red-600/90 bg-white/95 flex items-center justify-center shadow-[0_3px_10px_rgba(220,38,38,0.22)]">
              {/* Vòng tròn nét đứt bên trong (giữ cố định tỉ lệ 1:1 tránh méo thành hình bầu dục) */}
              <div className="relative w-[46px] h-[46px] sm:w-[54px] sm:h-[54px] aspect-square shrink-0 rounded-full border border-dashed border-red-500/85 flex items-center justify-center">
                <Star className="absolute top-1 left-1/2 -translate-x-1/2 w-2 h-2 sm:w-2.5 sm:h-2.5 text-red-600 fill-red-600" />
                <div className="w-[60px] sm:w-[70px] shrink-0 border-y-[1.5px] border-red-600/90 bg-white py-[1px] text-center shadow-2xs">
                  <span className="font-heading font-black text-[8.5px] sm:text-[10px] tracking-[0.08em] sm:tracking-[0.11em] text-red-600 uppercase leading-none block whitespace-nowrap">
                    ĐÃ MUA
                  </span>
                </div>
                <Star className="absolute bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 sm:w-2.5 sm:h-2.5 text-red-600 fill-red-600" />
              </div>
            </div>
          </div>
        )}

        {/* Vòng sáng trang trí sau thú cưng (không dùng blur GPU để cuộn danh sách mượt) */}
        <div
          className={cn(
            "absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full opacity-75 pointer-events-none transition-transform duration-300 group-hover:scale-110",
            isOwned ? "bg-emerald-200/35" : elementStyle.ringColor
          )}
        />

        {/* Ảnh sprite tĩnh tối ưu kích thước cho danh sách mượt 60 FPS */}
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 z-10 transition-transform duration-300 group-hover:scale-110">
          <Image
            src={getPetStaticSpriteUrl(pet.spriteId)}
            alt={pet.name}
            fill
            sizes="(max-width: 640px) 110px, 140px"
            className={cn(
              "object-contain",
              isOwned && "opacity-90"
            )}
          />
        </div>
        <div className="w-16 h-2 rounded-full bg-slate-900/10 mt-0.5 pointer-events-none" />
      </div>

      {/* Thông tin & Nút hành động */}
      <div className="flex-1 flex flex-col justify-between p-3 sm:p-3.5 pt-1.5 sm:pt-2">
        <div className="text-center mb-2.5">
          <h3 className="font-heading font-black text-sm sm:text-base lg:text-lg text-slate-800 leading-tight truncate">
            {pet.name}
          </h3>

          {/* Thanh chấm chỉ báo tiến hóa nhỏ gọn */}
          <div className="mt-2 flex items-center justify-center gap-1">
            {pet.evolutions.map((evo, idx) => (
              <React.Fragment key={evo.spriteId}>
                <span
                  className={cn(
                    "w-2 h-2 rounded-full",
                    idx === 0
                      ? isThreeStage
                        ? "bg-purple-500"
                        : "bg-sky-500"
                      : isThreeStage
                      ? "bg-purple-200"
                      : "bg-sky-200"
                  )}
                />
                {idx < pet.evolutions.length - 1 && (
                  <span className="w-3 h-0.5 rounded-full bg-slate-200" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Nút mua / trạng thái đã sở hữu */}
        <div
          className="w-full"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(pet);
          }}
        >
          {isOwned ? (
            <button
              type="button"
              className="w-full h-9 sm:h-10 rounded-full bg-emerald-50 hover:bg-emerald-100/80 border-2 border-emerald-200 text-emerald-700 font-heading font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Đã mua</span>
            </button>
          ) : (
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
                {pet.priceCoins.toLocaleString("vi-VN")} xu
              </span>
            </Button3D>
          )}
        </div>
      </div>
    </article>
  );
}
