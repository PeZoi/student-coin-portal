"use client";

import { memo } from "react";
import Image from "next/image";
import { Loader2, ReceiptText, Search } from "lucide-react";
import { Pagination } from "@/components/ui/Pagination";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TeacherSelect,
  TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import { WHEEL_ASSETS } from "@/constants";
import { cn } from "@/lib/utils";
import { usePetPurchaseHistory } from "../hooks/usePetPurchaseHistory";
import { PetPurchaseItemType } from "../types";
import { PurchaseHistoryMobileCard, PurchaseHistoryRow } from "./PurchaseHistoryRow";

const TYPE_FILTER_OPTIONS: TeacherSelectOption[] = [
  { label: "Tất cả giao dịch", value: "all" },
  { label: "Thú cưng Pokémon", value: "pet" },
  { label: "Thực phẩm nuôi thú", value: "food" },
];

export const PurchaseHistoryTabPanel = memo(function PurchaseHistoryTabPanel() {
  const {
    paginatedHistory,
    totalItems,
    totalCoinsSpent,
    totalHistoryPages,
    historyPage,
    setHistoryPage,
    historyPageSize,
    setHistoryPageSize,
    historySearch,
    setHistorySearch,
    historyTypeFilter,
    setHistoryTypeFilter,
    historyClassFilter,
    setHistoryClassFilter,
    classOptions,
    isLoadingHistory,
    isFetchingHistory,
  } = usePetPurchaseHistory();

  return (
    <div className="space-y-4">
      {/* 1. Thanh Tìm kiếm, Lọc & Thống kê nhanh */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          {/* Ô tìm kiếm */}
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Tìm theo tên, SĐT học sinh, lớp, thú cưng hoặc thực phẩm..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all"
            />
          </div>

          {/* Bộ lọc loại mặt hàng */}
          <div className="w-full sm:w-[200px] shrink-0">
            <TeacherSelect
              size="sm"
              options={TYPE_FILTER_OPTIONS}
              value={historyTypeFilter}
              onChange={(val) =>
                setHistoryTypeFilter(val as "all" | PetPurchaseItemType)
              }
            />
          </div>

          {/* Bộ lọc theo lớp học */}
          <div className="w-full sm:w-[175px] shrink-0">
            <TeacherSelect
              size="sm"
              options={classOptions}
              value={historyClassFilter}
              onChange={setHistoryClassFilter}
            />
          </div>
        </div>

        {/* Tổng kết nhanh (chính xác trên toàn bộ các trang khớp bộ lọc) */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-600">
          {isFetchingHistory && (
            <Loader2
              className="w-3.5 h-3.5 animate-spin text-[#0A62D6] shrink-0"
              aria-hidden="true"
            />
          )}
          <span>
            Tìm thấy:{" "}
            <strong className="text-[#0F172A] tabular-nums">
              {totalItems.toLocaleString("vi-VN")}
            </strong>{" "}
            giao dịch
          </span>
          <span className="text-slate-300">•</span>
          <span className="inline-flex items-center gap-1.5 text-amber-800">
            <Image
              src={WHEEL_ASSETS.COIN}
              alt="Xu"
              width={16}
              height={16}
              unoptimized
              className="w-4 h-4 object-contain shrink-0"
            />
            <strong className="text-amber-900 tabular-nums">
              {totalCoinsSpent.toLocaleString("vi-VN")}
            </strong>{" "}
            xu
          </span>
        </div>
      </div>

      {/* 2. Bảng Danh sách Giao dịch */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
        {isLoadingHistory && paginatedHistory.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <Loader2
              className="w-7 h-7 animate-spin text-[#0A62D6] mx-auto mb-3"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-slate-600">
              Đang tải lịch sử mua thú cưng và thực phẩm...
            </p>
          </div>
        ) : paginatedHistory.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-400 mb-3.5">
              <ReceiptText className="w-7 h-7" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[#0F172A]">
              Không tìm thấy giao dịch mua nào
            </h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              Không có dữ liệu phù hợp với từ khóa hoặc bộ lọc hiện tại. Thử đổi
              tiêu chí tìm kiếm khác.
            </p>
          </div>
        ) : (
          <div
            className={cn(
              "transition-opacity",
              isFetchingHistory && "opacity-70"
            )}
          >
            {/* Mobile Card List (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {paginatedHistory.map((tx) => (
                <PurchaseHistoryMobileCard key={tx.id} tx={tx} />
              ))}
            </div>

            {/* Desktop Table (>= md — giữ nguyên 100%) */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="min-w-[160px] select-none">
                      Thời gian
                    </TableHead>
                    <TableHead className="min-w-[220px] select-none">
                      Học sinh
                    </TableHead>
                    <TableHead className="min-w-[140px] select-none">
                      Loại mặt hàng
                    </TableHead>
                    <TableHead className="min-w-[220px] select-none">
                      Sản phẩm mua
                    </TableHead>
                    <TableHead align="right" className="min-w-[140px] select-none">
                      Tổng xu
                    </TableHead>
                    <TableHead align="center" className="w-[140px] min-w-[140px] select-none">
                      Trạng thái
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedHistory.map((tx) => (
                    <PurchaseHistoryRow key={tx.id} tx={tx} />
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* 3. Phân trang */}
        {totalItems > 0 && (
          <div className="p-4 border-t border-[#E2E8F0] bg-slate-50/40">
            <Pagination
              currentPage={historyPage}
              totalPages={totalHistoryPages}
              pageSize={historyPageSize}
              totalItems={totalItems}
              onPageChange={setHistoryPage}
              onPageSizeChange={setHistoryPageSize}
              itemLabel="giao dịch"
            />
          </div>
        )}
      </div>
    </div>
  );
});
