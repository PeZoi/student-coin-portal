"use client";

import { memo, useState } from "react";
import { Search, SearchX, Trophy, X } from "lucide-react";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip } from "@/components/ui/tooltip";
import { LEADERBOARD_TABLE_PAGE_SIZE } from "../constants";
import { useLeaderboardContext } from "../contexts/LeaderboardContext";
import { ProgressRankRow, TopCoinsRow } from "./LeaderboardRow";

/**
 * Khung bảng xếp hạng chi tiết cho cả 3 chế độ bảng (kèm thanh tìm kiếm không dấu & tải thêm)
 * - Tự động đặt lại phân trang hiển thị khi đổi tab/lớp/tháng/từ khóa mà không cần `useEffect`
 */
export const LeaderboardTable = memo(function LeaderboardTable() {
  const {
    activeClassId,
    selectedMonthKey,
    activeBoard,
    searchQuery,
    setSearchQuery,
    deferredSearchQuery,
    isClosed,
    filteredTopCoinsBoard,
    filteredProgressLeadersBoard,
    filteredProgressRisersBoard,
  } = useLeaderboardContext();

  const scopeKey = `${activeClassId}:${selectedMonthKey}:${activeBoard}:${deferredSearchQuery}`;
  const [pagination, setPagination] = useState<{
    scopeKey: string;
    count: number;
  }>({
    scopeKey,
    count: LEADERBOARD_TABLE_PAGE_SIZE,
  });

  const visibleCount =
    pagination.scopeKey === scopeKey
      ? pagination.count
      : LEADERBOARD_TABLE_PAGE_SIZE;

  const showClassBadge = !activeClassId || activeClassId === "all";

  const progressItems =
    activeBoard === "progress_leaders"
      ? filteredProgressLeadersBoard
      : filteredProgressRisersBoard;

  const isTopCoins = activeBoard === "top_coins";
  const totalItemsCount = isTopCoins
    ? filteredTopCoinsBoard.length
    : progressItems.length;
  const isEmpty = totalItemsCount === 0;

  const displayedTopCoins = filteredTopCoinsBoard.slice(0, visibleCount);
  const displayedProgressItems = progressItems.slice(0, visibleCount);
  const hasMore = totalItemsCount > visibleCount;

  const handleLoadMore = () => {
    setPagination({
      scopeKey,
      count: visibleCount + LEADERBOARD_TABLE_PAGE_SIZE,
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
      {/* Toolbar trong khung bảng */}
      <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <h2 className="text-sm sm:text-base font-bold text-[#0F172A]">
          {isTopCoins
            ? "Chi tiết Top Xu Tháng Này"
            : activeBoard === "progress_leaders"
            ? "Chi tiết Tiến Bộ • Nhóm Dẫn Đầu"
            : "Chi tiết Tiến Bộ • Nhóm Vươn Lên"}
        </h2>

        {/* Ô tìm kiếm học sinh */}
        <div className="relative w-full md:w-64 shrink-0">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              showClassBadge
                ? "Tìm tên học sinh hoặc lớp..."
                : "Tìm tên học sinh..."
            }
            className="w-full h-9 pl-9 pr-8 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20 transition-all"
          />
          {searchQuery.length > 0 && (
            <Tooltip content="Xóa từ khóa tìm kiếm" side="top">
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="w-5 h-5 absolute right-2 top-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* Trạng thái trống */}
      {isEmpty ? (
        <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
          {searchQuery.trim().length > 0 ? (
            <>
              <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                <SearchX className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-bold text-[#0F172A]">
                Không tìm thấy học sinh phù hợp
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-3 h-8 px-3.5 rounded-lg bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-semibold transition-colors cursor-pointer"
              >
                Xóa từ khóa tìm kiếm
              </button>
            </>
          ) : (
            <>
              <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                <Trophy className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-bold text-[#0F172A]">Chưa có dữ liệu</p>
              <p className="text-xs text-[#64748B] mt-1">
                Tháng này chưa ghi nhận dữ liệu xếp hạng của học sinh.
              </p>
            </>
          )}
        </div>
      ) : isTopCoins ? (
        /* BẢNG 1: TOP XU THÁNG NÀY */
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 sm:w-16 px-2.5 sm:px-4">
                <span className="font-bold text-slate-600 select-none">
                  Hạng
                </span>
              </TableHead>
              <TableHead className="px-2.5 sm:px-4">
                <span className="font-bold text-slate-600 select-none">
                  Học sinh
                </span>
              </TableHead>
              <TableHead className="hidden sm:table-cell">
                <span className="font-bold text-slate-600 select-none">
                  Bài tập tháng này
                </span>
              </TableHead>
              <TableHead className="hidden md:table-cell">
                <span className="font-bold text-slate-600 select-none">
                  So với tháng trước
                </span>
              </TableHead>
              <TableHead align="right" className="px-2.5 sm:px-4">
                <Tooltip
                  content="Chỉ tính xu làm bài tập và thưởng phát biểu (không tính xu vòng quay may mắn)"
                  side="top"
                >
                  <span className="font-bold text-slate-600 select-none cursor-help inline-flex items-center gap-1 whitespace-nowrap">
                    <span>Xu học tập</span>
                  </span>
                </Tooltip>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedTopCoins.map((item) => (
              <TopCoinsRow
                key={item.studentId}
                item={item}
                showClassBadge={showClassBadge}
                isClosed={isClosed}
              />
            ))}
          </TableBody>
        </Table>
      ) : (
        /* BẢNG 2 & BẢNG 3: TOP TIẾN BỘ THEO TỪNG NHÓM */
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 sm:w-16 px-2.5 sm:px-4">
                <span className="font-bold text-slate-600 select-none">
                  Hạng
                </span>
              </TableHead>
              <TableHead className="px-2.5 sm:px-4">
                <span className="font-bold text-slate-600 select-none">
                  Học sinh
                </span>
              </TableHead>
              <TableHead className="hidden sm:table-cell">
                <span className="font-bold text-slate-600 select-none">
                  Hạng tháng trước
                </span>
              </TableHead>
              <TableHead className="hidden md:table-cell">
                <span className="font-bold text-slate-600 select-none">
                  Tháng trước → Tháng này
                </span>
              </TableHead>
              <TableHead align="right" className="px-2.5 sm:px-4">
                <span className="font-bold text-slate-600 select-none whitespace-nowrap">
                  Mức tiến bộ
                </span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedProgressItems.map((item) => (
              <ProgressRankRow
                key={item.studentId}
                item={item}
                showClassBadge={showClassBadge}
                isClosed={isClosed}
              />
            ))}
          </TableBody>
        </Table>
      )}

      {/* Thanh tải thêm khi danh sách dài vượt quá LEADERBOARD_TABLE_PAGE_SIZE học sinh */}
      {!isEmpty && hasMore && (
        <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <p className="text-xs text-slate-500 font-medium">
            Đang hiển thị{" "}
            <strong>{Math.min(visibleCount, totalItemsCount)}</strong> trên tổng
            số <strong>{totalItemsCount}</strong> học sinh
          </p>
          <button
            type="button"
            onClick={handleLoadMore}
            className="h-8 px-4 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[#0A62D6] text-xs font-bold transition-all shadow-2xs hover:border-[#CFE1FB] cursor-pointer"
          >
            Tải thêm {LEADERBOARD_TABLE_PAGE_SIZE} học sinh nữa
          </button>
        </div>
      )}
    </div>
  );
});
