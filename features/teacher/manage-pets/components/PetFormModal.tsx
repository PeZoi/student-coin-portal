"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  Info,
  Loader2,
  PawPrint,
  Save,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { PetSpriteImage } from "@/components/ui/PetSpriteImage";
import { Tooltip } from "@/components/ui/tooltip";
import {
  DEFAULT_PET_SPRITE_ID,
  PET_ELEMENT_OPTIONS,
  PET_POKEDEX_REFERENCE_URL,
} from "@/constants";
import {
  cn,
  formatNumberInput,
  onlyNumberKeyDown,
  parseFormattedNumber,
} from "@/lib/utils";
import { POKEMON_TYPE_BADGE_META } from "../constants/petUiMeta";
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
    canReduceToOneStage,
    canReduceToTwoStages,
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
    resolveEvolutionSpriteTier,
    priceCoins,
    setPriceCoins,
    isActive,
    setIsActive,
    formError,
    setFormError,
    lookupQuery,
    setLookupQuery,
    isLookingUp,
    handleLookupPokemon,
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
  const [activePreviewStageIndex, setActivePreviewStageIndex] = useState(0);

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

  const safePreviewIndex = Math.min(
    activePreviewStageIndex,
    evolutionStages - 1
  );
  const previewPrimaryId =
    debouncedSpriteIds[safePreviewIndex] || primarySpriteId;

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
          {/* Tra cứu nhanh từ PokéAPI */}
          <div className="rounded-xl bg-[#F5F9FF] border border-[#CFE1FB] p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A62D6]">
              <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Tra cứu nhanh từ PokéAPI (tự điền tên, tiến hóa &amp; hệ)</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={lookupQuery}
                disabled={isLookingUp || isSubmitting}
                onChange={(e) => setLookupQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleLookupPokemon();
                  }
                }}
                placeholder="Nhập tên tiếng Anh hoặc ID (VD: machop, eevee, 66)..."
                className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-white border border-[#CFE1FB] text-xs sm:text-sm font-medium text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 disabled:opacity-60"
              />
              <button
                type="button"
                disabled={isLookingUp || isSubmitting || !lookupQuery.trim()}
                onClick={() => void handleLookupPokemon()}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLookingUp ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Đang tải...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5 shrink-0" />
                    <span>Tra cứu</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600 leading-relaxed pt-0.5">
              <Info
                className="w-3.5 h-3.5 text-[#0A62D6] shrink-0"
                aria-hidden="true"
              />
              <span>
                Mở{" "}
                <a
                  href={PET_POKEDEX_REFERENCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-semibold text-[#0A62D6] hover:underline whitespace-nowrap"
                >
                  <span>Tra cứu Pokédex</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>{" "}
                để xem tên tiếng Anh hoặc số ID rồi nhập vào ô trên.
              </span>
            </div>
          </div>

          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {formError}
            </div>
          )}

          {/* Preview & Tên + Giá bán + Nguyên tố */}
          <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3.5">
            <div className="flex flex-col sm:flex-row items-center gap-4">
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
                <PetSpriteImage
                  spriteId={previewPrimaryId}
                  spriteTier={evolutions[safePreviewIndex]?.spriteTier}
                  onResolvedTier={resolveEvolutionSpriteTier}
                  alt={evolutions[safePreviewIndex]?.name || name || "Pet preview"}
                  width={80}
                  height={80}
                  onError={() => markSpriteFailed(previewPrimaryId)}
                  onLoad={() => clearSpriteFailed(previewPrimaryId)}
                  className="relative z-10 w-20 h-20 object-contain drop-shadow-xs"
                />
              )}
              {evolutionStages > 1 && (
                <span className="absolute bottom-1 right-1 z-20 px-1.5 py-0.5 rounded-md bg-white/90 border border-slate-200/80 text-[10px] font-extrabold text-[#0A62D6] leading-none shadow-2xs">
                  Lv.{safePreviewIndex + 1}
                </span>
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

              {/* Trạng thái mở bán */}
              <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-white border border-slate-200/90">
                <div className="flex items-center gap-1.5 min-w-0">
                  <p className="text-xs font-bold text-[#0F172A] truncate">
                    Mở bán trong Cửa hàng Thú cưng
                  </p>
                  <Tooltip
                    content="Khi bật, học sinh có thể nhìn thấy và dùng xu để nhận nuôi thú cưng này."
                    side="top"
                    className="max-w-xs whitespace-normal text-left leading-relaxed"
                  >
                    <Info
                      className="w-3.5 h-3.5 text-slate-400 hover:text-[#0A62D6] transition-colors cursor-help shrink-0"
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
                    "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200",
                    isActive ? "bg-[#0A62D6]" : "bg-slate-200"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition duration-200",
                      isActive ? "translate-x-4" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
              </div>
            </div>

            {/* Chọn Nguyên tố (Pokémon Type Badges) dàn hàng ngang full-width */}
            <div className="pt-3 border-t border-slate-200/70">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Hệ nguyên tố (màu sân khấu)
              </label>
              <div className="flex flex-wrap gap-2">
                {PET_ELEMENT_OPTIONS.map((opt) => {
                  const isSelected = element === opt.value;
                  const meta = POKEMON_TYPE_BADGE_META[opt.value as PetElement];
                  const TypeIcon = meta.icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setElement(opt.value as PetElement)}
                      className={cn(
                        "inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-xs font-extrabold tracking-wide transition-all cursor-pointer active:scale-95",
                        isSelected ? meta.activeClass : meta.inactiveClass
                      )}
                    >
                      <TypeIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{meta.shortLabel}</span>
                    </button>
                  );
                })}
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
                {([1, 2, 3] as const).map((lv) => {
                  const isLockedDown =
                    (lv === 1 && !canReduceToOneStage) ||
                    (lv === 2 && !canReduceToTwoStages);
                  return (
                    <Tooltip
                      key={lv}
                      content={`Không thể giảm xuống Hệ ${lv} Level vì đã có học sinh sở hữu thú cưng này`}
                      disabled={!isLockedDown}
                      side="top"
                    >
                      <button
                        type="button"
                        disabled={isLockedDown}
                        onClick={() => setEvolutionStages(lv)}
                        className={cn(
                          "h-7 px-2.5 sm:px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap",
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
                evolutionStages === 1
                  ? "sm:grid-cols-1 max-w-xs"
                  : evolutionStages === 2
                    ? "sm:grid-cols-2"
                    : "sm:grid-cols-3"
              )}
            >
              {Array.from({ length: evolutionStages }).map((_, idx) => {
                const evo = evolutions[idx];
                const previewId =
                  debouncedSpriteIds[idx] || DEFAULT_PET_SPRITE_ID;
                const isFailed = failedSpriteIds.has(previewId);
                const isActivePreview = safePreviewIndex === idx;

                return (
                  <div
                    key={`evo-input-${idx}`}
                    onClick={() => setActivePreviewStageIndex(idx)}
                    className={cn(
                      "rounded-xl bg-white border p-3 space-y-2.5 cursor-pointer transition-all",
                      isActivePreview
                        ? "border-[#0A62D6] ring-2 ring-[#0A62D6]/15 shadow-2xs"
                        : "border-slate-200 hover:border-slate-300"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#0A62D6]">
                        <span>Cấp {idx + 1}</span>
                        {isActivePreview && evolutionStages > 1 && (
                          <span className="px-1.5 py-0.5 rounded bg-[#EAF2FF] text-[9px] font-bold text-[#0A62D6]">
                            Đang xem
                          </span>
                        )}
                      </span>
                      {isFailed ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                          <AlertCircle className="w-3 h-3" aria-hidden="true" />
                          ID lỗi
                        </span>
                      ) : (
                        <PetSpriteImage
                          spriteId={previewId}
                          spriteTier={evo?.spriteTier}
                          onResolvedTier={resolveEvolutionSpriteTier}
                          alt={evo?.name || `Lv.${idx + 1}`}
                          width={36}
                          height={36}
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
                        placeholder="VD: 25 hoặc dán link"
                        className="w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-[#0F172A] tabular-nums focus:outline-none focus:bg-white focus:border-[#0A62D6]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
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
