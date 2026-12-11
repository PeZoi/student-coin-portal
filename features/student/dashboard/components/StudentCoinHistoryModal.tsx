"use client";

import Image from "next/image";
import {
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  History,
  Loader2,
  X,
} from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { Modal, ModalBody } from "@/components/ui/modal";
import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useStudentCoinHistoryInfinite } from "../hooks/useStudentCoinHistoryInfinite";

interface StudentCoinHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function StudentCoinHistoryModal({
  isOpen,
  onClose,
}: StudentCoinHistoryModalProps) {
  const {
    currentCoins,
    totalEarnedCoins,
    totalCount,
    transactions,
    hasMore,
    isInitialLoading,
    isLoadingMore,
    isError,
    containerRef,
    sentinelRef,
    mutate,
  } = useStudentCoinHistoryInfinite(isOpen);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      className="rounded-[28px] border-4 border-sky-200/95 shadow-[0_24px_60px_rgba(0,25,80,0.45)] overflow-hidden"
    >
      {/* Header phong cách học sinh */}
      <div className="bg-gradient-to-r from-[#0C5FD6] via-[#1573EB] to-[#268DFF] px-5 py-4 flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/18 border border-white/30 flex items-center justify-center shrink-0 shadow-inner">
            <Image
              src="/pig.webp"
              alt="Heo Đất"
              width={32}
              height={32}
              unoptimized
              style={{ height: "auto" }}
              className="w-8 object-contain drop-shadow-sm select-none pointer-events-none"
            />
          </div>
          <div className="min-w-0">
            <h2 className="font-heading font-black text-lg sm:text-xl text-white tracking-wide truncate">
              Nhật ký xu Heo Đất
            </h2>
            <p className="text-xs text-sky-100 font-medium truncate">
              Theo dõi chi tiết các lượt cộng xu làm bài, nhận thưởng và đổi quà của bé
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cửa sổ"
          className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4 stroke-[3]" />
        </button>
      </div>

      <ModalBody className="space-y-4 bg-gradient-to-b from-sky-50/45 to-white">
        {/* 2 Thẻ tóm tắt số dư */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-50 via-amber-50/80 to-orange-50 border-2 border-amber-200/90 flex items-center gap-3 shadow-2xs">
            <div className="w-11 h-11 rounded-2xl bg-white border border-amber-200 flex items-center justify-center shrink-0 shadow-xs">
              <Image
                src="/pig.webp"
                alt="Số dư Heo Đất"
                width={30}
                height={30}
                unoptimized
                style={{ height: "auto" }}
                className="w-7.5 object-contain select-none pointer-events-none"
              />
            </div>
            <div>
              <div className="text-[11px] font-heading font-extrabold text-amber-700 uppercase tracking-wider">
                Số dư hiện tại
              </div>
              <div className="text-lg sm:text-xl font-heading font-black text-[#451A03] tabular-nums">
                {currentCoins.toLocaleString("vi-VN")} xu
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-sky-50 via-blue-50/80 to-indigo-50/60 border-2 border-sky-200/90 flex items-center gap-3 shadow-2xs">
            <div className="w-11 h-11 rounded-2xl bg-white border border-sky-200 flex items-center justify-center shrink-0 shadow-xs">
              <Image
                src="/coin.webp"
                alt="Tổng xu tích lũy"
                width={28}
                height={28}
                unoptimized
                style={{ height: "auto" }}
                className="w-7 object-contain select-none pointer-events-none"
              />
            </div>
            <div>
              <div className="text-[11px] font-heading font-extrabold text-[#0A62D6] uppercase tracking-wider">
                Tổng xu tích lũy
              </div>
              <div className="text-lg sm:text-xl font-heading font-black text-[#0F172A] tabular-nums">
                {totalEarnedCoins.toLocaleString("vi-VN")} xu
              </div>
            </div>
          </div>
        </div>

        {/* Danh sách biến động xu (Infinite Scroll) */}
        <div className="rounded-2xl border-2 border-sky-100 overflow-hidden bg-white shadow-2xs">
          <div className="px-4 py-2.5 bg-gradient-to-r from-sky-50/90 to-blue-50/60 border-b border-sky-100 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-heading font-extrabold text-[#0A62D6]">
              <History className="w-3.5 h-3.5" />
              <span>Lịch sử giao dịch</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white border border-sky-200 text-[11px] font-heading font-extrabold text-[#0A62D6] tabular-nums">
              {totalCount} lượt
            </span>
          </div>

          <div
            ref={containerRef}
            className="max-h-[360px] overflow-y-auto divide-y divide-slate-100"
          >
            {isInitialLoading ? (
              <div className="p-4 space-y-3 animate-pulse">
                {[1, 2, 3, 4].map((idx) => (
                  <div key={idx} className="h-14 rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : isError ? (
              <div className="py-10 px-4 text-center space-y-2">
                <p className="text-xs font-bold text-rose-600">
                  Không thể tải nhật ký xu Heo Đất lúc này.
                </p>
                <Button3D
                  variant="blue"
                  size="sm"
                  onClick={() => void mutate()}
                >
                  Thử lại
                </Button3D>
              </div>
            ) : transactions.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-1.5">
                <p className="text-sm font-heading font-extrabold text-slate-700">
                  Chưa có giao dịch xu nào
                </p>
                <p className="text-xs text-slate-500">
                  Hãy hoàn thành bài tập hoặc tham gia vòng quay để tích xu vào Heo Đất nhé!
                </p>
              </div>
            ) : (
              <>
                {transactions.map((tx) => {
                  const isPositive = tx.amount >= 0;
                  return (
                    <div
                      key={tx.id}
                      className="px-4 py-3 flex items-start justify-between gap-3 hover:bg-sky-50/40 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={cn(
                            "w-9 h-9 rounded-xl border-2 flex items-center justify-center shrink-0 mt-0.5",
                            isPositive
                              ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                              : "bg-rose-50 text-rose-500 border-rose-200"
                          )}
                        >
                          {isPositive ? (
                            <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                          ) : (
                            <ArrowDownRight className="w-4 h-4 stroke-[2.5]" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-heading font-bold text-[#0F172A] leading-snug">
                            {tx.description || "Giao dịch xu Heo Đất"}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 font-medium">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>
                                {formatDateTime(
                                  tx.created_at,
                                  "HH:mm dd/MM/yyyy",
                                  ""
                                )}
                              </span>
                            </span>
                            <span>·</span>
                            <span className="tabular-nums text-slate-500 font-semibold">
                              Số dư sau: {tx.balance_after.toLocaleString("vi-VN")} xu
                            </span>
                          </div>
                        </div>
                      </div>

                      <div
                        className={cn(
                          "px-2.5 py-1 rounded-full border text-xs sm:text-sm font-heading font-black tabular-nums shrink-0",
                          isPositive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-600 border-rose-200"
                        )}
                      >
                        {isPositive ? "+" : ""}
                        {tx.amount.toLocaleString("vi-VN")} xu
                      </div>
                    </div>
                  );
                })}

                <div ref={sentinelRef} className="h-1" />
                {isLoadingMore && (
                  <div className="py-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0A62D6]" />
                    <span>Đang tải thêm giao dịch...</span>
                  </div>
                )}
                {!hasMore && transactions.length > 0 && (
                  <div className="py-2.5 text-center text-[11px] text-slate-400 font-medium">
                    Đã hiển thị toàn bộ nhật ký xu
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </ModalBody>

      {/* Footer phong cách học sinh */}
      <div className="px-5 py-3.5 bg-slate-50/80 border-t border-sky-100 flex justify-end shrink-0">
        <Button3D
          variant="blue"
          size="sm"
          onClick={onClose}
          className="px-6"
        >
          Đóng
        </Button3D>
      </div>
    </Modal>
  );
}
