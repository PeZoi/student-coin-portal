"use client";

import React from "react";
import { CheckCircle2, Star } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { PetSpriteImage } from "@/components/ui/PetSpriteImage";
import { AppRoutes } from "@/constants";
import { STUDENT_MODAL_THEME } from "@/features/student/constants/modalTheme";
import { cn } from "@/lib/utils";
import { PurchasedPetSuccessState } from "../contexts/PetShopContext";

interface PetPurchaseSuccessModalProps {
  purchasedPet: PurchasedPetSuccessState | null;
  onClose: () => void;
}

export function PetPurchaseSuccessModal({
  purchasedPet,
  onClose,
}: PetPurchaseSuccessModalProps) {
  return (
    <Modal
      isOpen={Boolean(purchasedPet)}
      onClose={onClose}
      closeOnBackdrop={false}
      maxWidth="md"
      className={STUDENT_MODAL_THEME.frame}
    >
      {purchasedPet && (
        <>
          {/* Header đồng bộ */}
          <div className={STUDENT_MODAL_THEME.header}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className={cn(STUDENT_MODAL_THEME.title, "uppercase truncate")}>
                  Mua Thú Cưng Thành Công!
                </h2>
                <p className={cn(STUDENT_MODAL_THEME.subtitle, "truncate")}>
                  Con vừa có thêm một người bạn đồng hành mới rồi
                </p>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className={cn("p-5 sm:p-6 flex flex-col items-center text-center space-y-4 overflow-y-auto", STUDENT_MODAL_THEME.bodyBg)}>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200/80">
              <Star className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500" />
              <span>
                {purchasedPet.isActive
                  ? "Đã Tự Động Ra Trận!"
                  : "Đã Thêm Vào Túi Thú Cưng"}
              </span>
            </div>

            <div className="w-36 h-36 rounded-full bg-slate-50 border-2 border-slate-200 shadow-sm flex items-center justify-center p-4">
              <PetSpriteImage
                spriteId={purchasedPet.pet.spriteId}
                spriteTier={purchasedPet.pet.spriteTier ?? purchasedPet.pet.evolutions[0]?.spriteTier}
                alt={purchasedPet.pet.name}
                width={112}
                height={112}
                style={{ height: "auto" }}
                className="w-24 sm:w-28 object-contain will-change-transform animate-[floatSlow_3s_ease-in-out_infinite]"
              />
            </div>

            <div className="space-y-1">
              <h3 className="font-heading font-black text-2xl text-slate-800">
                {purchasedPet.pet.name}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-slate-500 max-w-sm">
                {purchasedPet.isActive
                  ? `${purchasedPet.pet.name} đã sẵn sàng đồng hành cùng con trong mọi bài tập nhận xu.`
                  : `${purchasedPet.pet.name} đang nghỉ ngơi trong Túi Thú Cưng. Con có thể chọn xuất trận bất cứ lúc nào!`}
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
                Tiếp Tục Mua Sắm
              </Button3D>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}
