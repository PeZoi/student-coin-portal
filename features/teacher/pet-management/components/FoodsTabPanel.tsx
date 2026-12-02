"use client";

import Image from "next/image";
import {
  Flame,
  Pencil,
  Search,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { TeacherSelect, TeacherSelectOption } from "@/components/ui/TeacherSelect";
import { Tooltip } from "@/components/ui/tooltip";
import { getItemSpriteUrl } from "@/constants";
import { cn } from "@/lib/utils";
import { FOOD_COLOR_THEME_META, FOOD_SIZE_META } from "../constants/petUiMeta";
import { FoodSize, ManagedFoodItem } from "../types";
import { InlinePriceEditor } from "./InlinePriceEditor";

interface FoodsTabPanelProps {
  foods: ManagedFoodItem[];
  isAdmin: boolean;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  sizeFilter: "all" | FoodSize;
  onSizeFilterChange: (val: "all" | FoodSize) => void;
  statusFilter: "all" | "active" | "inactive";
  onStatusFilterChange: (val: "all" | "active" | "inactive") => void;
  onEditFood: (food: ManagedFoodItem) => void;
  onQuickUpdatePrice: (foodId: string, newPrice: number) => void;
  onToggleActive: (foodId: string) => void;
}

const SIZE_FILTER_OPTIONS: TeacherSelectOption[] = [
  { label: "Tất cả kích cỡ", value: "all" },
  ...(Object.keys(FOOD_SIZE_META) as FoodSize[]).map((key) => ({
    label: FOOD_SIZE_META[key].label,
    value: key,
  })),
];

const STATUS_FILTER_OPTIONS: TeacherSelectOption[] = [
  { label: "Mọi trạng thái", value: "all" },
  { label: "Đang mở bán", value: "active" },
  { label: "Tạm ẩn", value: "inactive" },
];

export function FoodsTabPanel({
  foods,
  isAdmin,
  searchQuery,
  onSearchChange,
  sizeFilter,
  onSizeFilterChange,
  statusFilter,
  onStatusFilterChange,
  onEditFood,
  onQuickUpdatePrice,
  onToggleActive,
}: FoodsTabPanelProps) {
  return (
    <div className="space-y-5">
      {/* Thanh Tìm kiếm & Lọc */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm theo tên thực phẩm, mô tả, kích cỡ..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:w-[380px] shrink-0">
          <TeacherSelect
            size="sm"
            options={SIZE_FILTER_OPTIONS}
            value={sizeFilter}
            onChange={(val) => onSizeFilterChange(val as "all" | FoodSize)}
          />
          <TeacherSelect
            size="sm"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(val) =>
              onStatusFilterChange(val as "all" | "active" | "inactive")
            }
          />
        </div>
      </div>

      {/* Lưới Card Thực phẩm */}
      {foods.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] py-14 px-6 text-center shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <UtensilsCrossed className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-[#0F172A]">
            Không tìm thấy thực phẩm phù hợp
          </p>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            Thử thay đổi từ khóa tìm kiếm hoặc kích cỡ thực phẩm.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {foods.map((food) => {
            const themeMeta = FOOD_COLOR_THEME_META[food.colorTheme];
            const sizeMeta = FOOD_SIZE_META[food.size];
            const salesCount = food.salesCount ?? 0;
            const expPer10Coins =
              food.priceCoins > 0
                ? ((food.expGain / food.priceCoins) * 10).toFixed(1)
                : "0";

            return (
              <article
                key={food.id}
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
                        {/* Container ảnh sprite chuẩn tỷ lệ, không bị tràn (overflow-hidden) */}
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
                            Cỡ {food.sizeLabel}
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
                            onClick={() => onToggleActive(food.id)}
                            className={cn(
                              "relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none cursor-pointer",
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
                    onSavePrice={(newPrice) =>
                      onQuickUpdatePrice(food.id, newPrice)
                    }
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

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onEditFood(food)}
                        className="h-8 px-3 rounded-lg bg-white border border-slate-200 hover:border-[#0A62D6] hover:text-[#0A62D6] text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Chỉnh sửa</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
