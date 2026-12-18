"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Info,
  Loader2,
  Save,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import {
  TeacherSelect,
  TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import { Tooltip } from "@/components/ui/tooltip";
import { DEFAULT_FOOD_FORM_VALUES, getItemSpriteUrl } from "@/constants";
import {
  cn,
  formatNumberInput,
  onlyNumberKeyDown,
  parseFormattedNumber,
} from "@/lib/utils";
import {
  FOOD_COLOR_THEME_META,
  FOOD_FILENAME_SUGGESTIONS,
  FOOD_SIZE_META,
} from "../constants/petUiMeta";
import { useFoodForm } from "../hooks/useFoodForm";
import {
  FoodColorTheme,
  FoodSize,
  ManagedFoodFormInput,
  ManagedFoodItem,
} from "../types";

interface FoodFormModalProps {
  isOpen: boolean;
  initialData: ManagedFoodItem | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (data: ManagedFoodFormInput, editingId?: string) => void;
}

const SIZE_OPTIONS: TeacherSelectOption[] = (
  Object.keys(FOOD_SIZE_META) as FoodSize[]
).map((key) => ({
  value: key,
  label: FOOD_SIZE_META[key].label,
}));

const PREVIEW_DEBOUNCE_MS = 300;

/**
 * Modal Thêm mới / Chỉnh sửa Thực phẩm nuôi thú (Admin & Super Teacher)
 */
export function FoodFormModal({
  isOpen,
  initialData,
  isSubmitting = false,
  onClose,
  onSubmit,
}: FoodFormModalProps) {
  const {
    isEditing,
    name,
    setName,
    filename,
    setFilename,
    description,
    setDescription,
    size,
    setSize,
    colorTheme,
    setColorTheme,
    priceCoins,
    setPriceCoins,
    expGain,
    setExpGain,
    isActive,
    setIsActive,
    formError,
    setFormError,
    themeMeta,
    handleSubmit,
  } = useFoodForm({ initialData, onSubmit });

  const [debouncedFilename, setDebouncedFilename] = useState(
    filename || DEFAULT_FOOD_FORM_VALUES.filename
  );
  const [failedFilename, setFailedFilename] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextName = filename.trim() || DEFAULT_FOOD_FORM_VALUES.filename;
      setDebouncedFilename(nextName);
    }, PREVIEW_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [filename]);

  const isPreviewBroken = failedFilename === debouncedFilename;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      closeOnBackdrop={false}
      maxWidth="xl"
      className="rounded-2xl border border-[#E2E8F0] shadow-xl"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
            <UtensilsCrossed className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1.5">
            <h2
              id="food-form-modal-title"
              className="text-base font-bold text-[#0F172A]"
            >
              {isEditing ? "Chỉnh sửa thực phẩm" : "Thêm thực phẩm mới"}
            </h2>
            <Tooltip
              content="Thiết lập ảnh sprite Dream World, kích cỡ, giá bán xu và lượng EXP."
              side="bottom"
              className="max-w-xs whitespace-normal text-left leading-relaxed"
            >
              <Info
                className="w-4 h-4 text-slate-400 hover:text-[#0A62D6] transition-colors cursor-help"
                aria-hidden="true"
              />
            </Tooltip>
          </div>
        </div>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={onClose}
          aria-label="Đóng hộp thoại"
          className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
        <div className="p-6 space-y-5 flex-1 overflow-y-auto">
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
              {isPreviewBroken ? (
                <div className="flex flex-col items-center justify-center text-amber-700 text-center">
                  <AlertCircle className="w-5 h-5 mb-0.5" aria-hidden="true" />
                  <span className="text-[10px] font-bold leading-tight">
                    Ảnh lỗi
                  </span>
                </div>
              ) : (
                <Image
                  src={getItemSpriteUrl(debouncedFilename)}
                  alt={name || "Food preview"}
                  fill
                  sizes="80px"
                  unoptimized
                  onError={() => setFailedFilename(debouncedFilename)}
                  onLoad={() => {
                    if (failedFilename === debouncedFilename) {
                      setFailedFilename(null);
                    }
                  }}
                  className="object-contain p-1 drop-shadow-xs select-none pointer-events-none"
                />
              )}
            </div>

            <div className="flex-1 w-full space-y-2.5">
              <label className="block text-xs font-semibold text-slate-700">
                Chọn nhanh biểu tượng thực phẩm (Dream World)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FOOD_FILENAME_SUGGESTIONS.map((preset) => (
                  <Tooltip
                    key={preset.filename}
                    content={preset.label}
                    side="top"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setFilename(preset.filename);
                        setFailedFilename(null);
                      }}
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
                  </Tooltip>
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
                placeholder={DEFAULT_FOOD_FORM_VALUES.filename}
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
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-bold text-[#0F172A]">
                Mở bán trong Cửa hàng
              </p>
              <Tooltip
                content="Cho phép học sinh mua món ăn này để chăm sóc thú cưng."
                side="top"
                className="max-w-xs whitespace-normal text-left leading-relaxed"
              >
                <Info
                  className="w-3.5 h-3.5 text-slate-400 hover:text-[#0A62D6] transition-colors cursor-help"
                  aria-hidden="true"
                />
              </Tooltip>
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
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-sm font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {isSubmitting
                ? isEditing
                  ? "Đang lưu..."
                  : "Đang tạo..."
                : isEditing
                  ? "Lưu thay đổi"
                  : "Thêm thực phẩm"}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
