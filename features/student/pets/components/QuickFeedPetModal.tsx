"use client";

import React from "react";
import Image from "next/image";
import { PawPrint, Store, Utensils, X, Zap } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { AppRoutes, getItemSpriteUrl, getPetSpriteUrl } from "@/constants";
import { cn } from "@/lib/utils";
import { ResolvedInventoryFood, ResolvedOwnedPet } from "../types";

interface QuickFeedPetModalProps {
  selectedFood: ResolvedInventoryFood | null;
  ownedPets: ResolvedOwnedPet[];
  isBusy?: boolean;
  onClose: () => void;
  onFeedPet: (petId: string, foodId: string) => void;
}

export function QuickFeedPetModal({
  selectedFood,
  ownedPets,
  isBusy = false,
  onClose,
  onFeedPet,
}: QuickFeedPetModalProps) {
  return (
    <Modal
      isOpen={Boolean(selectedFood)}
      onClose={onClose}
      maxWidth="md"
      className="rounded-[28px] border-4 border-amber-200/90 shadow-[0_22px_55px_rgba(0,25,80,0.45)]"
    >
      {selectedFood &&
        (() => {
          const { food, quantity } = selectedFood;

          return (
            <>
              {/* Header Modal */}
              <div className="bg-gradient-to-r from-[#F59E0B] via-[#EAB308] to-[#D97706] px-5 py-4 flex items-center justify-between gap-3 flex-shrink-0">
                <div className="min-w-0 flex items-center gap-2">
                  <Utensils className="w-5 h-5 text-amber-100 flex-shrink-0" />
                  <h2
                    id="quick-feed-modal-title"
                    className="font-heading font-black text-lg sm:text-xl text-white tracking-wide truncate"
                  >
                    Cho thú cưng ăn
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng cửa sổ"
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer flex-shrink-0"
                >
                  <X className="w-4 h-4 stroke-[3]" />
                </button>
              </div>

              {/* Nội dung */}
              <div className="p-4 sm:p-5 space-y-4 font-heading flex-1 min-h-0 overflow-y-auto">
                {/* Thông tin món ăn đang chọn */}
                <div className="rounded-2xl bg-amber-50/80 border-2 border-amber-200/70 p-3 flex items-center gap-3">
                  <div className="relative w-14 h-14 rounded-xl bg-white border border-amber-200 flex-shrink-0 flex items-center justify-center overflow-hidden">
                    <Image
                      src={getItemSpriteUrl(food.filename)}
                      alt={food.name}
                      fill
                      sizes="56px"
                      unoptimized
                      className="object-contain p-1.5 select-none pointer-events-none"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-black text-sm text-slate-800 truncate">
                        {food.name}
                      </p>
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-white text-[11px] font-black flex-shrink-0 tabular-nums">
                        Còn x{quantity}
                      </span>
                    </div>
                    <span className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100/95 text-amber-900 border border-amber-300/90 text-[10px] font-black">
                      <Zap className="w-3 h-3 text-amber-600 fill-amber-500" />
                      +{food.expGain} EXP mỗi lần ăn
                    </span>
                  </div>
                </div>

                {/* Danh sách thú cưng để chọn cho ăn */}
                <div>
                  <p className="text-xs sm:text-sm font-black text-slate-700 mb-2 inline-flex items-center gap-1.5">
                    <PawPrint className="w-4 h-4 text-[#0080FF]" />
                    <span>Chọn thú cưng muốn cho ăn:</span>
                  </p>

                  {ownedPets.length > 0 ? (
                    <div className="space-y-2">
                      {ownedPets.map(
                        ({
                          pet,
                          currentStage,
                          currentEvolution,
                          currentStageExp,
                          expNeededForNextStage,
                          expPercent,
                          isMaxStage,
                        }) => (
                          <button
                            key={pet.id}
                            type="button"
                            disabled={isMaxStage || isBusy}
                            onClick={() => onFeedPet(pet.id, food.id)}
                            className={cn(
                              "w-full flex items-center gap-3 p-2.5 rounded-2xl border-2 text-left transition-all duration-150",
                              isMaxStage
                                ? "bg-slate-100/80 border-slate-200 opacity-60 cursor-not-allowed"
                                : "bg-slate-50 hover:bg-sky-50 border-slate-200/80 hover:border-sky-300 cursor-pointer active:scale-[0.99] disabled:opacity-60"
                            )}
                          >
                            <div className="relative w-12 h-12 rounded-xl bg-white border border-slate-200 flex-shrink-0 overflow-hidden">
                              <Image
                                src={getPetSpriteUrl(currentEvolution.spriteId)}
                                alt={currentEvolution.name}
                                fill
                                sizes="48px"
                                unoptimized
                                className="object-contain p-1 select-none pointer-events-none"
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-black text-sm text-slate-800 truncate">
                                  {currentEvolution.name}
                                </span>
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full text-[10px] font-black flex-shrink-0 tabular-nums",
                                    isMaxStage
                                      ? "bg-emerald-600 text-white"
                                      : "bg-[#0080FF] text-white"
                                  )}
                                >
                                  {isMaxStage
                                    ? "Tối đa"
                                    : `Cấp ${currentStage}/${pet.evolutionStages}`}
                                </span>
                              </div>

                              <div className="mt-1.5 flex items-center gap-2">
                                <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                                  <div
                                    className={cn(
                                      "h-full rounded-full transition-all duration-300",
                                      isMaxStage
                                        ? "bg-emerald-500"
                                        : "bg-gradient-to-r from-[#38BDF8] to-[#006ED6]"
                                    )}
                                    style={{ width: `${expPercent}%` }}
                                  />
                                </div>
                                <span className="text-[10px] font-bold text-slate-500 tabular-nums flex-shrink-0">
                                  {isMaxStage || expNeededForNextStage === null
                                    ? "Đã đạt cấp tối đa"
                                    : `${currentStageExp.toLocaleString("vi-VN")}/${expNeededForNextStage.toLocaleString("vi-VN")}`}
                                </span>
                              </div>
                            </div>
                          </button>
                        )
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 p-4 text-center space-y-2.5">
                      <p className="text-xs sm:text-sm font-bold text-slate-500">
                        Bé chưa có thú cưng nào trong Túi đồ!
                      </p>
                      <Button3D
                        href={AppRoutes.STUDENT.PET_SHOP}
                        variant="yellow"
                        size="sm"
                        className="h-9 px-4 gap-1.5 text-xs"
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>Đón thú cưng ở Cửa hàng</span>
                      </Button3D>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 sm:px-5 pb-4 pt-2 flex items-center justify-end bg-white border-t border-slate-100 flex-shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </>
          );
        })()}
    </Modal>
  );
}
