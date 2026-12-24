"use client";

import React, { memo } from "react";
import { ArrowRight, Trash2, Users } from "lucide-react";
import { PetSpriteImage } from "@/components/ui/PetSpriteImage";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { PET_THEME_STYLES } from "../constants/petUiMeta";
import { ManagedPetItem } from "../types";
import { InlinePriceEditor } from "./InlinePriceEditor";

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
            "p-3.5 sm:p-5 border-b transition-colors",
            pet.isActive
              ? cn("bg-linear-to-b border-slate-100", petTheme.stageBg)
              : "bg-slate-300/60 border-slate-300/80"
          )}
        >
          <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
            {/* Avatar Pokémon - Click để mở popup chỉnh sửa */}
            <Tooltip
              content="Nhấn vào ảnh để chỉnh sửa thú cưng"
              disabled={!canManage}
              side="top"
            >
              <div
                onClick={() => canManage && onEditPet(pet)}
                className={cn(
                  "relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border flex items-center justify-center shrink-0 shadow-2xs overflow-hidden transition-all",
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
                <PetSpriteImage
                  spriteId={pet.spriteId}
                  spriteTier={pet.spriteTier ?? pet.evolutions[0]?.spriteTier}
                  alt={pet.name}
                  width={56}
                  height={56}
                  className={cn(
                    "relative z-10 w-12 h-12 sm:w-14 sm:h-14 object-contain select-none pointer-events-none drop-shadow-xs transition-all",
                    !pet.isActive && "grayscale-[35%] opacity-70"
                  )}
                />
              </div>
            </Tooltip>

            {/* Tên, Nguyên tố, Switch & Giá xu */}
            <div className="min-w-0 flex-1">
              <div className="flex justify-between items-start sm:items-center gap-2">
                <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <Tooltip
                    content="Nhấn vào tên để chỉnh sửa thú cưng"
                    disabled={!canManage}
                    side="top"
                    wrapperClassName="min-w-0 max-w-full"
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
                          "text-sm sm:text-lg font-bold tracking-tight truncate transition-colors",
                          pet.isActive
                            ? "text-[#0F172A] group-hover/pet-title:text-[#0A62D6]"
                            : "text-slate-700"
                        )}
                      >
                        {pet.name}
                      </h3>
                    </div>
                  </Tooltip>
                </div>

                {/* Switch Đang bán / Tạm ẩn */}
                <div className="flex items-center gap-2 shrink-0 pt-0.5">
                  <span
                    className={cn(
                      "hidden sm:inline text-xs font-bold select-none whitespace-nowrap",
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
                      aria-label={
                        pet.isActive
                          ? `${pet.name} đang bán, nhấn để tạm ẩn`
                          : `${pet.name} tạm ẩn, nhấn để mở bán lại`
                      }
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
                className="mt-1.5 flex justify-between items-center gap-1.5 flex-wrap sm:flex-nowrap"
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
            "px-3.5 sm:px-5 py-3 sm:py-3.5 transition-colors",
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
                  <PetSpriteImage
                    spriteId={evo.spriteId}
                    spriteTier={evo.spriteTier}
                    alt={evo.name}
                    width={24}
                    height={24}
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
