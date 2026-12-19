"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ArrowRight, Sparkles, Trophy } from "lucide-react";
import { studentFeedback } from "@/features/student/feedback/stores/useStudentFeedbackStore";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { AppRoutes, getPetSpriteUrl } from "@/constants";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { cn } from "@/lib/utils";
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
      studentFeedback.error({
        title: "Chưa lưu được",
        message:
          err.message || "Mạng đang hơi trục trặc. Con thử bấm lại nhé.",
      });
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
      className={STUDENT_MODAL_THEME.frame}
    >
      {currentItem && (
        <>
          {/* Header đồng bộ */}
          <div className={STUDENT_MODAL_THEME.header}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Trophy className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className={cn(STUDENT_MODAL_THEME.title, "uppercase truncate")}>
                  Chúc Mừng Thú Cưng Tiến Hóa!
                </h2>
                <p className={cn(STUDENT_MODAL_THEME.subtitle, "truncate")}>
                  Nhờ con chăm tích lũy EXP mà thú cưng đã tiến hóa rồi!
                </p>
              </div>
            </div>
            {evolutions.length > 1 && (
              <span className="shrink-0 px-2.5 py-1 rounded-full bg-amber-100 border border-amber-300/80 text-xs font-bold text-amber-900">
                Còn {evolutions.length}
              </span>
            )}
          </div>

          {/* Body */}
          <div className={cn("p-5 sm:p-6 text-center space-y-5 overflow-y-auto", STUDENT_MODAL_THEME.bodyBg)}>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold border border-sky-200/80">
              <Sparkles className="w-3.5 h-3.5 text-sky-500" />
              <span>
                Cấp {currentItem.previousStage} → Cấp {currentItem.currentStage}
              </span>
            </div>

            {/* Evolution Visual Comparison */}
            <div className="flex items-center justify-center gap-3 sm:gap-6 py-2">
              {/* Previous Stage */}
              <div className="flex flex-col items-center gap-2">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-slate-50 border border-slate-200 flex items-center justify-center p-3">
                  <Image
                    src={getPetSpriteUrl(currentItem.previousSpriteId)}
                    alt={currentItem.previousName}
                    width={84}
                    height={84}
                    unoptimized
                    style={{ height: "auto" }}
                    className="w-20 object-contain opacity-90"
                  />
                </div>
                <span className="text-xs font-bold text-slate-500 max-w-27.5 truncate">
                  {currentItem.previousName}
                </span>
              </div>

              {/* Arrow */}
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 border border-slate-200 flex items-center justify-center">
                  <ArrowRight className="w-5 h-5" />
                </div>
              </div>

              {/* New Stage */}
              <div className="flex flex-col items-center gap-2">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-amber-50/60 border-2 border-amber-300 shadow-sm flex items-center justify-center p-3">
                  <Image
                    src={getPetSpriteUrl(currentItem.newSpriteId)}
                    alt={currentItem.newName}
                    width={100}
                    height={100}
                    unoptimized
                    style={{ height: "auto" }}
                    className="w-24 object-contain will-change-transform animate-[floatSlow_3s_ease-in-out_infinite]"
                  />
                </div>
                <span className="text-sm font-black text-slate-800 max-w-32.5 truncate">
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
              <strong className="text-sky-700">{currentItem.newName}</strong>{" "}
              (Cấp {currentItem.currentStage}).
            </p>

            {/* Actions */}
            <div className="pt-1 flex flex-col sm:flex-row gap-3">
              <Button3D
                href={AppRoutes.STUDENT.PETS}
                onClick={handleConfirm}
                variant="blue"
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
