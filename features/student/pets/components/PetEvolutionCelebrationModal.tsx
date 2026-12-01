"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ArrowRight, Sparkles, Trophy } from "lucide-react";
import { toast } from "sonner";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { AppRoutes, getPetSpriteUrl } from "@/constants";
import { studentPetService } from "../services/studentPetService";
import { UnseenEvolutionItem } from "../types";

interface PetEvolutionCelebrationModalProps {
  evolutions: UnseenEvolutionItem[];
  onAcknowledged: (studentPetId: string) => void;
  onFinish: () => void;
}

export function PetEvolutionCelebrationModal({
  evolutions,
  onAcknowledged,
  onFinish,
}: PetEvolutionCelebrationModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const currentItem = evolutions[0] ?? null;

  const handleConfirm = async () => {
    if (!currentItem || isSubmitting) return;
    setIsSubmitting(true);

    try {
      await studentPetService.acknowledgeEvolution(currentItem.studentPetId);
      onAcknowledged(currentItem.studentPetId);
      if (evolutions.length <= 1) {
        onFinish();
      }
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast.error(err.message || "Không thể xác nhận tiến hóa lúc này.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(currentItem)}
      onClose={handleConfirm}
      closeOnBackdrop={false}
      disabled={isSubmitting}
      maxWidth="lg"
      className="rounded-[28px] border-4 border-purple-200/90 shadow-[0_24px_60px_rgba(49,16,95,0.45)]"
    >
      {currentItem && (
        <>
          {/* Header */}
          <div className="bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#EC4899] px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5 text-yellow-200" />
              </div>
              <div className="min-w-0">
                <h2 className="font-heading font-black text-lg sm:text-xl text-white tracking-wide truncate">
                  Chúc Mừng Thú Cưng Tiến Hóa!
                </h2>
                <p className="text-xs font-semibold text-purple-100 truncate">
                  Nỗ lực tích lũy EXP của bạn đã giúp thú cưng lột xác ngoạn mục
                </p>
              </div>
            </div>
            {evolutions.length > 1 && (
              <span className="shrink-0 px-2.5 py-1 rounded-full bg-white/20 text-xs font-black text-white">
                Còn {evolutions.length}
              </span>
            )}
          </div>

          {/* Body */}
          <div className="p-5 sm:p-6 bg-gradient-to-b from-purple-50/60 via-white to-amber-50/50 text-center space-y-5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-extrabold border border-purple-200">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span>
                Cấp {currentItem.previousStage} → Cấp {currentItem.currentStage}
              </span>
            </div>

            {/* Evolution Visual Comparison */}
            <div className="flex items-center justify-center gap-3 sm:gap-6 py-2">
              {/* Previous Stage */}
              <div className="flex flex-col items-center gap-2">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-slate-100/80 border-2 border-slate-200 flex items-center justify-center p-3 opacity-85">
                  <Image
                    src={getPetSpriteUrl(currentItem.previousSpriteId)}
                    alt={currentItem.previousName}
                    width={84}
                    height={84}
                    unoptimized
                    style={{ height: "auto" }}
                    className="w-20 object-contain"
                  />
                </div>
                <span className="text-xs font-bold text-slate-500 max-w-[110px] truncate">
                  {currentItem.previousName}
                </span>
              </div>

              {/* Arrow */}
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white flex items-center justify-center shadow-md animate-pulse">
                  <ArrowRight className="w-5 h-5" />
                </div>
              </div>

              {/* New Stage */}
              <div className="flex flex-col items-center gap-2 relative">
                <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-amber-300/35 via-purple-300/35 to-pink-300/35 blur-lg animate-pulse pointer-events-none" />
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-gradient-to-b from-amber-50 to-purple-100 border-4 border-amber-300 shadow-[0_12px_28px_rgba(139,92,246,0.28)] flex items-center justify-center p-3">
                  <Image
                    src={getPetSpriteUrl(currentItem.newSpriteId)}
                    alt={currentItem.newName}
                    width={100}
                    height={100}
                    unoptimized
                    style={{ height: "auto" }}
                    className="w-24 object-contain drop-shadow-md animate-[floatSlow_3s_ease-in-out_infinite]"
                  />
                </div>
                <span className="relative text-sm font-black text-purple-800 max-w-[130px] truncate">
                  {currentItem.newName}
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm font-medium text-slate-600 max-w-md mx-auto">
              Xin chúc mừng!{" "}
              <strong className="text-slate-800">
                {currentItem.previousName}
              </strong>{" "}
              đã tiến hóa thành{" "}
              <strong className="text-purple-700">{currentItem.newName}</strong>{" "}
              (Cấp {currentItem.currentStage}).
            </p>

            {/* Actions */}
            <div className="pt-1 flex flex-col sm:flex-row gap-3">
              <Button3D
                href={AppRoutes.STUDENT.PETS}
                onClick={handleConfirm}
                variant="purple"
                size="md"
                fullWidth
                loading={isSubmitting}
              >
                Xem Trong Túi Thú Cưng
              </Button3D>
              <Button3D
                type="button"
                onClick={handleConfirm}
                variant="yellow"
                size="md"
                fullWidth
                loading={isSubmitting}
              >
                {evolutions.length > 1 ? "Xem Tiếp Theo" : "Tuyệt Vời!"}
              </Button3D>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}
