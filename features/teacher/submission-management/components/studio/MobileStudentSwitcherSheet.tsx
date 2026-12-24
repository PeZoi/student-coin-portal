"use client";

import { useMemo, useState } from "react";
import { Check, CheckCircle2, Clock, RotateCcw, Sparkles, Users } from "lucide-react";
import { Modal, ModalBody, ModalHeader } from "@/components/ui/modal";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import { SubmissionApprovalStatus } from "@/constants";
import { cn } from "@/lib/utils";
import { TeacherGradingSubmissionItem } from "../../types";
import { StudentAvatar } from "../shared/StudentAvatar";

interface MobileStudentSwitcherSheetProps {
  isOpen: boolean;
  onClose: () => void;
  submissions: TeacherGradingSubmissionItem[];
  activeStudentId: string | null;
  onSelectStudent: (studentId: string) => void;
}

type SwitcherFilter = "pending" | "all";

/**
 * Danh sách chọn nhanh học sinh ngay trong Mobile Grading Studio (< lg)
 * - Hỗ trợ lọc nhanh "Chờ duyệt" / "Tất cả", chọn chuyển bài 0ms
 */
export function MobileStudentSwitcherSheet({
  isOpen,
  onClose,
  submissions,
  activeStudentId,
  onSelectStudent,
}: MobileStudentSwitcherSheetProps) {
  const pendingCount = useMemo(
    () =>
      submissions.filter(
        (s) => s.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL
      ).length,
    [submissions]
  );

  const [filter, setFilter] = useState<SwitcherFilter>(
    pendingCount > 0 ? "pending" : "all"
  );

  const filteredList = useMemo(() => {
    if (filter === "pending") {
      return submissions.filter(
        (s) => s.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL
      );
    }
    return submissions;
  }, [submissions, filter]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="md" closeOnBackdrop>
      <ModalHeader
        icon={<Users className="w-5 h-5" />}
        title="Chuyển nhanh học sinh"
        description={`${submissions.length} em đã nộp · ${pendingCount} chờ duyệt`}
        onClose={onClose}
        className="p-4 sm:p-5"
      />

      <div className="px-4 pt-3 pb-2 border-b border-slate-100 bg-slate-50/70 shrink-0">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/70">
          <button
            type="button"
            onClick={() => setFilter("pending")}
            className={cn(
              "py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer tabular-nums",
              filter === "pending"
                ? "bg-white text-amber-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            Chờ duyệt ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={cn(
              "py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer tabular-nums",
              filter === "all"
                ? "bg-white text-[#0A62D6] shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            Tất cả ({submissions.length})
          </button>
        </div>
      </div>

      <ModalBody className="p-3 space-y-1.5 max-h-[60dvh]">
        {filteredList.length === 0 ? (
          <div className="py-10 text-center text-xs font-semibold text-slate-500">
            Không còn học sinh nào trong mục này.
          </div>
        ) : (
          filteredList.map((item, idx) => {
            const isActive = item.student_id === activeStudentId;
            const isPending =
              item.approval_status ===
              SubmissionApprovalStatus.PENDING_APPROVAL;
            const isApproved =
              item.approval_status === SubmissionApprovalStatus.APPROVED;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectStudent(item.student_id);
                  onClose();
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer",
                  isActive
                    ? "bg-blue-50/90 border-[#0A62D6] ring-1 ring-[#0A62D6]/20"
                    : "bg-white hover:bg-slate-50 border-slate-200/80"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 text-[11px] font-bold text-slate-400 tabular-nums shrink-0 text-center">
                    {idx + 1}
                  </span>
                  <StudentAvatar
                    name={item.student_name}
                    avatarUrl={item.student_avatar}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <StudentDisplayName
                        name={item.student_name}
                        className="text-sm font-extrabold text-[#0F172A] truncate"
                      />
                      {isActive && (
                        <Check className="w-3.5 h-3.5 text-[#0A62D6] shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      <span>{item.proof_image_urls.length} ảnh</span>
                      {item.ai_score !== null && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-indigo-700">
                          <Sparkles className="w-3 h-3" />
                          {item.ai_score.toFixed(1)}đ
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 whitespace-nowrap",
                    isPending
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : isApproved
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                  )}
                >
                  {isPending ? (
                    <>
                      <Clock className="w-3 h-3" />
                      <span>Chờ duyệt</span>
                    </>
                  ) : isApproved ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Đã duyệt</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3 h-3" />
                      <span>Nộp lại</span>
                    </>
                  )}
                </span>
              </button>
            );
          })
        )}
      </ModalBody>
    </Modal>
  );
}
