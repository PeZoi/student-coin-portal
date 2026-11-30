"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { Save, UtensilsCrossed, X } from "lucide-react";
import { TeacherSelect, TeacherSelectOption } from "@/components/ui/TeacherSelect";
import { getItemSpriteUrl } from "@/features/student/pet-shop/data/mockFoodData";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  cn,
  formatNumberInput,
  onlyNumberKeyDown,
  parseFormattedNumber,
} from "@/lib/utils";
import {
  FOOD_COLOR_THEME_META,
  FOOD_FILENAME_PRESETS,
  FOOD_SIZE_META,
} from "../constants/mockData";
import {
  FoodColorTheme,
  FoodSize,
  ManagedFoodFormInput,
  ManagedFoodItem,
} from "../types";

interface FoodFormModalProps {
  isOpen: boolean;
  initialData: ManagedFoodItem | null;
  onClose: () => void;
  onSubmit: (data: ManagedFoodFormInput, editingId?: string) => void;
}

const SIZE_OPTIONS: TeacherSelectOption[] = (
  Object.keys(FOOD_SIZE_META) as FoodSize[]
).map((key) => ({
  value: key,
  label: FOOD_SIZE_META[key].label,
}));

/**
 * Modal Thêm mới / Chỉnh sửa Thực phẩm nuôi thú (chỉ dành cho Admin)
 * - Cho phép chọn hoặc nhập tên file sprite Dream World và xem trước hình ảnh trực tiếp
 */
export function FoodFormModal({
  isOpen,
  initialData,
  onClose,
  onSubmit,
}: FoodFormModalProps) {
  useBodyScrollLock(isOpen);

  const isEditing = Boolean(initialData);

  const [name, setName] = useState(initialData?.name ?? "");
  const [filename, setFilename] = useState(
    initialData?.filename ?? "oran-berry.png"
  );
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [size, setSize] = useState<FoodSize>(initialData?.size ?? "small");
  const [colorTheme, setColorTheme] = useState<FoodColorTheme>(
    initialData?.colorTheme ?? "amber"
  );
  const [priceCoins, setPriceCoins] = useState(initialData?.priceCoins ?? 40);
  const [expGain, setExpGain] = useState(initialData?.expGain ?? 60);
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const themeMeta = FOOD_COLOR_THEME_META[colorTheme];
  const sizeMeta = FOOD_SIZE_META[size];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError("Vui lòng nhập tên thực phẩm.");
      return;
    }
    if (!filename.trim()) {
      setFormError("Vui lòng chọn hoặc nhập tên file ảnh sprite.");
      return;
    }
    if (expGain <= 0) {
      setFormError("Điểm kinh nghiệm (+EXP) phải lớn hơn 0.");
      return;
    }

    onSubmit(
      {
        name: name.trim(),
        filename: filename.trim(),
        size,
        sizeLabel: sizeMeta.label,
        expGain,
        priceCoins,
        description:
          description.trim() ||
          "Thực phẩm bổ dưỡng giúp thú cưng mau lớn và nhanh tiến hóa.",
        colorTheme,
        isActive,
      },
      initialData?.id
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="food-form-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white rounded-2xl border border-[#E2E8F0] shadow-xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
              <UtensilsCrossed className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="food-form-modal-title"
                className="text-base font-bold text-[#0F172A]"
              >
                {isEditing ? "Chỉnh sửa thực phẩm" : "Thêm thực phẩm mới"}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Thiết lập ảnh sprite Dream World, kích cỡ, giá bán xu và lượng EXP.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
            {formError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {formError}
              </div>
            )}

            {/* Chọn Sprite nhanh & Preview */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80">
              <div
                className={cn(
                  "relative w-20 h-20 rounded-2xl border flex items-center justify-center shrink-0 overflow-hidden p-2",
                  themeMeta.avatarBg,
                  themeMeta.avatarBorder
                )}
              >
                <Image
                  src={getItemSpriteUrl(filename || "oran-berry.png")}
                  alt={name || "Food preview"}
                  fill
                  sizes="80px"
                  unoptimized
                  className="object-contain p-1 drop-shadow-xs select-none pointer-events-none"
                />
              </div>

              <div className="flex-1 w-full space-y-2.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Chọn nhanh biểu tượng thực phẩm (Dream World)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FOOD_FILENAME_PRESETS.map((preset) => (
                    <button
                      key={preset.filename}
                      type="button"
                      title={preset.label}
                      onClick={() => setFilename(preset.filename)}
                      className={cn(
                        "relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer bg-white overflow-hidden p-1 shrink-0",
                        filename === preset.filename
                          ? "border-[#0A62D6] ring-2 ring-[#0A62D6]/20 bg-blue-50/30"
                          : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                      )}
                    >
                      <Image
                        src={getItemSpriteUrl(preset.filename)}
                        alt={preset.label}
                        fill
                        sizes="36px"
                        unoptimized
                        className="object-contain p-0.5 select-none pointer-events-none"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Tên & Kích cỡ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="food-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Tên thực phẩm <span className="text-rose-500">*</span>
                </label>
                <input
                  id="food-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Ví dụ: Quả Mọng Oran"
                  className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
                />
              </div>

              <div>
                <TeacherSelect
                  label="Kích cỡ"
                  size="sm"
                  options={SIZE_OPTIONS}
                  value={size}
                  onChange={(val) => setSize(val as FoodSize)}
                />
              </div>
            </div>

            {/* Tông màu & Tên file sprite */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tông màu thẻ
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(FOOD_COLOR_THEME_META) as FoodColorTheme[]).map(
                    (colorKey) => {
                      const preset = FOOD_COLOR_THEME_META[colorKey];
                      return (
                        <button
                          key={colorKey}
                          type="button"
                          onClick={() => setColorTheme(colorKey)}
                          className={cn(
                            "h-8 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer",
                            colorTheme === colorKey
                              ? "border-[#0A62D6] bg-[#F5F9FF] text-[#0A62D6]"
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          )}
                        >
                          <span
                            className={cn(
                              "w-2.5 h-2.5 rounded-full",
                              preset.swatchClass
                            )}
                          />
                          <span>{preset.label}</span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="food-filename"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Tên file ảnh sprite
                </label>
                <input
                  id="food-filename"
                  type="text"
                  value={filename}
                  onChange={(e) => {
                    setFilename(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="oran-berry.png"
                  className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-mono text-[#0F172A] focus:outline-none focus:border-[#0A62D6]"
                />
              </div>
            </div>

            {/* Giá xu & EXP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="food-price"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Giá bán (Xu)
                </label>
                <div className="relative">
                  <input
                    id="food-price"
                    type="text"
                    inputMode="numeric"
                    onKeyDown={onlyNumberKeyDown}
                    value={formatNumberInput(priceCoins)}
                    onChange={(e) =>
                      setPriceCoins(parseFormattedNumber(e.target.value))
                    }
                    className="w-full h-10 pl-3.5 pr-10 rounded-xl bg-white border border-slate-200 text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0A62D6]"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-amber-600 pointer-events-none">
                    xu
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="food-exp"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Điểm kinh nghiệm (+EXP)
                </label>
                <div className="relative">
                  <input
                    id="food-exp"
                    type="text"
                    inputMode="numeric"
                    onKeyDown={onlyNumberKeyDown}
                    value={formatNumberInput(expGain)}
                    onChange={(e) => {
                      setExpGain(parseFormattedNumber(e.target.value));
                      setFormError(null);
                    }}
                    className="w-full h-10 pl-3.5 pr-12 rounded-xl bg-white border border-slate-200 text-sm font-bold text-[#0A62D6] tabular-nums focus:outline-none focus:border-[#0A62D6]"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#0A62D6] pointer-events-none">
                    EXP
                  </span>
                </div>
              </div>
            </div>

            {/* Mô tả */}
            <div>
              <label
                htmlFor="food-desc"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Mô tả ngắn
              </label>
              <textarea
                id="food-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả công dụng hoặc hương vị của món ăn..."
                className="w-full p-3 rounded-xl bg-white border border-slate-200 text-sm text-[#0F172A] focus:outline-none focus:border-[#0A62D6] resize-none"
              />
            </div>

            {/* Trạng thái mở bán */}
            <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <div>
                <p className="text-sm font-bold text-[#0F172A]">
                  Mở bán trong Cửa hàng
                </p>
                <p className="text-xs text-[#64748B]">
                  Cho phép học sinh mua món ăn này để chăm sóc thú cưng.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((prev) => !prev)}
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
                  isActive ? "bg-[#0A62D6]" : "bg-slate-200"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200",
                    isActive ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{isEditing ? "Lưu thay đổi" : "Thêm thực phẩm"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
