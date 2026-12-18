"use client";

import { memo, useState } from "react";
import Image from "next/image";
import { Check, Loader2, Pencil, X } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { WHEEL_ASSETS } from "@/constants/wheel";
import {
  formatNumberInput,
  onlyNumberKeyDown,
  parseFormattedNumber,
} from "@/lib/utils";

interface InlinePriceEditorProps {
  priceCoins: number;
  disabled?: boolean;
  onSavePrice: (newPrice: number) => Promise<boolean> | void;
}

/**
 * Component hiển thị giá xu & cho phép chỉnh giá nhanh trực tiếp trên Card
 */
export const InlinePriceEditor = memo(function InlinePriceEditor({
  priceCoins,
  disabled = false,
  onSavePrice,
}: InlinePriceEditorProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [draftPrice, setDraftPrice] = useState(priceCoins);

  const startEditing = () => {
    if (disabled || isSaving) return;
    setDraftPrice(priceCoins);
    setIsEditing(true);
  };

  const commitSave = async () => {
    if (isSaving) return;
    if (draftPrice === priceCoins) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      const result = await onSavePrice(draftPrice);
      if (result !== false) {
        setIsEditing(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const cancelEditing = () => {
    if (isSaving) return;
    setDraftPrice(priceCoins);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-1.5">
        <div className="relative w-28">
          <input
            type="text"
            inputMode="numeric"
            autoFocus
            disabled={isSaving}
            aria-label="Giá xu mới"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void commitSave();
                return;
              }
              if (e.key === "Escape") {
                e.preventDefault();
                cancelEditing();
                return;
              }
              onlyNumberKeyDown(e);
            }}
            value={formatNumberInput(draftPrice)}
            onChange={(e) =>
              setDraftPrice(parseFormattedNumber(e.target.value))
            }
            className="w-full h-8 pl-2.5 pr-7 rounded-lg bg-white border border-[#0A62D6] text-xs font-bold text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0A62D6]/20 disabled:opacity-60"
          />
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-amber-600 pointer-events-none">
            xu
          </span>
        </div>

        <Tooltip content="Lưu giá mới" side="top">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void commitSave()}
            aria-label="Lưu giá mới"
            className="w-7 h-7 rounded-lg bg-[#0A62D6] hover:bg-[#0851B3] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </Tooltip>

        <Tooltip content="Hủy sửa giá" side="top">
          <button
            type="button"
            disabled={isSaving}
            onClick={cancelEditing}
            aria-label="Hủy sửa giá"
            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </Tooltip>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1 shrink-0">
      <div className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-amber-50 border border-amber-200/80 text-xs font-bold text-[#B45309] tabular-nums shrink-0">
        <Image
          src={WHEEL_ASSETS.COIN}
          alt="Xu"
          width={14}
          height={14}
          unoptimized
          className="w-3.5 h-3.5 object-contain shrink-0"
        />
        <span>{priceCoins.toLocaleString("vi-VN")} xu</span>
      </div>

      {!disabled && (
        <Tooltip content="Chỉnh giá nhanh" side="top">
          <button
            type="button"
            onClick={startEditing}
            aria-label="Chỉnh giá nhanh"
            className="w-6 h-6 rounded-md text-slate-400 hover:text-[#0A62D6] hover:bg-[#EAF2FF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Pencil className="w-3 h-3" aria-hidden="true" />
          </button>
        </Tooltip>
      )}
    </div>
  );
});
