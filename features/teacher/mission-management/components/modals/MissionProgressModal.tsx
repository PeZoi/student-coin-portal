"use client";

import Image from "next/image";
import {
  X,
  Users,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  Phone,
  GraduationCap,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ShieldCheck,
  Loader2,
  Copy,
  Eye,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import { KeyedMutator } from "swr";
import { SubmissionApprovalStatus } from "@/constants";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import { TeacherSelect } from "@/components/ui/TeacherSelect";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { MISSION_DATE_FORMATS, MISSION_ERROR_TEXTS } from "../../constants";
import { TeacherMissionItem } from "../../types";
import { MissionStackedProgressBar } from "../MissionBadges";
import { useManageMissionsContext } from "../../contexts/ManageMissionsContext";
import {
  useMissionProgress,
  StudentProgressSortField,
} from "../../hooks/useMissionProgress";
import { getMissionDeadlineMeta, getInitials } from "../../utils";

/**
 * Modal hiển thị chi tiết tiến độ làm bài của học sinh
 * - Tách toàn bộ logic sang Micro-Hook `useMissionProgress`
 * - Đồng bộ 100% mẫu số `totalCount` với bảng ngoài, cộng học sinh miễn vào tiến độ + đoạn màu tím
 * - Hỗ trợ 1-click "Sao chép DS chưa nộp (Zalo)" & Copy SĐT / nhắn Zalo từng phụ huynh
 */
export function MissionProgressModal() {
  const {
    isProgressModalOpen: isOpen,
    handleCloseProgressModal: onClose,
    viewingProgressMission: mission,
    lateSubmissionGraceDays,
    currentSnapshotTime,
    mutateMissions,
  } = useManageMissionsContext();

  if (!isOpen || !mission) return null;

  return (
    <MissionProgressModalContent
      key={mission.id}
      mission={mission}
      lateSubmissionGraceDays={lateSubmissionGraceDays}
      currentSnapshotTime={currentSnapshotTime}
      mutateMissions={mutateMissions}
      onClose={onClose}
    />
  );
}

interface MissionProgressModalContentProps {
  mission: TeacherMissionItem;
  lateSubmissionGraceDays: number;
  currentSnapshotTime: number;
  mutateMissions: KeyedMutator<TeacherMissionItem[]>;
  onClose: () => void;
}

function MissionProgressModalContent({
  mission,
  lateSubmissionGraceDays,
  currentSnapshotTime,
  mutateMissions,
  onClose,
}: MissionProgressModalContentProps) {
  const progress = useMissionProgress({
    mission,
    onClose,
    mutateMissions,
  });

  const deadlineMeta = getMissionDeadlineMeta(
    mission.due_at,
    mission.is_active,
    mission.is_deleted,
    lateSubmissionGraceDays,
    currentSnapshotTime
  );

  const getSortHint = (field: StudentProgressSortField) => {
    if (progress.sortField !== field || progress.sortDirection === "none") {
      return "Click để sắp xếp tăng dần";
    }
    if (progress.sortDirection === "asc") {
      return "Đang tăng dần • Click để chuyển sang giảm dần";
    }
    return "Đang giảm dần • Click để trở về mặc định";
  };

  const renderSortIcon = (field: StudentProgressSortField) => {
    if (progress.sortField !== field || progress.sortDirection === "none") {
      return (
        <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 ml-1 shrink-0" />
      );
    }
    return progress.sortDirection === "asc" ? (
      <ChevronUp className="w-3.5 h-3.5 text-[#0A62D6] ml-1 shrink-0" />
    ) : (
      <ChevronDown className="w-3.5 h-3.5 text-[#0A62D6] ml-1 shrink-0" />
    );
  };

  return (
    <Modal isOpen onClose={onClose} maxWidth="4xl">
      <ModalHeader
        icon={<GraduationCap className="w-5 h-5 text-[#0A62D6]" />}
        title={
          <div className="flex items-center gap-2 flex-wrap">
            <span>Tiến độ làm bài:</span>
            <span className="text-[#0A62D6] font-bold">{mission.title}</span>
          </div>
        }
        description={
          <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 mt-0.5">
            <span>
              Lớp:{" "}
              <strong className="text-slate-700">
                {progress.assignedClasses.map((c) => c.class_name).join(", ") ||
                  "Chưa gán lớp"}
              </strong>
            </span>
            <span>•</span>
            <span>
              Hạn nộp:{" "}
              <strong
                className={
                  deadlineMeta.urgency === "expired"
                    ? "text-rose-600"
                    : "text-slate-700"
                }
              >
                {deadlineMeta.formattedTime} ngày {deadlineMeta.formattedDate} (
                {deadlineMeta.relativeLabel})
              </strong>
            </span>
          </div>
        }
        onClose={onClose}
      />

      <ModalBody className="p-5 space-y-4 max-h-[calc(90vh-140px)] overflow-y-auto">
        {progress.isError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4.5 h-4.5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-rose-900">
                  {MISSION_ERROR_TEXTS.PROGRESS_LOAD_TITLE}
                </p>
                <p className="text-[11px] text-rose-700 mt-0.5">
                  {MISSION_ERROR_TEXTS.PROGRESS_LOAD_DESC}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void progress.handleRetry()}
              disabled={progress.isValidating}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shrink-0 disabled:opacity-60"
            >
              <RefreshCw
                className={cn(
                  "w-3.5 h-3.5",
                  progress.isValidating && "animate-spin"
                )}
              />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        {/* Khối 3 KPI Tổng quan đồng bộ hoàn toàn với bảng danh sách */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200/80">
          {/* Card 1: Tổng sĩ số */}
          <div className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Sĩ số được giao</span>
              <Users className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-xl font-bold text-[#0F172A] tabular-nums">
              {progress.totalCount}{" "}
              <span className="text-xs font-semibold text-slate-500">
                học sinh
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {progress.assignedClasses.length} lớp học tham gia
            </div>
          </div>

          {/* Card 2: Tiến độ làm bài (Đã nộp + Miễn bài / Tổng sĩ số, progress bar 3 màu xanh-vàng-tím) */}
          <div className="p-3 bg-white rounded-xl border border-emerald-200/70 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-emerald-700 mb-1">
              <span className="font-semibold">Tiến độ làm bài</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-emerald-700 tabular-nums">
                {progress.completedProgressCount}/{progress.totalCount}
              </span>
              <span className="text-xs font-bold text-emerald-600 tabular-nums">
                ({progress.percentProgress}%)
              </span>
            </div>
            <MissionStackedProgressBar
              percentApproved={progress.percentApproved}
              percentPending={progress.percentPending}
              percentExempt={progress.percentExempt}
              approvedCount={progress.approvedCount}
              pendingCount={progress.pendingCount}
              exemptCount={progress.exemptCount}
              heightClass="h-1.5"
              className="mt-1.5"
            />
            <div className="flex items-center justify-between gap-1.5 text-[11px] text-slate-500 mt-1 flex-wrap">
              <span>Đã duyệt: {progress.approvedCount}</span>
              <span className="text-amber-700 font-medium">
                Chờ duyệt: {progress.pendingCount}
              </span>
              {progress.exemptCount > 0 && (
                <span className="text-purple-700 font-semibold">
                  Miễn: {progress.exemptCount}
                </span>
              )}
            </div>
          </div>

          {/* Card 3: Chưa nộp bài */}
          <div className="p-3 bg-white rounded-xl border border-rose-200/70 shadow-2xs">
            <div className="flex items-center justify-between text-xs text-rose-700 mb-1">
              <span className="font-semibold">Chưa nộp bài</span>
              <Clock className="w-4 h-4 text-rose-500" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-rose-700 tabular-nums">
                {progress.notSubmittedCount}
              </span>
              <span className="text-xs font-semibold text-rose-600 tabular-nums">
                học sinh ({progress.notSubmittedPercent}%)
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] mt-1">
              <span
                className={
                  deadlineMeta.urgency === "expired"
                    ? "text-rose-600 font-semibold"
                    : "text-slate-500"
                }
              >
                {deadlineMeta.relativeLabel}
              </span>
              {progress.lateCount > 0 && (
                <span className="text-rose-600 text-[10px] font-bold bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200/80">
                  {progress.lateCount} nộp trễ
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Thanh công cụ, Tabs & nút Copy DS chưa nộp Zalo */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs font-semibold">
              <button
                type="button"
                onClick={() => progress.setActiveTab("all")}
                className={cn(
                  "px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  progress.activeTab === "all"
                    ? "bg-white text-[#0F172A] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                Tất cả ({progress.totalCount})
              </button>
              <button
                type="button"
                onClick={() => progress.setActiveTab("submitted")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  progress.activeTab === "submitted"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-600 hover:text-emerald-700"
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Đã nộp ({progress.submittedCount})</span>
              </button>
              <button
                type="button"
                onClick={() => progress.setActiveTab("not_submitted")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  progress.activeTab === "not_submitted"
                    ? "bg-white text-rose-700 shadow-xs"
                    : "text-slate-600 hover:text-rose-700"
                )}
              >
                <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                <span>Chưa làm ({progress.notSubmittedCount})</span>
                {progress.exemptCount > 0 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-100 text-purple-700 font-bold">
                    {progress.exemptCount} miễn
                  </span>
                )}
              </button>
            </div>

            {progress.notSubmittedCount > 0 && (
              <Tooltip
                content="Sao chép danh sách học sinh chưa nộp (không gồm em được miễn) để dán vào nhóm Zalo phụ huynh"
                side="top"
              >
                <button
                  type="button"
                  onClick={() => void progress.handleCopyUnsubmittedZalo()}
                  className="inline-flex items-center gap-1.5 h-8.5 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200/90 text-xs font-bold transition-colors cursor-pointer shrink-0"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Sao chép DS chưa nộp ({progress.notSubmittedCount})
                  </span>
                </button>
              </Tooltip>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {progress.assignedClasses.length > 1 && (
              <div className="w-full sm:w-48 shrink-0">
                <TeacherSelect
                  size="sm"
                  options={progress.classFilterOptions}
                  value={progress.selectedClassId}
                  onChange={progress.setSelectedClassId}
                  placeholder="Chọn lớp học"
                  className="h-8.5 text-xs font-medium border-slate-200"
                />
              </div>
            )}

            {progress.activeTab !== "not_submitted" && (
              <div className="w-full sm:w-52 shrink-0">
                <TeacherSelect
                  size="sm"
                  options={progress.approvalFilterOptions}
                  value={progress.approvalFilter}
                  onChange={progress.setApprovalFilter}
                  placeholder="Trạng thái duyệt"
                  className="h-8.5 text-xs font-medium border-slate-200"
                />
              </div>
            )}

            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={progress.searchQuery}
                onChange={(e) => progress.setSearchQuery(e.target.value)}
                placeholder="Tìm tên học sinh hoặc số điện thoại..."
                className="w-full h-8.5 pl-8 pr-7 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0A62D6]/20"
              />
              {progress.searchQuery && (
                <button
                  type="button"
                  onClick={() => progress.setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bảng danh sách học sinh */}
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead align="center" className="w-12">#</TableHead>
                <TableHead
                  onClick={() => progress.handleSortToggle("student_name")}
                  title={getSortHint("student_name")}
                  className="cursor-pointer select-none hover:text-[#0A62D6] transition-colors"
                >
                  <div className="inline-flex items-center">
                    <span>Học sinh</span>
                    {renderSortIcon("student_name")}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => progress.handleSortToggle("submission_status")}
                  title={getSortHint("submission_status")}
                  className="cursor-pointer select-none hover:text-[#0A62D6] transition-colors"
                >
                  <div className="inline-flex items-center">
                    <span>Trạng thái làm bài</span>
                    {renderSortIcon("submission_status")}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => progress.handleSortToggle("approval_status")}
                  title={getSortHint("approval_status")}
                  className="cursor-pointer select-none hover:text-[#0A62D6] transition-colors"
                >
                  <div className="inline-flex items-center">
                    <span>Duyệt &amp; Thưởng xu</span>
                    {renderSortIcon("approval_status")}
                  </div>
                </TableHead>
                <TableHead align="right">
                  Xem bài
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {progress.isLoading ? (
                [1, 2, 3, 4, 5].map((i) => (
                  <TableRow key={i} className="animate-pulse">
                    <TableCell className="w-12 text-center text-xs text-slate-300">
                      -
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5 py-1">
                        <div className="w-8.5 h-8.5 rounded-full bg-slate-200" />
                        <div className="space-y-1.5 flex-1">
                          <div className="h-3.5 w-28 bg-slate-200 rounded" />
                          <div className="h-2.5 w-20 bg-slate-100 rounded" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="h-5 w-24 bg-slate-200 rounded-full" />
                    </TableCell>
                    <TableCell>
                      <div className="h-5 w-20 bg-slate-100 rounded-full" />
                    </TableCell>
                    <TableCell align="right">
                      <div className="h-7 w-20 bg-slate-100 rounded-lg ml-auto" />
                    </TableCell>
                  </TableRow>
                ))
              ) : progress.filteredStudents.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-12 text-center text-slate-500"
                  >
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-2 text-slate-400">
                        <Search className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-semibold text-slate-700">
                        Không tìm thấy học sinh nào phù hợp
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Thử điều chỉnh lại bộ lọc hoặc từ khóa tìm kiếm
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                progress.filteredStudents.map((student, idx) => {
                  const isSubmitted = student.submission_status === "submitted";
                  const isPending =
                    student.approval_status ===
                    SubmissionApprovalStatus.PENDING_APPROVAL;
                  const isApproved =
                    student.approval_status ===
                    SubmissionApprovalStatus.APPROVED;
                  const isNeedsRevision =
                    isSubmitted && !isApproved && !isPending;
                  const cleanPhone = (student.student_phone ?? "").replace(
                    /\D/g,
                    ""
                  );

                  return (
                    <TableRow
                      key={student.id}
                      className={cn(
                        !isSubmitted && !student.is_exempt
                          ? "bg-rose-50/15 hover:bg-rose-50/30"
                          : student.is_exempt
                            ? "bg-purple-50/15 hover:bg-purple-50/30"
                            : isPending
                              ? "bg-amber-50/15 hover:bg-amber-50/30"
                              : "hover:bg-slate-50/70"
                      )}
                    >
                      <TableCell className="w-12 text-center text-xs text-slate-500 tabular-nums">
                        {idx + 1}
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2.5 py-0.5">
                          {student.student_avatar ? (
                            <Image
                              src={student.student_avatar}
                              alt={student.student_name}
                              width={34}
                              height={34}
                              unoptimized
                              style={{ height: "auto" }}
                              className="w-8.5 h-8.5 rounded-full object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-8.5 h-8.5 rounded-full bg-[#EAF2FF] text-[#0A62D6] font-bold text-xs flex items-center justify-center border border-blue-200 shrink-0">
                              {getInitials(student.student_name, "H")}
                            </div>
                          )}
                          <div className="min-w-0">
                            {isSubmitted ? (
                              <button
                                type="button"
                                onClick={() =>
                                  progress.handleGoToStudio(student.id)
                                }
                                title="Bấm để mở thẳng bài nộp trong Studio Duyệt bài"
                                className="font-semibold text-xs text-[#0F172A] hover:text-[#0A62D6] hover:underline text-left block truncate cursor-pointer"
                              >
                                <StudentDisplayName name={student.student_name} />
                              </button>
                            ) : (
                              <span className="font-semibold text-xs text-[#0F172A] block truncate">
                                <StudentDisplayName name={student.student_name} />
                              </span>
                            )}
                            {student.student_phone && (
                              <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 tabular-nums mt-0.5">
                                <Phone className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                                <span>{student.student_phone}</span>
                                {cleanPhone && (
                                  <span className="inline-flex items-center gap-0.5 ml-0.5">
                                    <Tooltip
                                      content="Sao chép SĐT phụ huynh"
                                      side="top"
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void progress.handleCopyParentPhone(
                                            student.student_name,
                                            student.student_phone!
                                          )
                                        }
                                        className="p-0.5 rounded hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 cursor-pointer"
                                        aria-label={`Sao chép SĐT em ${student.student_name}`}
                                      >
                                        <Copy className="w-3 h-3" />
                                      </button>
                                    </Tooltip>
                                    <Tooltip
                                      content="Nhắn Zalo phụ huynh"
                                      side="top"
                                    >
                                      <a
                                        href={`https://zalo.me/${cleanPhone}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-0.5 rounded hover:bg-sky-100 text-sky-500 hover:text-sky-700"
                                        aria-label={`Nhắn Zalo phụ huynh em ${student.student_name}`}
                                      >
                                        <MessageCircle className="w-3 h-3" />
                                      </a>
                                    </Tooltip>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="whitespace-nowrap">
                        {student.is_exempt && !isSubmitted ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200/80 text-[11px] font-bold">
                            <ShieldCheck className="w-3 h-3 text-purple-600" />
                            <span>Được miễn bài</span>
                          </span>
                        ) : isSubmitted ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              {isNeedsRevision ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/80 text-[11px] font-bold">
                                  <AlertCircle className="w-3 h-3 text-rose-500" />
                                  <span>Cần làm lại</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[11px] font-bold">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Đã nộp bài</span>
                                </span>
                              )}
                              {student.is_late ? (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200/80 text-[10px] font-bold">
                                  Nộp trễ
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200/80 text-[10px] font-medium">
                                  Đúng hạn
                                </span>
                              )}
                            </div>
                            {student.submitted_at && (
                              <span className="text-[10px] text-slate-500 block tabular-nums">
                                {formatDate(
                                  student.submitted_at,
                                  MISSION_DATE_FORMATS.SUBMITTED_FULL
                                )}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200/80 text-[11px] font-bold">
                              <AlertCircle className="w-3 h-3 text-rose-500" />
                              <span>Chưa nộp</span>
                            </span>
                            <span
                              className={cn(
                                "text-[10px] block font-medium",
                                deadlineMeta.urgency === "expired"
                                  ? "text-rose-600"
                                  : "text-slate-500"
                              )}
                            >
                              {deadlineMeta.relativeLabel}
                            </span>
                          </div>
                        )}
                      </TableCell>

                      <TableCell className="whitespace-nowrap">
                        {isSubmitted && isApproved ? (
                          <div className="space-y-0.5">
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[11px] font-bold">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>
                                Đã duyệt (+
                                {student.final_coins ??
                                  mission.max_reward_coins}{" "}
                                xu)
                              </span>
                            </div>
                            {student.ai_score !== null &&
                              student.ai_score !== undefined && (
                                <span className="text-[10px] text-slate-500 block">
                                  Điểm AI: {student.ai_score}/10
                                </span>
                              )}
                          </div>
                        ) : isSubmitted && isPending ? (
                          <button
                            type="button"
                            onClick={() => progress.handleGoToStudio(student.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            <span>Chờ cô duyệt</span>
                          </button>
                        ) : isSubmitted && isNeedsRevision ? (
                          <button
                            type="button"
                            onClick={() => progress.handleGoToStudio(student.id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <span>Xem bài nộp</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={progress.exemptingStudentId === student.id}
                            onClick={() =>
                              void progress.handleToggleExempt(
                                student.id,
                                Boolean(student.is_exempt)
                              )
                            }
                            title={
                              student.is_exempt
                                ? "Click để hủy miễn bài tập cho học sinh này"
                                : "Click để miễn bài tập này cho học sinh"
                            }
                            className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all disabled:opacity-60 disabled:cursor-not-allowed",
                              student.is_exempt
                                ? "bg-purple-100 hover:bg-purple-200 text-purple-800 border border-purple-300"
                                : "bg-slate-100 hover:bg-purple-50 text-slate-600 hover:text-purple-700 border border-slate-200 hover:border-purple-200"
                            )}
                          >
                            {progress.exemptingStudentId === student.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600" />
                            ) : (
                              <ShieldCheck className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {progress.exemptingStudentId === student.id
                                ? "Đang xử lý..."
                                : student.is_exempt
                                  ? "Bỏ miễn"
                                  : "Miễn bài"}
                            </span>
                          </button>
                        )}
                      </TableCell>

                      <TableCell align="right" className="whitespace-nowrap">
                        {isSubmitted ? (
                          <button
                            type="button"
                            onClick={() => progress.handleGoToStudio(student.id)}
                            className={cn(
                              "inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-2xs",
                              isPending
                                ? "bg-[#0A62D6] hover:bg-[#0850B0] text-white"
                                : "bg-[#EAF2FF] hover:bg-[#D8E7FD] text-[#0A62D6]"
                            )}
                          >
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            <span>{isPending ? "Chấm bài" : "Xem bài"}</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-300 font-medium select-none">
                            --
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </ModalBody>

      <ModalFooter className="flex items-center justify-between p-4 bg-slate-50/80 border-t border-slate-200">
        <span className="text-xs text-slate-500">
          Hiển thị <strong>{progress.filteredStudents.length}</strong> /{" "}
          <strong>{progress.totalCount}</strong> học sinh
        </span>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center h-9 px-5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
        >
          Đóng
        </button>
      </ModalFooter>
    </Modal>
  );
}
