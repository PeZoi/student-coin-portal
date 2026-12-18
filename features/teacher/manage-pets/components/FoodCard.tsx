"use client";

import { memo } from "react";
import Image from "next/image";
import { Flame, Pencil, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { getItemSpriteUrl } from "@/constants";
import { cn } from "@/lib/utils";
import { FOOD_COLOR_THEME_META, FOOD_SIZE_META } from "../constants/petUiMeta";
import { ManagedFoodItem } from "../types";
import { InlinePriceEditor } from "./InlinePriceEditor";

interface FoodCardProps {
  food: ManagedFoodItem;
  canManage: boolean;
  isBusy: boolean;
  onEditFood: (food: ManagedFoodItem) => void;
  onDeleteFood: (food: ManagedFoodItem) => void;
  onQuickUpdatePrice: (foodId: string, newPrice: number) => Promise<boolean>;
  onToggleActive: (food: ManagedFoodItem) => void;
}

export const FoodCard = memo(function FoodCard({
  food,
  canManage,
  isBusy,
  onEditFood,
  onDeleteFood,
  onQuickUpdatePrice,
  onToggleActive,
}: FoodCardProps) {
  const themeMeta =
    FOOD_COLOR_THEME_META[food.colorTheme] ?? FOOD_COLOR_THEME_META.amber;
  const sizeMeta = FOOD_SIZE_META[food.size] ?? FOOD_SIZE_META.small;
  const salesCount = food.salesCount ?? 0;
  const expPer10Coins =
    food.priceCoins > 0
      ? ((food.expGain / food.priceCoins) * 10).toFixed(1)
      : "0";

  return (
    <article
      className={cn(
        "rounded-2xl border shadow-2xs overflow-hidden flex flex-col justify-between transition-all duration-200",
        food.isActive
          ? "bg-white border-[#E2E8F0] hover:border-slate-300"
          : "bg-slate-200/90 border-slate-300 text-slate-500 shadow-none"
      )}
    >
      <div>
        <div
          className={cn(
            "p-5 border-b transition-colors",
            food.isActive
              ? cn("bg-linear-to-b border-slate-100", themeMeta.stageBg)
              : "bg-slate-300/60 border-slate-300/80"
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={cn(
                  "relative w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 shadow-2xs overflow-hidden p-1.5 transition-colors",
                  food.isActive
                    ? cn(themeMeta.avatarBg, themeMeta.avatarBorder)
                    : "bg-slate-300 border-slate-400/80"
                )}
              >
                <Image
                  src={getItemSpriteUrl(food.filename)}
                  alt={food.name}
                  fill
                  sizes="56px"
                  unoptimized
                  className={cn(
                    "object-contain p-1 select-none pointer-events-none drop-shadow-xs transition-all",
                    !food.isActive && "grayscale-[35%] opacity-70"
                  )}
                />
              </div>

              <div className="min-w-0">
                <span
                  className={cn(
                    "inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border mb-1",
                    food.isActive
                      ? sizeMeta.badgeClass
                      : "bg-slate-200 text-slate-600 border-slate-300"
                  )}
                >
                  Cỡ {sizeMeta.label}
                </span>
                <h3
                  className={cn(
                    "text-base font-bold truncate",
                    food.isActive ? "text-[#0F172A]" : "text-slate-700"
                  )}
                >
                  {food.name}
                </h3>
              </div>
            </div>

            {/* Switch Đang bán / Tạm ẩn */}
            <div className="flex items-center gap-2 shrink-0 pt-0.5">
              <span
                className={cn(
                  "text-xs font-bold select-none",
                  food.isActive ? "text-emerald-700" : "text-slate-500"
                )}
              >
                {food.isActive ? "Đang bán" : "Tạm ẩn"}
              </span>
              <Tooltip
                content={
                  food.isActive
                    ? "Nhấn để tạm ẩn thực phẩm khỏi cửa hàng"
                    : "Nhấn để mở bán lại thực phẩm"
                }
                side="top"
              >
                <button
                  type="button"
                  role="switch"
                  aria-checked={food.isActive}
                  disabled={!canManage || isBusy}
                  onClick={() => onToggleActive(food)}
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
                    food.isActive ? "bg-emerald-500" : "bg-slate-400"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                      food.isActive ? "translate-x-4" : "translate-x-0"
                    )}
                  />
                </button>
              </Tooltip>
            </div>
          </div>

          <p
            className={cn(
              "text-xs mt-3 leading-relaxed line-clamp-2",
              food.isActive ? "text-[#475569]" : "text-slate-600"
            )}
          >
            {food.description}
          </p>
        </div>

        {/* Chỉ số EXP & Hiệu suất EXP/Xu */}
        <div
          className={cn(
            "px-5 py-3.5 grid grid-cols-2 gap-2.5 transition-colors",
            food.isActive ? "bg-white" : "bg-slate-200/50"
          )}
        >
          <div
            className={cn(
              "rounded-xl border px-3 py-2 flex items-center gap-2",
              food.isActive
                ? "bg-[#F5F9FF] border-[#CFE1FB]"
                : "bg-slate-100/90 border-slate-300"
            )}
          >
            <Sparkles
              className={cn(
                "w-4 h-4 shrink-0",
                food.isActive ? "text-[#0A62D6]" : "text-slate-500"
              )}
              aria-hidden="true"
            />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Kinh nghiệm
              </p>
              <p
                className={cn(
                  "text-sm font-extrabold tabular-nums",
                  food.isActive ? "text-[#0A62D6]" : "text-slate-700"
                )}
              >
                +{food.expGain.toLocaleString("vi-VN")} EXP
              </p>
            </div>
          </div>

          <div
            className={cn(
              "rounded-xl border px-3 py-2 flex items-center gap-2",
              food.isActive
                ? "bg-amber-50/70 border-amber-200/80"
                : "bg-slate-100/90 border-slate-300"
            )}
          >
            <Flame
              className={cn(
                "w-4 h-4 shrink-0",
                food.isActive ? "text-amber-600" : "text-slate-500"
              )}
              aria-hidden="true"
            />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                Hiệu suất
              </p>
              <p
                className={cn(
                  "text-sm font-extrabold tabular-nums",
                  food.isActive ? "text-amber-700" : "text-slate-700"
                )}
              >
                {expPer10Coins} EXP/10 xu
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Giá xu, Lượt bán & Hành động */}
      <div
        className={cn(
          "px-5 py-3.5 border-t flex items-center justify-between gap-2 flex-wrap transition-colors",
          food.isActive
            ? "bg-slate-50/70 border-slate-100"
            : "bg-slate-300/40 border-slate-300"
        )}
      >
        <InlinePriceEditor
          priceCoins={food.priceCoins}
          disabled={!canManage || isBusy}
          onSavePrice={(newPrice) => onQuickUpdatePrice(food.id, newPrice)}
        />

        <div className="flex items-center gap-1.5 shrink-0">
          <Tooltip
            content={`Đã bán ${salesCount.toLocaleString("vi-VN")} lượt thực phẩm này`}
            side="top"
          >
            <div
              className={cn(
                "inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-bold tabular-nums shrink-0 whitespace-nowrap transition-colors",
                food.isActive
                  ? "bg-white border-slate-200/90 text-slate-600 shadow-2xs"
                  : "bg-slate-100 border-slate-300 text-slate-500"
              )}
            >
              <ShoppingBag
                className="w-3.5 h-3.5 text-slate-400 shrink-0"
                aria-hidden="true"
              />
              <span>{salesCount.toLocaleString("vi-VN")}</span>
            </div>
          </Tooltip>

          {canManage && (
            <>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onEditFood(food)}
                className="h-8 px-3 rounded-lg bg-white border border-slate-200 hover:border-[#0A62D6] hover:text-[#0A62D6] text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chỉnh sửa</span>
              </button>

              <Tooltip
                content={
                  salesCount > 0
                    ? "Xóa mềm & ẩn khỏi cửa hàng (giữ nguyên túi đồ học sinh đã mua)"
                    : "Xóa vĩnh viễn thực phẩm (chưa có học sinh mua)"
                }
                side="top"
              >
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onDeleteFood(food)}
                  aria-label={`Xóa thực phẩm ${food.name}`}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-rose-200/80 bg-rose-50/70 text-rose-600 hover:bg-rose-100 hover:border-rose-300 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </Tooltip>
            </>
          )}
        </div>
      </div>
    </article>
  );
});
