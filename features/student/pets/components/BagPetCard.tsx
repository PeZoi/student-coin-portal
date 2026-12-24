"use client";

import React from "react";
import Image from "next/image";
import { Eye, Swords, Utensils } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { getPetStaticSpriteUrl } from "@/constants";
import { PetElement } from "@/features/student/pet-shop/types";
import { cn } from "@/lib/utils";
import { ResolvedOwnedPet } from "../types";

interface BagPetCardProps {
  item: ResolvedOwnedPet;
  isBusy?: boolean;
  onSelect: (petId: string) => void;
  onDeploy: (petId: string) => void;
}

const STAGE_THEME_BY_ELEMENT: Record<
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

export function BagPetCard({
  item,
  isBusy = false,
  onSelect,
  onDeploy,
}: BagPetCardProps) {
  const {
    pet,
    currentStage,
    currentEvolution,
    currentStageExp,
    expNeededForNextStage,
    expPercent,
    isMaxStage,
    isActive,
  } = item;
  const theme = STAGE_THEME_BY_ELEMENT[pet.element];
  const isThreeStage = pet.evolutionStages === 3;

  return (
    <article
      onClick={() => onSelect(pet.id)}
      className={cn(
        "group relative flex flex-col rounded-[22px] sm:rounded-[26px] border-2 bg-white transition-all duration-200 overflow-hidden cursor-pointer select-none shadow-[0_8px_20px_rgba(0,30,90,0.16)] hover:-translate-y-1 hover:shadow-[0_14px_28px_rgba(0,30,90,0.24)]",
        isActive
          ? "border-amber-300 ring-2 ring-amber-200/60"
          : cn("border-white", theme.hoverBorder)
      )}
    >
      {/* Sân khấu trưng bày thú cưng */}
      <div
        className={cn(
          "relative w-full pt-8 sm:pt-9 pb-2 px-3 flex flex-col items-center justify-center bg-gradient-to-b overflow-hidden",
          theme.stageBg
        )}
      >
        {/* Badge cấp tiến hóa góc trên trái */}
        <div className="absolute top-2.5 left-2.5 z-10">
          <span
            className={cn(
              "inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10px] sm:text-xs font-heading font-black shadow-2xs tabular-nums",
              isMaxStage
                ? "bg-gradient-to-b from-emerald-500 to-emerald-600 border-emerald-200 text-white"
                : "bg-gradient-to-b from-[#0080FF] to-[#0058B8] border-sky-200/80 text-white"
            )}
          >
            {isMaxStage ? `Cấp ${currentStage} • MAX` : `Cấp ${currentStage}`}
          </span>
        </div>

        {/* Chấm chỉ báo tiến hóa hiện tại góc trên phải */}
        <div className="absolute top-3 right-2.5 z-10 flex items-center gap-1 bg-white/85 backdrop-blur-xs px-2 py-1 rounded-full border border-slate-200/80 shadow-2xs">
          {pet.evolutions.map((evo) => {
            const isUnlocked = evo.stage <= currentStage;
            return (
              <span
                key={evo.spriteId}
                className={cn(
                  "w-2 h-2 rounded-full transition-colors",
                  isUnlocked
                    ? isThreeStage
                      ? "bg-purple-500"
                      : "bg-sky-500"
                    : "bg-slate-200"
                )}
              />
            );
          })}
        </div>

        {/* Dấu mộc hình chữ nhật XUẤT TRẬN đặt chéo từ trên xuống ở góc phải */}
        {isActive && (
          <div className="absolute top-3 right-1.5 sm:top-3.5 sm:right-2 z-20 pointer-events-none rotate-[22deg]">
            <div className="rounded-md border-[2px] border-red-600/90 bg-white/95 p-[2.5px] shadow-[0_4px_12px_rgba(220,38,38,0.22)]">
              <div className="rounded-[3px] border border-dashed border-red-500/85 px-2 sm:px-2.5 py-0.5 flex items-center justify-center gap-1">
                <Swords className="w-3 h-3 text-red-600 flex-shrink-0" />
                <span className="font-heading font-black text-[10px] sm:text-[11px] tracking-[0.12em] text-red-600 uppercase leading-none whitespace-nowrap">
                  XUẤT TRẬN
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Vòng sáng trang trí sau thú cưng (không dùng blur GPU để cuộn danh sách mượt) */}
        <div
          className={cn(
            "absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full opacity-75 pointer-events-none transition-transform duration-300 group-hover:scale-110",
            theme.ringColor
          )}
        />

        {/* Ảnh sprite tĩnh tối ưu kích thước cho danh sách mượt 60 FPS */}
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 z-10 transition-transform duration-300 group-hover:scale-110">
          <Image
            src={getPetStaticSpriteUrl(currentEvolution.spriteId)}
            alt={currentEvolution.name}
            fill
            sizes="(max-width: 640px) 110px, 140px"
            unoptimized
            className="object-contain"
          />
        </div>
        <div className="w-16 h-2 rounded-full bg-slate-900/10 mt-0.5 pointer-events-none" />
      </div>

      {/* Thông tin & Thanh EXP & Nhóm nút hành động */}
      <div className="flex-1 flex flex-col justify-between p-3 sm:p-3.5 pt-1.5 sm:pt-2">
        <div className="mb-2.5">
          <h3 className="font-heading font-black text-sm sm:text-base lg:text-lg text-slate-800 leading-tight truncate text-center">
            {currentEvolution.name}
          </h3>

          {/* Thanh EXP tiến hóa */}
          <div className="mt-2 space-y-1">
            {isMaxStage || expNeededForNextStage === null ? (
              <>
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-heading font-bold text-emerald-700">
                  <span>Tiến hóa</span>
                  <span>Đã đạt cấp tối đa</span>
                </div>
                <div className="w-full h-2 rounded-full bg-emerald-100 border border-emerald-200 overflow-hidden">
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" />
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-heading font-bold text-slate-500 tabular-nums">
                  <span>EXP tiến hóa</span>
                  <span>
                    {currentStageExp.toLocaleString("vi-VN")}/
                    {expNeededForNextStage.toLocaleString("vi-VN")}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 border border-slate-200/80 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#0095FF] to-[#006ED6] transition-all duration-300"
                    style={{ width: `${expPercent}%` }}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Nhóm nút hành động: Cho ăn / Chi tiết & Xuất trận */}
        <div
          className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-1.5 w-full"
          onClick={(e) => e.stopPropagation()}
        >
          {isMaxStage ? (
            <Button3D
              variant="blue"
              size="sm"
              fullWidth
              onClick={() => onSelect(pet.id)}
              className="h-9 sm:h-10 gap-1 px-2 text-[11px] sm:text-xs whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 flex-shrink-0 stroke-[2.5]" />
              <span>Chi tiết</span>
            </Button3D>
          ) : (
            <Button3D
              variant="yellow"
              size="sm"
              fullWidth
              onClick={() => onSelect(pet.id)}
              className="h-9 sm:h-10 gap-1 px-2 text-[11px] sm:text-xs whitespace-nowrap"
            >
              <Utensils className="w-3.5 h-3.5 flex-shrink-0 stroke-[2.5]" />
              <span>Cho ăn</span>
            </Button3D>
          )}

          {isActive ? (
            <button
              type="button"
              disabled
              className="w-full h-9 sm:h-10 px-2 rounded-full bg-red-50 border-2 border-red-200 text-red-600 font-heading font-black text-[11px] sm:text-xs inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-default"
            >
              <Swords className="w-3.5 h-3.5 flex-shrink-0 stroke-[2.5]" />
              <span>Đã ra trận</span>
            </button>
          ) : (
            <Button3D
              variant="green"
              size="sm"
              fullWidth
              disabled={isBusy}
              onClick={() => onDeploy(pet.id)}
              className="h-9 sm:h-10 gap-1 px-2 text-[11px] sm:text-xs whitespace-nowrap"
            >
              <Swords className="w-3.5 h-3.5 flex-shrink-0 stroke-[2.5]" />
              <span>Xuất trận</span>
            </Button3D>
          )}
        </div>
      </div>
    </article>
  );
}
