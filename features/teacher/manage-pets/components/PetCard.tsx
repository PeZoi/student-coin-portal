"use client";

import React, { memo } from "react";
import Image from "next/image";
import { ArrowRight, Trash2, Users } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { getPetSpriteUrl, PET_ELEMENT_OPTIONS } from "@/constants";
import { cn } from "@/lib/utils";
import { PET_THEME_STYLES } from "../constants/petUiMeta";
import { ManagedPetItem } from "../types";
import { InlinePriceEditor } from "./InlinePriceEditor";

const ELEMENT_LABEL_MAP = Object.fromEntries(
  PET_ELEMENT_OPTIONS.map((opt) => [opt.value, opt.label])
) as Record<string, string>;

interface PetCardProps {
  pet: ManagedPetItem;
  canManage: boolean;
  isBusy: boolean;
  onEditPet: (pet: ManagedPetItem) => void;
  onDeletePet: (pet: ManagedPetItem) => void;
  onQuickUpdatePrice: (petId: string, newPrice: number) => Promise<boolean>;
  onToggleActive: (pet: ManagedPetItem) => void;
}

export const PetCard = memo(function PetCard({
  pet,
  canManage,
  isBusy,
  onEditPet,
  onDeletePet,
  onQuickUpdatePrice,
  onToggleActive,
}: PetCardProps) {
  const petTheme = PET_THEME_STYLES[pet.element] ?? PET_THEME_STYLES.water;
  const ownersCount = pet.ownersCount ?? 0;
  const elementLabel = ELEMENT_LABEL_MAP[pet.element] ?? pet.element;

  return (
    <article
      className={cn(
        "rounded-2xl border shadow-2xs overflow-hidden flex flex-col justify-between transition-all duration-200",
        pet.isActive
          ? "bg-white border-[#E2E8F0] hover:border-slate-300"
          : "bg-slate-200/90 border-slate-300 text-slate-500 shadow-none"
      )}
    >
      <div>
        {/* Header Card kèm Sprite Pokémon & Theme màu sân khấu */}
        <div
          className={cn(
            "p-5 border-b transition-colors",
            pet.isActive
              ? cn("bg-linear-to-b border-slate-100", petTheme.stageBg)
              : "bg-slate-300/60 border-slate-300/80"
          )}
        >
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            {/* Avatar Pokémon - Click để mở popup chỉnh sửa */}
            <Tooltip
              content="Nhấn vào ảnh để chỉnh sửa thú cưng"
              disabled={!canManage}
              side="top"
            >
              <div
                onClick={() => canManage && onEditPet(pet)}
                className={cn(
                  "relative w-16 h-16 rounded-2xl border flex items-center justify-center shrink-0 shadow-2xs overflow-hidden transition-all",
                  canManage &&
                    "cursor-pointer hover:scale-105 active:scale-95 hover:ring-2 hover:ring-[#0A62D6]/30",
                  pet.isActive
                    ? "bg-white/90 border-slate-200/80"
                    : "bg-slate-300 border-slate-400/80"
                )}
              >
                {pet.isActive && (
                  <div
                    className={cn(
                      "absolute w-12 h-12 rounded-full blur-sm pointer-events-none",
                      petTheme.ringColor
                    )}
                  />
                )}
                <Image
                  src={getPetSpriteUrl(pet.spriteId)}
                  alt={pet.name}
                  width={56}
                  height={56}
                  unoptimized
                  className={cn(
                    "relative z-10 w-14 h-14 object-contain select-none pointer-events-none drop-shadow-xs transition-all",
                    !pet.isActive && "grayscale-[35%] opacity-70"
                  )}
                />
              </div>
            </Tooltip>

            {/* Tên, Nguyên tố, Switch & Giá xu */}
            <div className="min-w-0 flex-1">
              <div className="flex justify-between items-center gap-2">
                <div className="min-w-0 flex items-center gap-1.5">
                  <Tooltip
                    content="Nhấn vào tên để chỉnh sửa thú cưng"
                    disabled={!canManage}
                    side="top"
                  >
                    <div
                      onClick={() => canManage && onEditPet(pet)}
                      className={cn(
                        "group/pet-title min-w-0",
                        canManage && "cursor-pointer"
                      )}
                    >
                      <h3
                        className={cn(
                          "text-base sm:text-lg font-bold tracking-tight truncate transition-colors",
                          pet.isActive
                            ? "text-[#0F172A] group-hover/pet-title:text-[#0A62D6]"
                            : "text-slate-700"
                        )}
                      >
                        {pet.name}
                      </h3>
                    </div>
                  </Tooltip>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-md text-[10px] font-bold border shrink-0",
                      pet.isActive
                        ? "bg-white/80 border-slate-200 text-slate-600"
                        : "bg-slate-200/80 border-slate-300 text-slate-500"
                    )}
                  >
                    {elementLabel}
                  </span>
                </div>

                {/* Switch Đang bán / Tạm ẩn */}
                <div className="flex items-center gap-2 shrink-0 pt-0.5">
                  <span
                    className={cn(
                      "text-xs font-bold select-none",
                      pet.isActive ? "text-emerald-700" : "text-slate-500"
                    )}
                  >
                    {pet.isActive ? "Đang bán" : "Tạm ẩn"}
                  </span>
                  <Tooltip
                    content={
                      pet.isActive
                        ? "Nhấn để tạm ẩn thú cưng khỏi cửa hàng"
                        : "Nhấn để mở bán lại thú cưng"
                    }
                    side="top"
                  >
                    <button
                      type="button"
                      role="switch"
                      aria-checked={pet.isActive}
                      disabled={!canManage || isBusy}
                      onClick={() => onToggleActive(pet)}
                      className={cn(
                        "relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
                        pet.isActive ? "bg-emerald-500" : "bg-slate-400"
                      )}
                    >
                      <span
                        className={cn(
                          "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                          pet.isActive ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </Tooltip>
                </div>
              </div>

              {/* Giá mở bán xu & Số người sở hữu + Nút xóa */}
              <div
                className="mt-1.5 flex justify-between items-center gap-1.5 flex-nowrap"
                onClick={(e) => e.stopPropagation()}
              >
                <InlinePriceEditor
                  priceCoins={pet.priceCoins}
                  disabled={!canManage || isBusy}
                  onSavePrice={(newPrice) =>
                    onQuickUpdatePrice(pet.id, newPrice)
                  }
                />

                <div className="flex items-center gap-1.5 shrink-0">
                  <Tooltip
                    content={`Hiện có ${ownersCount} người đang sở hữu thú cưng này`}
                    side="top"
                  >
                    <div
                      className={cn(
                        "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border text-xs font-bold tabular-nums shrink-0 whitespace-nowrap transition-colors",
                        pet.isActive
                          ? "bg-slate-50 border-slate-200/80 text-slate-600"
                          : "bg-slate-100 border-slate-300 text-slate-500"
                      )}
                    >
                      <Users
                        className="w-3.5 h-3.5 text-slate-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{ownersCount}</span>
                    </div>
                  </Tooltip>

                  {canManage && (
                    <Tooltip
                      content={
                        ownersCount > 0
                          ? "Xóa mềm & ẩn khỏi cửa hàng (giữ nguyên dữ liệu học sinh đã mua)"
                          : "Xóa vĩnh viễn thú cưng (chưa có học sinh mua)"
                      }
                      side="top"
                    >
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDeletePet(pet)}
                        aria-label={`Xóa thú cưng ${pet.name}`}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-rose-200/80 bg-rose-50/70 text-rose-600 hover:bg-rose-100 hover:border-rose-300 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </Tooltip>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Lộ trình các cấp tiến hóa */}
        <div
          className={cn(
            "px-5 py-3.5 transition-colors",
            pet.isActive ? "bg-white" : "bg-slate-200/50"
          )}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Lộ trình tiến hóa ({pet.evolutionStages} cấp)
          </p>
          <div className="flex items-center gap-1.5 flex-wrap">
            {pet.evolutions.map((evo, idx) => (
              <React.Fragment key={`${pet.id}-evo-${evo.stage}`}>
                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border",
                    pet.isActive
                      ? "bg-slate-50 border-slate-200/80"
                      : "bg-slate-100/90 border-slate-300"
                  )}
                >
                  <Image
                    src={getPetSpriteUrl(evo.spriteId)}
                    alt={evo.name}
                    width={24}
                    height={24}
                    unoptimized
                    className={cn(
                      "w-6 h-6 object-contain shrink-0",
                      !pet.isActive && "grayscale-[35%] opacity-70"
                    )}
                  />
                  <span className="text-[11px] font-semibold text-slate-700">
                    <span
                      className={cn(
                        "font-extrabold mr-1",
                        pet.isActive ? "text-[#0A62D6]" : "text-slate-600"
                      )}
                    >
                      Lv.{evo.stage}
                    </span>
                    <span className="truncate max-w-[90px]">{evo.name}</span>
                  </span>
                </div>
                {idx < pet.evolutions.length - 1 && (
                  <ArrowRight
                    className="w-3 h-3 text-slate-300 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
});
