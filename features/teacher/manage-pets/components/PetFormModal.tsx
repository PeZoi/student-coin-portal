"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Info,
  Loader2,
  PawPrint,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Tooltip } from "@/components/ui/tooltip";
import {
  DEFAULT_PET_SPRITE_ID,
  getPetSpriteUrl,
  PET_ELEMENT_OPTIONS,
} from "@/constants";
import {
  cn,
  formatNumberInput,
  onlyNumberKeyDown,
  parseFormattedNumber,
} from "@/lib/utils";
import { usePetForm } from "../hooks/usePetForm";
import { ManagedPetFormInput, ManagedPetItem, PetElement } from "../types";

interface PetFormModalProps {
  isOpen: boolean;
  initialData: ManagedPetItem | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (data: ManagedPetFormInput, editingId?: string) => void;
}

const PREVIEW_DEBOUNCE_MS = 300;

/**
 * Modal Thêm mới / Chỉnh sửa Thú cưng Pokémon (Admin & Super Teacher)
 * - Hỗ trợ chọn Nguyên tố (element), nhập Sprite ID mượt (Backspace thoải mái), debounce preview & cảnh báo ảnh lỗi
 */
export function PetFormModal({
  isOpen,
  initialData,
  isSubmitting = false,
  onClose,
  onSubmit,
}: PetFormModalProps) {
  const {
    isEditing,
    canReduceEvolutionStages,
    name,
    setName,
    element,
    setElement,
    evolutionStages,
    setEvolutionStages,
    evolutions,
    spriteDrafts,
    updateEvolutionStage,
    updateSpriteDraft,
    priceCoins,
    setPriceCoins,
    isActive,
    setIsActive,
    formError,
    setFormError,
    petTheme,
    primarySpriteId,
    handleSubmit,
  } = usePetForm({ initialData, onSubmit });

  const [debouncedSpriteIds, setDebouncedSpriteIds] = useState<number[]>(() =>
    evolutions.map((evo) => evo.spriteId || DEFAULT_PET_SPRITE_ID)
  );
  const [failedSpriteIds, setFailedSpriteIds] = useState<ReadonlySet<number>>(
    () => new Set()
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSpriteIds(
        evolutions.map((evo) =>
          evo.spriteId > 0 ? evo.spriteId : DEFAULT_PET_SPRITE_ID
        )
      );
    }, PREVIEW_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [evolutions]);

  const previewPrimaryId = debouncedSpriteIds[0] || primarySpriteId;

  const markSpriteFailed = (spriteId: number) => {
    setFailedSpriteIds((prev) => {
      if (prev.has(spriteId)) return prev;
      const next = new Set(prev);
      next.add(spriteId);
      return next;
    });
  };

  const clearSpriteFailed = (spriteId: number) => {
    setFailedSpriteIds((prev) => {
      if (!prev.has(spriteId)) return prev;
      const next = new Set(prev);
      next.delete(spriteId);
      return next;
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      closeOnBackdrop={false}
      maxWidth="2xl"
      className="rounded-2xl border border-[#E2E8F0] shadow-xl"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <PawPrint className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1.5">
            <h2
              id="pet-form-modal-title"
              className="text-base font-bold text-[#0F172A]"
            >
              {isEditing ? "Chỉnh sửa thú cưng" : "Thêm thú cưng mới"}
            </h2>
            <Tooltip
              content="Cấu hình sprite Pokémon, nguyên tố, giá mở bán xu và lộ trình 2 hoặc 3 Level."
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

          {/* Preview & Tên + Giá bán + Nguyên tố */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80">
            <div
              className={cn(
                "relative w-24 h-24 rounded-2xl border border-slate-200 bg-linear-to-b flex items-center justify-center shrink-0 overflow-hidden shadow-2xs",
                petTheme.stageBg
              )}
            >
              <div
                className={cn(
                  "absolute w-16 h-16 rounded-full blur-md pointer-events-none",
                  petTheme.ringColor
                )}
              />
              {failedSpriteIds.has(previewPrimaryId) ? (
                <div className="relative z-10 flex flex-col items-center justify-center text-amber-600 px-1 text-center">
                  <AlertCircle className="w-6 h-6 mb-0.5" aria-hidden="true" />
                  <span className="text-[10px] font-bold leading-tight">
                    Không tìm thấy ảnh
                  </span>
                </div>
              ) : (
                <Image
                  src={getPetSpriteUrl(previewPrimaryId)}
                  alt={name || "Pet preview"}
                  width={80}
                  height={80}
                  unoptimized
                  onError={() => markSpriteFailed(previewPrimaryId)}
                  onLoad={() => clearSpriteFailed(previewPrimaryId)}
                  className="relative z-10 w-20 h-20 object-contain drop-shadow-xs"
                />
              )}
            </div>

            <div className="flex-1 w-full space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pet-name"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Tên thú cưng (Cấp 1) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="pet-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setName(val);
                      updateEvolutionStage(0, { name: val });
                      setFormError(null);
                    }}
                    placeholder="Ví dụ: Pikachu"
                    className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-[#0F172A] focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pet-price"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Giá mở bán (Xu)
                  </label>
                  <div className="relative">
                    <input
                      id="pet-price"
                      type="text"
                      inputMode="numeric"
                      onKeyDown={onlyNumberKeyDown}
                      value={formatNumberInput(priceCoins)}
                      onChange={(e) =>
                        setPriceCoins(parseFormattedNumber(e.target.value))
                      }
                      className="w-full h-10 pl-3.5 pr-11 rounded-xl bg-white border border-slate-200 text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-amber-600 pointer-events-none">
                      xu
                    </span>
                  </div>
                </div>
              </div>

              {/* Chọn Nguyên tố (Element) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Hệ nguyên tố (màu sân khấu)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PET_ELEMENT_OPTIONS.map((opt) => {
                    const isSelected = element === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setElement(opt.value as PetElement)}
                        className={cn(
                          "h-8 px-2.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer",
                          isSelected
                            ? "border-[#0A62D6] bg-[#F5F9FF] text-[#0A62D6]"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Chọn Hệ 2 Level hoặc 3 Level + Sprite ID & Tên từng dạng */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="w-4 h-4 text-[#0A62D6]"
                  aria-hidden="true"
                />
                <span className="text-xs font-bold text-[#0F172A]">
                  Lộ trình tiến hóa &amp; Sprite ID (PokeAPI)
                </span>
              </div>

              <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 gap-1">
                {([2, 3] as const).map((lv) => {
                  const isLockedDown =
                    lv === 2 && !canReduceEvolutionStages;
                  return (
                    <Tooltip
                      key={lv}
                      content="Không thể giảm xuống 2 Level vì đã có học sinh sở hữu thú cưng này"
                      disabled={!isLockedDown}
                      side="top"
                    >
                      <button
                        type="button"
                        disabled={isLockedDown}
                        onClick={() => setEvolutionStages(lv)}
                        className={cn(
                          "h-7 px-3 rounded-lg text-xs font-bold transition-colors",
                          isLockedDown
                            ? "text-slate-300 cursor-not-allowed"
                            : "cursor-pointer",
                          evolutionStages === lv
                            ? "bg-[#0A62D6] text-white"
                            : !isLockedDown &&
                                "text-slate-600 hover:bg-slate-100"
                        )}
                      >
                        Hệ {lv} Level
                      </button>
                    </Tooltip>
                  );
                })}
              </div>
            </div>

            <div
              className={cn(
                "grid grid-cols-1 gap-3",
                evolutionStages === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"
              )}
            >
              {Array.from({ length: evolutionStages }).map((_, idx) => {
                const evo = evolutions[idx];
                const previewId =
                  debouncedSpriteIds[idx] || DEFAULT_PET_SPRITE_ID;
                const isFailed = failedSpriteIds.has(previewId);

                return (
                  <div
                    key={`evo-input-${idx}`}
                    className="rounded-xl bg-white border border-slate-200 p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-[#0A62D6]">
                        Cấp {idx + 1}
                      </span>
                      {isFailed ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                          <AlertCircle className="w-3 h-3" aria-hidden="true" />
                          ID lỗi
                        </span>
                      ) : (
                        <Image
                          src={getPetSpriteUrl(previewId)}
                          alt={evo?.name || `Lv.${idx + 1}`}
                          width={36}
                          height={36}
                          unoptimized
                          onError={() => markSpriteFailed(previewId)}
                          onLoad={() => clearSpriteFailed(previewId)}
                          className="w-9 h-9 object-contain"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Tên dạng {idx + 1}
                      </label>
                      <input
                        type="text"
                        value={evo?.name ?? ""}
                        onChange={(e) =>
                          updateEvolutionStage(idx, { name: e.target.value })
                        }
                        placeholder={`Tên cấp ${idx + 1}`}
                        className="w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-[#0F172A] focus:outline-none focus:bg-white focus:border-[#0A62D6]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Sprite ID
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        onKeyDown={onlyNumberKeyDown}
                        value={spriteDrafts[idx] ?? ""}
                        onChange={(e) => updateSpriteDraft(idx, e.target.value)}
                        placeholder="VD: 25"
                        className="w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-[#0F172A] tabular-nums focus:outline-none focus:bg-white focus:border-[#0A62D6]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Trạng thái mở bán */}
          <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-bold text-[#0F172A]">
                Mở bán trong Cửa hàng Thú cưng
              </p>
              <Tooltip
                content="Khi bật, học sinh có thể nhìn thấy và dùng xu để nhận nuôi thú cưng này."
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
                  : "Thêm thú cưng"}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
