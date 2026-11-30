"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { PawPrint, Save, Sparkles, X } from "lucide-react";
import { getPetSpriteUrl } from "@/features/student/pet-shop/data/mockPetsData";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  cn,
  formatNumberInput,
  onlyNumberKeyDown,
  parseFormattedNumber,
} from "@/lib/utils";
import { PET_THEME_STYLES } from "../constants/mockData";
import {
  ManagedPetFormInput,
  ManagedPetItem,
  PetEvolutionCount,
  PetEvolutionStage,
} from "../types";

interface PetFormModalProps {
  isOpen: boolean;
  initialData: ManagedPetItem | null;
  onClose: () => void;
  onSubmit: (data: ManagedPetFormInput, editingId?: string) => void;
}

function buildInitialEvolutions(initialData: ManagedPetItem | null): PetEvolutionStage[] {
  const baseId = initialData?.spriteId ?? 25;
  return [
    initialData?.evolutions[0] ?? {
      spriteId: baseId,
      name: initialData?.name ?? "",
      stage: 1,
    },
    initialData?.evolutions[1] ?? {
      spriteId: baseId + 1,
      name: "",
      stage: 2,
    },
    initialData?.evolutions[2] ?? {
      spriteId: baseId + 2,
      name: "",
      stage: 3,
    },
  ];
}

/**
 * Modal Thêm mới / Chỉnh sửa Thú cưng Pokémon (chỉ dành cho Admin)
 * - Cho phép nhập Sprite ID từng cấp tiến hóa & xem trước hình ảnh trực tiếp từ PokeAPI CDN
 */
export function PetFormModal({
  isOpen,
  initialData,
  onClose,
  onSubmit,
}: PetFormModalProps) {
  useBodyScrollLock(isOpen);

  const isEditing = Boolean(initialData);

  const [name, setName] = useState(initialData?.name ?? "");
  const [evolutionStages, setEvolutionStages] = useState<PetEvolutionCount>(
    initialData?.evolutionStages ?? 2
  );
  const [evolutions, setEvolutions] = useState<PetEvolutionStage[]>(() =>
    buildInitialEvolutions(initialData)
  );
  const [priceCoins, setPriceCoins] = useState(initialData?.priceCoins ?? 300);
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const petTheme =
    (initialData?.element && PET_THEME_STYLES[initialData.element]) ||
    PET_THEME_STYLES.water;

  const primarySpriteId = evolutions[0]?.spriteId || 25;

  const updateEvolutionStage = (
    index: number,
    patch: Partial<PetEvolutionStage>
  ) => {
    setEvolutions((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError("Vui lòng nhập tên thú cưng.");
      return;
    }

    const activeEvos = evolutions.slice(0, evolutionStages);
    if (activeEvos.some((evo) => !evo.spriteId || evo.spriteId <= 0)) {
      setFormError("Sprite ID của các cấp tiến hóa phải là số dương hợp lệ.");
      return;
    }

    onSubmit(
      {
        spriteId: activeEvos[0].spriteId,
        name: name.trim(),
        priceCoins,
        evolutionStages,
        evolutions: activeEvos.map((evo, idx) => ({
          spriteId: evo.spriteId,
          name: evo.name.trim() || (idx === 0 ? name.trim() : `${name.trim()} Lv.${idx + 1}`),
          stage: (idx + 1) as 1 | 2 | 3,
        })),
        isActive,
        element: initialData?.element,
      },
      initialData?.id
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pet-form-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white rounded-2xl border border-[#E2E8F0] shadow-xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
              <PawPrint className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="pet-form-modal-title"
                className="text-base font-bold text-[#0F172A]"
              >
                {isEditing ? "Chỉnh sửa thú cưng" : "Thêm thú cưng mới"}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Cấu hình sprite Pokémon, giá mở bán xu và lộ trình 2 hoặc 3 Level.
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

            {/* Preview & Tên + Giá bán */}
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
                <Image
                  src={getPetSpriteUrl(primarySpriteId)}
                  alt={name || "Pet preview"}
                  width={80}
                  height={80}
                  unoptimized
                  style={{ height: "auto" }}
                  className="relative z-10 w-20 h-20 object-contain drop-shadow-xs"
                />
              </div>

              <div className="flex-1 w-full space-y-3.5">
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
                  {([2, 3] as const).map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setEvolutionStages(lv)}
                      className={cn(
                        "h-7 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer",
                        evolutionStages === lv
                          ? "bg-[#0A62D6] text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      )}
                    >
                      Hệ {lv} Level
                    </button>
                  ))}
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
                  const safeSpriteId = evo?.spriteId > 0 ? evo.spriteId : 1;
                  return (
                    <div
                      key={`evo-input-${idx}`}
                      className="rounded-xl bg-white border border-slate-200 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-[#0A62D6]">
                          Cấp {idx + 1}
                        </span>
                        <Image
                          src={getPetSpriteUrl(safeSpriteId)}
                          alt={evo?.name || `Lv.${idx + 1}`}
                          width={36}
                          height={36}
                          unoptimized
                          style={{ height: "auto" }}
                          className="w-9 h-9 object-contain"
                        />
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
                          value={String(evo?.spriteId ?? 1)}
                          onChange={(e) =>
                            updateEvolutionStage(idx, {
                              spriteId: Math.max(
                                1,
                                parseFormattedNumber(e.target.value)
                              ),
                            })
                          }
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
              <div>
                <p className="text-sm font-bold text-[#0F172A]">
                  Mở bán trong Cửa hàng Thú cưng
                </p>
                <p className="text-xs text-[#64748B]">
                  Khi bật, học sinh có thể nhìn thấy và dùng xu để nhận nuôi thú cưng này.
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
              <span>{isEditing ? "Lưu thay đổi" : "Thêm thú cưng"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
