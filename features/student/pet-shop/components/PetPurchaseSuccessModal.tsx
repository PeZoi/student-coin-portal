"use client";

import React from "react";
import Image from "next/image";
import { CheckCircle2, Star } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal } from "@/components/ui/modal";
import { AppRoutes, getPetSpriteUrl } from "@/constants";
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
      className="rounded-[24px] border border-slate-200 shadow-xl"
    >
      {purchasedPet && (
        <>
          {/* Header dịu nhẹ, sạch sẽ */}
          <div className="bg-white border-b border-slate-100 px-5 py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-heading font-black text-lg sm:text-xl text-slate-800 tracking-wide truncate">
                Mua Thú Cưng Thành Công!
              </h2>
              <p className="text-xs font-medium text-slate-500 truncate">
                Chúc mừng bạn đã có thêm một người bạn đồng hành mới
              </p>
            </div>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-6 bg-white flex flex-col items-center text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200/80">
              <Star className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500" />
              <span>
                {purchasedPet.isActive
                  ? "Đã Tự Động Ra Trận!"
                  : "Đã Thêm Vào Túi Thú Cưng"}
              </span>
            </div>

            <div className="w-36 h-36 rounded-full bg-slate-50 border-2 border-slate-200 shadow-sm flex items-center justify-center p-4">
              <Image
                src={getPetSpriteUrl(purchasedPet.pet.spriteId)}
                alt={purchasedPet.pet.name}
                width={112}
                height={112}
                unoptimized
                style={{ height: "auto" }}
                className="w-24 sm:w-28 object-contain drop-shadow-sm animate-[floatSlow_3s_ease-in-out_infinite]"
              />
            </div>

            <div className="space-y-1">
              <h3 className="font-heading font-black text-2xl text-slate-800">
                {purchasedPet.pet.name}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-slate-500 max-w-sm">
                {purchasedPet.isActive
                  ? `${purchasedPet.pet.name} đã sẵn sàng đồng hành cùng bạn trong mọi nhiệm vụ nhận xu.`
                  : `${purchasedPet.pet.name} đang nghỉ ngơi trong Túi Thú Cưng. Bạn có thể chọn xuất trận bất cứ lúc nào!`}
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
