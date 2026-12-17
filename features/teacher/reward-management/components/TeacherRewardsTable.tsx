"use client";

import { memo } from "react";
import {
  AlertCircle,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
} from "lucide-react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
} from "@/components/ui/table";
import { ExchangeSortField } from "../types";
import { useTeacherRewardsContext } from "../contexts/TeacherRewardsContext";
import { RewardTableRow } from "./RewardTableRow";

export const TeacherRewardsTable = memo(function TeacherRewardsTable() {
  const {
    paginatedRequests: requests,
    showClassName,
    sortField,
    sortOrder,
    handleSortToggle: onSortToggle,
    handleOpenDetail: onSelectRequest,
    handleApproveAndDeliver: onApproveAndDeliver,
    handleOpenRejectModal: onReject,
    selection,
    allVisibleIds,
    processingIds,
  } = useTeacherRewardsContext();

  const { isSelected, handleToggleSelect, isAllSelected, handleSelectAll } =
    selection;

  const renderSortIcon = (field: ExchangeSortField) => {
    if (sortField !== field || sortOrder === "none") {
      return (
        <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 ml-1 shrink-0" />
      );
    }
    if (sortOrder === "asc") {
      return <ChevronUp className="w-3.5 h-3.5 text-[#0A62D6] ml-1 shrink-0" />;
    }
    return <ChevronDown className="w-3.5 h-3.5 text-[#0A62D6] ml-1 shrink-0" />;
  };

  if (requests.length === 0) {
    return (
      <div className="py-16 px-4 text-center">
        <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-400 mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-[#0F172A]">
          Không tìm thấy yêu cầu đổi quà nào
        </h3>
        <p className="text-sm text-[#475569] mt-1 max-w-sm mx-auto">
          Thử thay đổi bộ lọc trạng thái, hình thức hoặc tìm kiếm bằng từ khóa khác.
        </p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-11 py-3 px-3 text-center">
            <input
              type="checkbox"
              aria-label="Chọn tất cả yêu cầu trên trang"
              disabled={allVisibleIds.length === 0}
              checked={isAllSelected(allVisibleIds)}
              onChange={() => handleSelectAll(allVisibleIds)}
              className="w-4 h-4 rounded-sm border-slate-300 text-[#0A62D6] focus:ring-[#0A62D6] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            />
          </TableHead>

          <TableHead className="w-[19%] py-3 px-3">
            <button
              type="button"
              onClick={() => onSortToggle("student_name")}
              className="flex items-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none"
            >
              <span>Học sinh</span>
              {renderSortIcon("student_name")}
            </button>
          </TableHead>

          <TableHead className="w-[12%] py-3 px-3">
            <button
              type="button"
              onClick={() => onSortToggle("choice_type")}
              className="flex items-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none"
            >
              <span>Hình thức</span>
              {renderSortIcon("choice_type")}
            </button>
          </TableHead>

          <TableHead className="w-[13%] py-3 px-3">
            <button
              type="button"
              onClick={() => onSortToggle("amount_vnd")}
              className="flex items-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none"
            >
              <span>Quy đổi</span>
              {renderSortIcon("amount_vnd")}
            </button>
          </TableHead>

          <TableHead className="w-[18%] py-3 px-3">
            <span className="text-xs font-bold text-slate-700 select-none">
              Chi tiết / Link món quà
            </span>
          </TableHead>

          <TableHead className="w-[13%] py-3 px-3 text-center">
            <button
              type="button"
              onClick={() => onSortToggle("status")}
              className="inline-flex items-center justify-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none"
            >
              <span>Trạng thái</span>
              {renderSortIcon("status")}
            </button>
          </TableHead>

          <TableHead className="w-[12%] py-3 px-3">
            <button
              type="button"
              onClick={() => onSortToggle("created_at")}
              className="flex items-center text-xs font-bold text-slate-700 hover:text-[#0A62D6] transition-colors cursor-pointer select-none"
            >
              <span>Thời gian</span>
              {renderSortIcon("created_at")}
            </button>
          </TableHead>

          <TableHead align="right" className="w-[11%] py-3 pr-4 pl-2 text-right">
            <span className="text-xs font-bold text-slate-700 select-none">
              Thao tác
            </span>
          </TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {requests.map((req) => (
          <RewardTableRow
            key={req.id}
            request={req}
            checked={isSelected(req.id)}
            isProcessing={processingIds.has(req.id)}
            showClassName={showClassName}
            onToggleSelect={handleToggleSelect}
            onSelectRequest={onSelectRequest}
            onApproveAndDeliver={onApproveAndDeliver}
            onReject={onReject}
          />
        ))}
      </TableBody>
    </Table>
  );
});
