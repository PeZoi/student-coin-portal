"use client";

import { memo } from "react";
import { AlertCircle } from "lucide-react";
import { useTeacherRewardsContext } from "../contexts/TeacherRewardsContext";
import { RewardGridCard } from "./RewardGridCard";

export const TeacherRewardsGrid = memo(function TeacherRewardsGrid() {
  const {
    paginatedRequests: requests,
    showClassName,
    handleOpenDetail: onSelectRequest,
    handleApproveAndDeliver: onApproveAndDeliver,
    handleOpenRejectModal: onReject,
    selection,
    processingIds,
  } = useTeacherRewardsContext();

  const { isSelected, handleToggleSelect } = selection;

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
          Thử thay đổi bộ lọc trạng thái, hình thức hoặc chuyển đổi kỳ đổi thưởng khác.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {requests.map((req) => (
        <RewardGridCard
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
    </div>
  );
});
