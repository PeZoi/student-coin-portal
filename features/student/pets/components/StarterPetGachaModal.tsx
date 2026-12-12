"use client";

import React from "react";
import Image from "next/image";
import { PawPrint, Sparkles, Star, X } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { AppRoutes, getPetSpriteUrl } from "@/constants";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { cn } from "@/lib/utils";
import { useStarterPetGacha } from "../hooks/useStarterPetGacha";
import { StarterGachaResult } from "../types";

const GIFT_BOX_THEMES = [
  {
    id: 0,
    label: "Hộp #1",
    cardClass:
      "bg-gradient-to-b from-rose-50 via-pink-50/75 to-white border-rose-300 border-b-rose-400 hover:border-rose-400 shadow-[0_8px_18px_rgba(244,63,94,0.12)]",
    badgeClass: "bg-rose-500 text-white border-rose-600/30",
    glowClass: "bg-rose-300/45",
    ctaClass:
      "bg-white text-rose-600 border-rose-200 group-hover:bg-rose-500 group-hover:text-white group-hover:border-rose-500",
    sparkleClass: "text-rose-400",
    focusClass: "focus:ring-rose-200/80",
  },
  {
    id: 1,
    label: "Hộp #2",
    cardClass:
      "bg-gradient-to-b from-sky-50 via-blue-50/75 to-white border-sky-300 border-b-sky-400 hover:border-sky-400 shadow-[0_8px_18px_rgba(14,165,233,0.12)]",
    badgeClass: "bg-sky-500 text-white border-sky-600/30",
    glowClass: "bg-sky-300/45",
    ctaClass:
      "bg-white text-sky-600 border-sky-200 group-hover:bg-sky-500 group-hover:text-white group-hover:border-sky-500",
    sparkleClass: "text-sky-400",
    focusClass: "focus:ring-sky-200/80",
  },
  {
    id: 2,
    label: "Hộp #3",
    cardClass:
      "bg-gradient-to-b from-amber-50 via-yellow-50/75 to-white border-amber-300 border-b-amber-400 hover:border-amber-400 shadow-[0_8px_18px_rgba(245,158,11,0.14)]",
    badgeClass: "bg-amber-500 text-white border-amber-600/30",
    glowClass: "bg-amber-300/50",
    ctaClass:
      "bg-white text-amber-700 border-amber-200 group-hover:bg-amber-500 group-hover:text-white group-hover:border-amber-500",
    sparkleClass: "text-amber-400",
    focusClass: "focus:ring-amber-200/80",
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
  const isRevealed = step === "revealed" && Boolean(claimedResult);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnBackdrop={isRevealed}
      disabled={!isRevealed}
      maxWidth="lg"
      className={STUDENT_MODAL_THEME.frame}
    >
      {/* Header đồng bộ */}
      <div className={STUDENT_MODAL_THEME.header}>
        <div className="flex items-center gap-3 min-w-0">
          {isRevealed ? (
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 border-2 border-amber-200 text-white flex items-center justify-center shrink-0 shadow-xs">
              <PawPrint className="w-5 h-5" />
            </div>
          ) : (
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-amber-100 to-amber-200/80 border-2 border-amber-300 flex items-center justify-center shrink-0 shadow-xs p-1.5">
              <Image
                src={WHEEL_ASSETS.GIFT}
                alt="Hộp quà thú cưng"
                width={32}
                height={32}
                unoptimized
                style={{ height: "auto" }}
                className="w-8 object-contain drop-shadow-xs"
              />
            </div>
          )}
          <div className="min-w-0">
            <h2 className={cn(STUDENT_MODAL_THEME.title, "uppercase truncate")}>
              {isRevealed
                ? "Nhận Thú Cưng Thành Công!"
                : "Quà Chào Mừng Thành Viên Mới!"}
            </h2>
            <p className={cn(STUDENT_MODAL_THEME.subtitle, "truncate")}>
              {isRevealed
                ? "Người bạn đồng hành đầu tiên của bạn đã sẵn sàng ra trận"
                : "Chọn 1 hộp quà bí ẩn để nhận Thú cưng đầu tiên hoàn toàn miễn phí"}
            </p>
          </div>
        </div>

        {isRevealed && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp quà thú cưng"
            className={STUDENT_MODAL_THEME.closeButton}
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        )}
      </div>

      {/* Body */}
      <div
        className={cn(
          "relative p-4 sm:p-6 overflow-y-auto",
          STUDENT_MODAL_THEME.bodyBg
        )}
      >
        {step === "pick" && (
          <div className="space-y-4 sm:space-y-5">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 text-amber-900 text-xs font-heading font-black uppercase tracking-wide border border-amber-300 shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Gacha Thú Cưng Khởi Đầu</span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-amber-950/80 max-w-md mx-auto leading-relaxed">
                Chạm vào 1 trong 3 hộp quà bí mật bên dưới để khám phá người bạn
                đồng hành dành riêng cho bạn nhé!
              </p>
            </div>

            {/* 3 Mystery Gift Boxes (3D Toy Cards) */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 py-1">
              {GIFT_BOX_THEMES.map((box, index) => (
                <button
                  key={box.id}
                  type="button"
                  onClick={() => handleSelectBox(index)}
                  className={cn(
                    "group relative flex flex-col items-center justify-between rounded-3xl border-2 border-b-[6px] px-2.5 py-3.5 sm:px-4 sm:py-4 transition-all duration-200 cursor-pointer overflow-hidden",
                    "hover:-translate-y-1.5 active:translate-y-1 active:border-b-2 focus:outline-none focus:ring-4",
                    box.cardClass,
                    box.focusClass
                  )}
                >
                  {/* Viền bóng phía trên */}
                  <div className="absolute top-0 inset-x-3 h-[2px] bg-white/90 rounded-full pointer-events-none" />

                  {/* Sao trang trí */}
                  <Star
                    className={cn(
                      "w-3 h-3 fill-current absolute top-3 left-2.5 opacity-60 group-hover:scale-125 transition-transform pointer-events-none",
                      box.sparkleClass
                    )}
                  />
                  <Sparkles
                    className={cn(
                      "w-3.5 h-3.5 absolute top-3 right-2.5 opacity-60 group-hover:rotate-12 transition-transform pointer-events-none",
                      box.sparkleClass
                    )}
                  />

                  {/* Badge số thứ tự hộp */}
                  <span
                    className={cn(
                      "relative z-10 px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-heading font-black border shadow-2xs",
                      box.badgeClass
                    )}
                  >
                    {box.label}
                  </span>

                  {/* Ảnh hộp quà 3D + Hào quang + Bóng đổ */}
                  <div className="relative my-2.5 sm:my-3 flex flex-col items-center justify-center">
                    <div
                      className={cn(
                        "absolute inset-0 rounded-full blur-lg opacity-75 group-hover:opacity-100 transition-opacity pointer-events-none",
                        box.glowClass
                      )}
                    />
                    <Image
                      src={WHEEL_ASSETS.GIFT}
                      alt={box.label}
                      width={84}
                      height={84}
                      unoptimized
                      style={{ height: "auto" }}
                      className="relative z-10 w-14 sm:w-20 object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.18)] group-hover:scale-110 group-hover:animate-[shake_0.6s_ease-in-out_infinite] transition-transform duration-200"
                    />
                    <div className="w-11 sm:w-14 h-2 rounded-full bg-black/10 blur-[1.5px] mt-1 pointer-events-none" />
                  </div>

                  {/* Mini CTA Pill */}
                  <span
                    className={cn(
                      "relative z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] sm:text-xs font-heading font-extrabold transition-colors shadow-2xs",
                      box.ctaClass
                    )}
                  >
                    <span>Mở ngay</span>
                  </span>
                </button>
              ))}
            </div>

            {/* Footer Tip nhẹ nhàng */}
            <div className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-amber-900 text-xs font-bold text-center">
              <PawPrint className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                100% nhận thú cưng miễn phí và tự động ra trận cùng bạn!
              </span>
            </div>
          </div>
        )}

        {step === "opening" && (
          <div className="py-8 sm:py-10 flex flex-col items-center justify-center text-center space-y-4">
            <div className="relative flex items-center justify-center">
              <div className="absolute -inset-4 rounded-full bg-amber-300/40 blur-2xl animate-pulse pointer-events-none" />
              <Star className="w-4 h-4 text-amber-400 fill-amber-400 absolute -top-2 -left-4 animate-bounce pointer-events-none" />
              <Sparkles className="w-5 h-5 text-orange-400 absolute -top-1 -right-4 animate-pulse pointer-events-none" />
              <div
                className={cn(
                  "relative w-32 h-32 rounded-[28px] border-2 border-b-[6px] flex items-center justify-center p-4 animate-[shake_0.45s_ease-in-out_infinite]",
                  activeBoxTheme.cardClass
                )}
              >
                <Image
                  src={WHEEL_ASSETS.GIFT}
                  alt={`Đang mở ${activeBoxTheme.label}`}
                  width={96}
                  height={96}
                  unoptimized
                  style={{ height: "auto" }}
                  className="w-24 object-contain drop-shadow-[0_10px_18px_rgba(245,158,11,0.3)] animate-bounce"
                />
              </div>
            </div>
            <div className="space-y-1">
              <h3 className="font-heading font-black text-xl text-amber-950">
                Đang mở {activeBoxTheme.label}...
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-amber-900/75">
                Đợi một chút nhé, người bạn đồng hành bí ẩn sắp xuất hiện!
              </p>
            </div>
          </div>
        )}

        {step === "revealed" && claimedResult && (
          <div className="py-1 flex flex-col items-center text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-heading font-extrabold border border-emerald-200 shadow-2xs">
              <Star className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500" />
              <span>Đã Tự Động Ra Trận!</span>
            </div>

            {/* Revealed Pet Stage */}
            <div className="relative flex flex-col items-center justify-center py-1">
              <div className="absolute -inset-3 rounded-full bg-amber-300/35 blur-2xl pointer-events-none" />
              <Star className="w-4 h-4 text-amber-400 fill-amber-400 absolute top-1 left-2 animate-pulse pointer-events-none" />
              <Sparkles className="w-5 h-5 text-orange-400 absolute top-0 right-1 animate-bounce pointer-events-none" />

              <div className="relative w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-gradient-to-b from-amber-50 via-orange-50/75 to-white border-[3px] border-amber-300 shadow-[0_10px_28px_rgba(245,158,11,0.22),inset_0_2px_6px_rgba(255,255,255,0.9)] flex items-center justify-center p-4">
                {revealedSpriteId && (
                  <Image
                    src={getPetSpriteUrl(revealedSpriteId)}
                    alt={claimedResult.pet.name}
                    width={116}
                    height={116}
                    unoptimized
                    style={{ height: "auto" }}
                    className="w-24 sm:w-28 object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.18)] animate-[floatSlow_3s_ease-in-out_infinite]"
                  />
                )}
              </div>
              <div className="w-24 h-2.5 rounded-full bg-amber-900/10 blur-[2px] mt-2 pointer-events-none" />
            </div>

            <div className="space-y-2 w-full">
              <h3 className="font-heading font-black text-2xl sm:text-[26px] text-amber-950 tracking-tight">
                {stage1Evolution?.name || claimedResult.pet.name}
              </h3>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {elementMeta && (
                  <span
                    className={cn(
                      "px-3 py-0.5 rounded-full text-xs font-extrabold border shadow-2xs",
                      elementMeta.className
                    )}
                  >
                    {elementMeta.label}
                  </span>
                )}
                <span className="px-3 py-0.5 rounded-full text-xs font-extrabold bg-amber-100/80 text-amber-900 border border-amber-300 shadow-2xs">
                  {claimedResult.pet.evolution_stages} Cấp Tiến Hóa
                </span>
              </div>
              <div className="flex items-start gap-2 text-left px-3.5 py-2.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 max-w-md mx-auto mt-1">
                <PawPrint className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-[13px] font-semibold text-amber-900/85 leading-relaxed">
                  Mỗi khi bạn làm bài tập hoặc phát biểu nhận xu, thú cưng ra
                  trận sẽ được tích lũy thêm EXP để lớn lên và tiến hóa!
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer đồng bộ khi nhận thành công để học sinh tự bấm tắt */}
      {isRevealed && (
        <div
          className={cn(
            STUDENT_MODAL_THEME.footer,
            "flex-col sm:flex-row gap-2.5 sm:gap-3"
          )}
        >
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
      )}
    </Modal>
  );
}
