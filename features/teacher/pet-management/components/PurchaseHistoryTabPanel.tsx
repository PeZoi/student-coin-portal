"use client";

import Image from "next/image";
import {
  CheckCircle2,
  Clock,
  PawPrint,
  Phone,
  ReceiptText,
  Search,
  UtensilsCrossed,
} from "lucide-react";
import { StudentClassBadge } from "@/features/teacher/student-management/components/StudentBadges";
import { Pagination } from "@/components/ui/Pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TeacherSelect, TeacherSelectOption } from "@/components/ui/TeacherSelect";
import { getItemSpriteUrl, getPetSpriteUrl } from "@/constants";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { PetPurchaseHistoryItem, PetPurchaseItemType } from "../types";

interface PurchaseHistoryTabPanelProps {
  history: PetPurchaseHistoryItem[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  searchQuery: string;
  typeFilter: "all" | PetPurchaseItemType;
  classFilter: string;
  classOptions: TeacherSelectOption[];
  onSearchChange: (val: string) => void;
  onTypeFilterChange: (val: "all" | PetPurchaseItemType) => void;
  onClassFilterChange: (val: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

const TYPE_FILTER_OPTIONS: TeacherSelectOption[] = [
  { label: "Tất cả giao dịch", value: "all" },
  { label: "Thú cưng Pokémon", value: "pet" },
  { label: "Thực phẩm nuôi thú", value: "food" },
];

export function PurchaseHistoryTabPanel({
  history,
  totalItems,
  currentPage,
  totalPages,
  pageSize,
  searchQuery,
  typeFilter,
  classFilter,
  classOptions,
  onSearchChange,
  onTypeFilterChange,
  onClassFilterChange,
  onPageChange,
  onPageSizeChange,
}: PurchaseHistoryTabPanelProps) {
  // Tính tổng số xu trong các giao dịch đang hiển thị / lọc
  const totalCoinsSpent = history.reduce((sum, item) => sum + item.totalCoins, 0);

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
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm theo tên, SĐT học sinh, lớp, thú cưng hoặc thực phẩm..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all"
            />
          </div>

          {/* Bộ lọc loại mặt hàng */}
          <div className="w-full sm:w-[200px] shrink-0">
            <TeacherSelect
              size="sm"
              options={TYPE_FILTER_OPTIONS}
              value={typeFilter}
              onChange={(val) =>
                onTypeFilterChange(val as "all" | PetPurchaseItemType)
              }
            />
          </div>

          {/* Bộ lọc theo lớp học */}
          <div className="w-full sm:w-[175px] shrink-0">
            <TeacherSelect
              size="sm"
              options={classOptions}
              value={classFilter}
              onChange={onClassFilterChange}
            />
          </div>
        </div>

        {/* Tổng kết nhanh */}
        <div className="flex items-center gap-2 self-start md:self-auto shrink-0 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-600">
          <span>
            Tìm thấy: <strong className="text-[#0F172A]">{totalItems}</strong> giao dịch
          </span>
          <span className="text-slate-300">•</span>
          <span className="inline-flex items-center gap-1.5 text-amber-800">
            <Image
              src="/wheel/coin.webp"
              alt="Xu"
              width={16}
              height={16}
              unoptimized
              style={{ height: "auto" }}
              className="w-4 h-4 object-contain shrink-0"
            />
            <strong className="text-amber-900">{totalCoinsSpent.toLocaleString("vi-VN")}</strong> xu
          </span>
        </div>
      </div>

      {/* 2. Bảng Danh sách Giao dịch */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
        {history.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-400 mb-3.5">
              <ReceiptText className="w-7 h-7" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[#0F172A]">
              Không tìm thấy giao dịch mua nào
            </h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              Không có dữ liệu phù hợp với từ khóa hoặc bộ lọc hiện tại. Thử đổi tiêu chí tìm kiếm khác.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-[160px] py-3.5 px-4 text-xs font-bold text-slate-700 select-none">
                    Thời gian
                  </TableHead>
                  <TableHead className="min-w-[220px] py-3.5 px-4 text-xs font-bold text-slate-700 select-none">
                    Học sinh
                  </TableHead>
                  <TableHead className="min-w-[140px] py-3.5 px-4 text-xs font-bold text-slate-700 select-none">
                    Loại mặt hàng
                  </TableHead>
                  <TableHead className="min-w-[220px] py-3.5 px-4 text-xs font-bold text-slate-700 select-none">
                    Sản phẩm mua
                  </TableHead>
                  <TableHead className="min-w-[140px] py-3.5 px-4 text-xs font-bold text-slate-700 select-none text-right">
                    Tổng xu
                  </TableHead>
                  <TableHead className="w-[140px] min-w-[140px] py-3.5 px-4 text-xs font-bold text-slate-700 select-none text-center">
                    Trạng thái
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((tx) => {
                  const isPet = tx.itemType === "pet";
                  const spriteUrl = isPet
                    ? tx.itemSpriteId
                      ? getPetSpriteUrl(tx.itemSpriteId)
                      : null
                    : tx.itemFilename
                    ? getItemSpriteUrl(tx.itemFilename)
                    : null;

                  return (
                    <TableRow
                      key={tx.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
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
                                unoptimized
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
                              {tx.studentName}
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
                            {spriteUrl && (
                              <Image
                                src={spriteUrl}
                                alt={tx.itemName}
                                fill
                                sizes="44px"
                                unoptimized
                                className="object-contain p-1.5 drop-shadow-xs"
                              />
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
                            src="/wheel/coin.webp"
                            alt="Xu"
                            width={16}
                            height={16}
                            unoptimized
                            style={{ height: "auto" }}
                            className="w-4 h-4 object-contain shrink-0"
                          />
                          <span>{tx.totalCoins.toLocaleString("vi-VN")} xu</span>
                        </span>
                      </TableCell>

                      {/* Cột 6: Trạng thái (đảm bảo không bị xuống dòng) */}
                      <TableCell className="w-[140px] min-w-[140px] py-3.5 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold whitespace-nowrap shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="whitespace-nowrap">Thành công</span>
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* 3. Phân trang */}
        {totalItems > 0 && (
          <div className="p-4 border-t border-[#E2E8F0] bg-slate-50/40">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              totalItems={totalItems}
              onPageChange={onPageChange}
              onPageSizeChange={onPageSizeChange}
              pageSizeOptions={[10, 20, 50]}
              itemLabel="giao dịch"
            />
          </div>
        )}
      </div>
    </div>
  );
}
