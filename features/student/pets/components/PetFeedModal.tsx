"use client";

import React from "react";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  Sparkles,
  Store,
  Swords,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { AppRoutes, getItemSpriteUrl, getPetSpriteUrl } from "@/constants";
import { cn } from "@/lib/utils";
import {
  FeedFeedbackState,
  ResolvedInventoryFood,
  ResolvedOwnedPet,
} from "../types";

interface PetFeedModalProps {
  selectedPet: ResolvedOwnedPet | null;
  availableFoods: ResolvedInventoryFood[];
  lastFeedFeedback: FeedFeedbackState | null;
  isBusy?: boolean;
  onClose: () => void;
  onFeedPet: (petId: string, foodId: string) => void;
  onDeploy: (petId: string) => void;
}

export function PetFeedModal({
  selectedPet,
  availableFoods,
  lastFeedFeedback,
  isBusy = false,
  onClose,
  onFeedPet,
  onDeploy,
}: PetFeedModalProps) {
  return (
    <Modal
      isOpen={Boolean(selectedPet)}
      onClose={onClose}
      maxWidth="lg"
      className="rounded-[28px] border-4 border-sky-200/80 shadow-[0_22px_55px_rgba(0,25,80,0.45)]"
    >
      {selectedPet &&
        (() => {
          const {
            pet,
            currentStage,
            currentEvolution,
            currentStageExp,
            expNeededForNextStage,
            expRemainingToNextStage,
            expPercent,
            isMaxStage,
            isActive,
          } = selectedPet;

          const hasRecentFeedback =
            lastFeedFeedback && lastFeedFeedback.petId === pet.id;

          return (
            <>
              {/* Header Game UI */}
              <div className="bg-gradient-to-r from-[#0080FF] via-[#0095FF] to-[#006ED6] px-5 py-4 flex items-center justify-between gap-3 flex-shrink-0">
                <div className="min-w-0 flex items-center gap-2.5">
                  <h2
                    id="pet-feed-modal-title"
                    className="font-heading font-black text-lg sm:text-xl text-white tracking-wide truncate"
                  >
                    {currentEvolution.name}
                  </h2>
                  <span
                    className={cn(
                      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-heading font-black shadow-xs flex-shrink-0 tabular-nums",
                      isMaxStage
                        ? "bg-emerald-400 text-emerald-950"
                        : "bg-amber-400 text-[#451A03]"
                    )}
                  >
                    {isMaxStage
                      ? "Cấp tối đa"
                      : `Cấp ${currentStage}/${pet.evolutionStages}`}
                  </span>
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

              {/* Nội dung chính */}
              <div className="p-4 sm:p-5 space-y-4 font-heading flex-1 min-h-0 overflow-y-auto">
                {/* Sân khấu thú cưng & thanh EXP */}
                <div className="relative rounded-2xl bg-gradient-to-b from-sky-50 via-sky-50/60 to-white border-2 border-sky-200/70 p-4 flex flex-col items-center">
                  {/* Feedback vừa cho ăn */}
                  {hasRecentFeedback && (
                    <div
                      key={lastFeedFeedback.id}
                      className="mb-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 text-white text-xs font-black shadow-sm animate-bounce"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {lastFeedFeedback.evolved
                          ? `TIẾN HÓA CẤP ${lastFeedFeedback.newStage}! +${lastFeedFeedback.expGained} EXP`
                          : `+${lastFeedFeedback.expGained} EXP`}
                      </span>
                    </div>
                  )}

                  {/* Ảnh Pokémon hiện tại */}
                  <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center">
                    <div className="absolute w-24 h-24 rounded-full bg-sky-200/50 blur-md pointer-events-none" />
                    <Image
                      src={getPetSpriteUrl(currentEvolution.spriteId)}
                      alt={currentEvolution.name}
                      fill
                      sizes="128px"
                      unoptimized
                      className="object-contain drop-shadow-[0_8px_12px_rgba(15,23,42,0.2)] select-none pointer-events-none"
                    />
                  </div>

                  {/* Thanh EXP lớn */}
                  <div className="w-full mt-2 space-y-1.5">
                    {isMaxStage || expNeededForNextStage === null ? (
                      <>
                        <div className="flex items-center justify-between text-xs font-extrabold text-emerald-700">
                          <span className="inline-flex items-center gap-1">
                            <Award className="w-4 h-4 text-emerald-600" />
                            Trạng thái tiến hóa
                          </span>
                          <span>MAX (100%)</span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-emerald-100 border border-emerald-200 overflow-hidden p-0.5">
                          <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600" />
                        </div>
                        <p className="text-[11px] sm:text-xs text-emerald-700 font-bold text-center">
                          Đã đạt cấp tiến hóa tối đa!
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs font-extrabold text-slate-700 tabular-nums">
                          <span className="inline-flex items-center gap-1 text-[#006ED6]">
                            <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            EXP tiến hóa
                          </span>
                          <span>
                            {currentStageExp.toLocaleString("vi-VN")}/
                            {expNeededForNextStage.toLocaleString("vi-VN")} EXP (
                            {expPercent}%)
                          </span>
                        </div>

                        <div className="w-full h-3 rounded-full bg-slate-200/80 border border-slate-300/60 overflow-hidden p-0.5">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#0095FF] to-[#006ED6] transition-all duration-500"
                            style={{ width: `${expPercent}%` }}
                          />
                        </div>

                        <p className="text-[11px] sm:text-xs text-slate-500 font-bold text-center tabular-nums">
                          Cần thêm{" "}
                          {expRemainingToNextStage.toLocaleString("vi-VN")} EXP
                          để tiến hóa lên Cấp {currentStage + 1}
                        </p>
                      </>
                    )}
                  </div>

                  {/* Lộ trình tiến hóa thu gọn */}
                  <div className="w-full mt-3 pt-3 border-t border-sky-200/70 flex items-center justify-center gap-1.5 sm:gap-2">
                    {pet.evolutions.map((evo, idx) => {
                      const isLockedStage = evo.stage > currentStage;
                      const isCurrentStage = evo.stage === currentStage;

                      return (
                        <React.Fragment key={evo.spriteId}>
                          <div className="flex flex-col items-center text-center min-w-0">
                            <div
                              className={cn(
                                "relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white border-2 flex items-center justify-center overflow-hidden",
                                isCurrentStage
                                  ? "border-amber-400 ring-2 ring-amber-200/70"
                                  : isLockedStage
                                  ? "border-slate-200 bg-slate-100/80"
                                  : "border-sky-200"
                              )}
                            >
                              <Image
                                src={getPetSpriteUrl(evo.spriteId)}
                                alt={
                                  isLockedStage
                                    ? `Bí ẩn cấp ${evo.stage}`
                                    : evo.name
                                }
                                fill
                                sizes="56px"
                                unoptimized
                                className={cn(
                                  "object-contain p-1 select-none pointer-events-none",
                                  isLockedStage && "brightness-0 opacity-80"
                                )}
                              />
                            </div>
                            <span
                              className={cn(
                                "mt-1 text-[10px] font-black truncate max-w-[70px]",
                                isLockedStage
                                  ? "text-slate-400"
                                  : "text-slate-700"
                              )}
                            >
                              {isLockedStage ? "???" : evo.name}
                            </span>
                          </div>

                          {idx < pet.evolutions.length - 1 && (
                            <ArrowRight className="w-3.5 h-3.5 text-sky-400 flex-shrink-0 mb-4" />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* Khu vực chọn thực phẩm trong túi để cho ăn */}
                {isMaxStage ? (
                  <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-4 text-center">
                    <p className="text-xs sm:text-sm font-bold text-emerald-800">
                      Thú cưng đã đạt cấp tiến hóa cao nhất, không cần cho ăn
                      thêm!
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs sm:text-sm font-black text-slate-800 inline-flex items-center gap-1.5">
                        <Utensils className="w-4 h-4 text-[#0080FF]" />
                        <span>Chọn thực phẩm trong túi để cho ăn</span>
                      </h3>
                      <span className="text-[11px] font-bold text-slate-500">
                        Bấm vào món để dùng ngay
                      </span>
                    </div>

                    {availableFoods.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {availableFoods.map(({ food, quantity }) => (
                          <button
                            key={food.id}
                            type="button"
                            disabled={isBusy}
                            onClick={() => onFeedPet(pet.id, food.id)}
                            className="group relative flex flex-col items-center p-2.5 rounded-2xl bg-slate-50 hover:bg-amber-50 border-2 border-slate-200/90 hover:border-amber-300 transition-all duration-150 cursor-pointer active:scale-95 text-center disabled:opacity-60 disabled:cursor-wait"
                          >
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-slate-800 text-white text-[10px] font-black leading-none tabular-nums">
                              x{quantity}
                            </span>

                            <div className="relative w-12 h-12 flex items-center justify-center mb-1.5 transition-transform duration-150 group-hover:scale-110">
                              <Image
                                src={getItemSpriteUrl(food.filename)}
                                alt={food.name}
                                fill
                                sizes="48px"
                                unoptimized
                                className="object-contain p-0.5 select-none pointer-events-none"
                              />
                            </div>

                            <span className="text-[11px] font-black text-slate-800 leading-tight line-clamp-1 w-full">
                              {food.name}
                            </span>

                            <span className="mt-1 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-100/95 text-amber-900 border border-amber-300/90 text-[10px] font-black">
                              <Zap className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                              +{food.expGain} EXP
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 p-4 text-center space-y-2.5">
                        <p className="text-xs sm:text-sm font-bold text-slate-500">
                          Túi đồ hiện đang hết thực phẩm bổ sung rồi!
                        </p>
                        <Button3D
                          href={AppRoutes.STUDENT.PET_SHOP}
                          variant="yellow"
                          size="sm"
                          className="h-9 px-4 gap-1.5 text-xs"
                        >
                          <Store className="w-3.5 h-3.5" />
                          <span>Mua thêm ở Cửa hàng</span>
                        </Button3D>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-4 sm:px-5 pb-4 pt-3 flex items-center justify-between gap-2 bg-white border-t border-slate-100 flex-shrink-0">
                {isActive ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-600 text-xs font-heading font-black">
                    <Swords className="w-3.5 h-3.5" />
                    <span>Đang xuất trận</span>
                  </span>
                ) : (
                  <Button3D
                    variant="green"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => onDeploy(pet.id)}
                    className="h-9 px-4 gap-1.5 text-xs sm:text-sm"
                  >
                    <Swords className="w-4 h-4 stroke-[2.5]" />
                    <span>Xuất trận</span>
                  </Button3D>
                )}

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
