"use client";

import React from "react";
import Image from "next/image";
import { Gift, Sparkles, Star } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { AppRoutes, getPetSpriteUrl } from "@/constants";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { cn } from "@/lib/utils";
import { useStarterPetGacha } from "../hooks/useStarterPetGacha";
import { StarterGachaResult } from "../types";

const GIFT_BOX_THEMES = [
  {
    id: 0,
    label: "Hộp Bí Ẩn Hồng",
    cardClass:
      "bg-rose-50/70 hover:bg-rose-50 border-rose-200/80 hover:border-rose-300 shadow-xs",
    iconWrapClass: "bg-white text-rose-500 border-rose-100",
    subTextClass: "text-rose-600",
    focusClass: "focus:ring-rose-200/70",
  },
  {
    id: 1,
    label: "Hộp Bí Ẩn Xanh",
    cardClass:
      "bg-sky-50/70 hover:bg-sky-50 border-sky-200/80 hover:border-sky-300 shadow-xs",
    iconWrapClass: "bg-white text-sky-500 border-sky-100",
    subTextClass: "text-sky-600",
    focusClass: "focus:ring-sky-200/70",
  },
  {
    id: 2,
    label: "Hộp Bí Ẩn Vàng",
    cardClass:
      "bg-amber-50/70 hover:bg-amber-50 border-amber-200/80 hover:border-amber-300 shadow-xs",
    iconWrapClass: "bg-white text-amber-500 border-amber-100",
    subTextClass: "text-amber-600",
    focusClass: "focus:ring-amber-200/70",
  },
] as const;

interface StarterPetGachaModalProps {
  isOpen: boolean;
  onClaimed: (result: StarterGachaResult) => void;
  onClose: () => void;
}

export function StarterPetGachaModal({
  isOpen,
  onClaimed,
  onClose,
}: StarterPetGachaModalProps) {
  const {
    step,
    selectedBox,
    claimedResult,
    stage1Evolution,
    revealedSpriteId,
    elementMeta,
    handleSelectBox,
  } = useStarterPetGacha({ onClaimed });

  const activeBoxTheme = GIFT_BOX_THEMES[selectedBox ?? 0];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnBackdrop={false}
      disabled={step === "opening"}
      maxWidth="lg"
      className={STUDENT_MODAL_THEME.frame}
    >
      {/* Header đồng bộ */}
      <div className={STUDENT_MODAL_THEME.header}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-400 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Gift className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className={cn(STUDENT_MODAL_THEME.title, "uppercase truncate")}>
              Quà Chào Mừng Thành Viên Mới!
            </h2>
            <p className={cn(STUDENT_MODAL_THEME.subtitle, "truncate")}>
              Chọn 1 hộp quà bí ẩn để nhận Thú cưng đầu tiên hoàn toàn miễn phí
            </p>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className={cn("p-5 sm:p-6 overflow-y-auto", STUDENT_MODAL_THEME.bodyBg)}>
        {step === "pick" && (
          <div className="space-y-5">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold border border-sky-200/80">
                <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                <span>Gacha Thú Cưng Khởi Đầu</span>
              </div>
              <p className="text-sm font-medium text-slate-600">
                Chạm vào 1 trong 3 hộp quà bí mật bên dưới để khám phá người bạn
                đồng hành dành riêng cho bạn!
              </p>
            </div>

            {/* 3 Mystery Gift Boxes (Pastel nhẹ nhàng) */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 py-1">
              {GIFT_BOX_THEMES.map((box, index) => (
                <button
                  key={box.id}
                  type="button"
                  onClick={() => handleSelectBox(index)}
                  className={cn(
                    "group relative flex flex-col items-center justify-center rounded-2xl border p-4 sm:p-5 transition-all duration-200 cursor-pointer",
                    "hover:-translate-y-1 active:scale-95 focus:outline-none focus:ring-4",
                    box.cardClass,
                    box.focusClass
                  )}
                >
                  <div
                    className={cn(
                      "w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border flex items-center justify-center shadow-2xs group-hover:animate-[shake_0.6s_ease-in-out_infinite]",
                      box.iconWrapClass
                    )}
                  >
                    <Gift className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                  <span className="mt-3 text-xs sm:text-sm font-bold text-slate-800 text-center">
                    Hộp #{index + 1}
                  </span>
                  <span
                    className={cn("mt-0.5 text-[11px] font-semibold", box.subTextClass)}
                  >
                    Chạm để mở
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "opening" && (
          <div className="py-10 flex flex-col items-center justify-center text-center space-y-4">
            <div
              className={cn(
                "w-24 h-24 rounded-3xl border-2 flex items-center justify-center animate-[shake_0.45s_ease-in-out_infinite]",
                activeBoxTheme.cardClass
              )}
            >
              <div
                className={cn(
                  "w-14 h-14 rounded-2xl border flex items-center justify-center",
                  activeBoxTheme.iconWrapClass
                )}
              >
                <Gift className="w-8 h-8 animate-bounce" />
              </div>
            </div>
            <div className="space-y-1">
              <h3 className="font-heading font-black text-xl text-slate-800">
                Đang mở hộp quà #{(selectedBox ?? 0) + 1}...
              </h3>
              <p className="text-sm font-medium text-slate-500">
                Đợi một chút nhé, người bạn đồng hành bí ẩn sắp xuất hiện!
              </p>
            </div>
          </div>
        )}

        {step === "revealed" && claimedResult && (
          <div className="py-2 flex flex-col items-center text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
              <Star className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500" />
              <span>Đã Tự Động Ra Trận!</span>
            </div>

            {/* Revealed Pet Stage */}
            <div className="relative flex items-center justify-center">
              <div className="relative w-36 h-36 rounded-full bg-slate-50 border-2 border-slate-200 shadow-sm flex items-center justify-center p-4">
                {revealedSpriteId && (
                  <Image
                    src={getPetSpriteUrl(revealedSpriteId)}
                    alt={claimedResult.pet.name}
                    width={112}
                    height={112}
                    unoptimized
                    style={{ height: "auto" }}
                    className="w-24 sm:w-28 object-contain drop-shadow-md animate-[floatSlow_3s_ease-in-out_infinite]"
                  />
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-heading font-black text-2xl text-slate-800">
                {stage1Evolution?.name || claimedResult.pet.name}
              </h3>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {elementMeta && (
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-xs font-extrabold border",
                      elementMeta.className
                    )}
                  >
                    {elementMeta.label}
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {claimedResult.pet.evolution_stages} Cấp Tiến Hóa
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-500 max-w-md pt-1">
                Từ giờ mỗi khi bạn làm bài tập hoặc phát biểu nhận xu, thú cưng
                ra trận sẽ được tích lũy thêm EXP để lớn lên và tiến hóa!
              </p>
            </div>

            <div className="w-full pt-2 flex flex-col sm:flex-row gap-3">
              <Button3D
                href={AppRoutes.STUDENT.PETS}
                onClick={onClose}
                variant="blue"
                size="md"
                fullWidth
              >
                Xem Túi Thú Cưng
              </Button3D>
              <Button3D
                type="button"
                onClick={onClose}
                variant="yellow"
                size="md"
                fullWidth
              >
                Bắt Đầu Khám Phá
              </Button3D>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
