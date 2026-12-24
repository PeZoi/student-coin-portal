"use client";

import { memo } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Clock,
  PawPrint,
  Phone,
  UtensilsCrossed,
} from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";
import { PetSpriteImage } from "@/components/ui/PetSpriteImage";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import { getItemSpriteUrl, WHEEL_ASSETS } from "@/constants";
import { StudentClassBadge } from "@/features/teacher/student-management/components/StudentBadges";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { PetPurchaseHistoryItem } from "../types";

interface PurchaseHistoryRowProps {
  tx: PetPurchaseHistoryItem;
}

export const PurchaseHistoryRow = memo(function PurchaseHistoryRow({
  tx,
}: PurchaseHistoryRowProps) {
  const isPet = tx.itemType === "pet";
  const foodSpriteUrl = !isPet && tx.itemFilename ? getItemSpriteUrl(tx.itemFilename) : null;

  return (
    <TableRow className="transition-colors hover:bg-slate-50/70">
      {/* Cột 1: Thời gian */}
      <TableCell className="py-3.5 px-4">
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-medium tabular-nums">
            {formatDate(tx.purchasedAt, "HH:mm - dd/MM/yyyy")}
          </span>
        </div>
      </TableCell>

      {/* Cột 2: Học sinh */}
      <TableCell className="py-3.5 px-4">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-full bg-slate-100 border border-slate-200 shadow-2xs overflow-hidden shrink-0">
            {tx.studentAvatar ? (
              <Image
                src={tx.studentAvatar}
                alt={tx.studentName}
                fill
                sizes="40px"
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-bold text-xs text-slate-500">
                {tx.studentName.slice(0, 1)}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#0F172A] truncate">
              <StudentDisplayName name={tx.studentName} />
            </p>
            <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-0.5">
              {tx.studentPhone ? (
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{tx.studentPhone}</span>
                </div>
              ) : null}

              <StudentClassBadge className={tx.className} size="sm" />
            </div>
          </div>
        </div>
      </TableCell>

      {/* Cột 3: Loại mặt hàng */}
      <TableCell className="py-3.5 px-4">
        {isPet ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-blue-50 border border-blue-200/80 text-[#0A62D6] text-xs font-bold whitespace-nowrap">
            <PawPrint className="w-3.5 h-3.5 shrink-0" />
            <span>Thú cưng</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-bold whitespace-nowrap">
            <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" />
            <span>Thực phẩm</span>
          </span>
        )}
      </TableCell>

      {/* Cột 4: Sản phẩm mua */}
      <TableCell className="py-3.5 px-4">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "relative w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden shadow-2xs",
              isPet
                ? "bg-amber-50/70 border-amber-200/80"
                : "bg-sky-50/70 border-sky-200/80"
            )}
          >
            {isPet && tx.itemSpriteId ? (
              <PetSpriteImage
                spriteId={tx.itemSpriteId}
                alt={tx.itemName}
                fill
                sizes="44px"
                className="object-contain p-1.5 drop-shadow-xs"
              />
            ) : (
              foodSpriteUrl && (
                <Image
                  src={foodSpriteUrl}
                  alt={tx.itemName}
                  fill
                  sizes="44px"
                  unoptimized
                  className="object-contain p-1.5 drop-shadow-xs"
                />
              )
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#0F172A] truncate">
                {tx.itemName}
              </span>
              {tx.quantity > 1 && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-extrabold tabular-nums shrink-0">
                  x{tx.quantity}
                </span>
              )}
            </div>
          </div>
        </div>
      </TableCell>

      {/* Cột 5: Tổng xu */}
      <TableCell className="py-3.5 px-4 text-right">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 font-black text-sm tabular-nums whitespace-nowrap">
          <Image
            src={WHEEL_ASSETS.COIN}
            alt="Xu"
            width={16}
            height={16}
            unoptimized
            className="w-4 h-4 object-contain shrink-0"
          />
          <span>{tx.totalCoins.toLocaleString("vi-VN")} xu</span>
        </span>
      </TableCell>

      {/* Cột 6: Trạng thái */}
      <TableCell className="w-[140px] min-w-[140px] py-3.5 px-4 text-center whitespace-nowrap">
        <span className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold whitespace-nowrap shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="whitespace-nowrap">Thành công</span>
        </span>
      </TableCell>
    </TableRow>
  );
});

/**
 * Thẻ giao dịch mua thú cưng / thực phẩm dành riêng cho Mobile (< md)
 */
export const PurchaseHistoryMobileCard = memo(function PurchaseHistoryMobileCard({
  tx,
}: PurchaseHistoryRowProps) {
  const isPet = tx.itemType === "pet";
  const foodSpriteUrl = !isPet && tx.itemFilename ? getItemSpriteUrl(tx.itemFilename) : null;

  return (
    <div className="p-3.5 bg-white space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-9 h-9 rounded-full bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
            {tx.studentAvatar ? (
              <Image
                src={tx.studentAvatar}
                alt={tx.studentName}
                fill
                sizes="36px"
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-bold text-xs text-slate-500">
                {tx.studentName.slice(0, 1)}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <StudentDisplayName
                name={tx.studentName}
                className="text-sm font-bold text-[#0F172A] truncate"
              />
              <StudentClassBadge className={tx.className} size="sm" />
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5 tabular-nums">
              <Clock className="w-3 h-3 shrink-0" />
              <span>{formatDate(tx.purchasedAt, "HH:mm - dd/MM/yyyy")}</span>
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-900 font-black text-xs tabular-nums whitespace-nowrap shrink-0">
          <Image
            src={WHEEL_ASSETS.COIN}
            alt="Xu"
            width={14}
            height={14}
            unoptimized
            className="w-3.5 h-3.5 object-contain shrink-0"
          />
          <span>{tx.totalCoins.toLocaleString("vi-VN")} xu</span>
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={cn(
              "relative w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden",
              isPet
                ? "bg-amber-50/70 border-amber-200/80"
                : "bg-sky-50/70 border-sky-200/80"
            )}
          >
            {isPet && tx.itemSpriteId ? (
              <PetSpriteImage
                spriteId={tx.itemSpriteId}
                alt={tx.itemName}
                fill
                sizes="40px"
                className="object-contain p-1"
              />
            ) : (
              foodSpriteUrl && (
                <Image
                  src={foodSpriteUrl}
                  alt={tx.itemName}
                  fill
                  sizes="40px"
                  unoptimized
                  className="object-contain p-1"
                />
              )
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#0F172A] truncate">
                {tx.itemName}
              </span>
              {tx.quantity > 1 && (
                <span className="px-1.5 py-0.2 rounded bg-slate-200/80 text-slate-700 text-[10px] font-extrabold tabular-nums shrink-0">
                  x{tx.quantity}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              {isPet ? "Thú cưng" : "Thực phẩm"}
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold shrink-0">
          <CheckCircle2 className="w-3 h-3" />
          <span>Thành công</span>
        </span>
      </div>
    </div>
  );
});
