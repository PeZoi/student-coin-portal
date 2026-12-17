"use client";

import {
  useState,
  useMemo,
  useCallback,
  useDeferredValue,
  useEffect,
  useRef,
} from "react";
import { useRouter } from "next/navigation";
import useSWR, { KeyedMutator, useSWRConfig } from "swr";
import { toast } from "sonner";
import { AppRoutes, CACHE_KEYS, SubmissionApprovalStatus } from "@/constants";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import { getErrorMessage } from "@/lib/http/httpClient";
import type { TeacherSelectOption } from "@/components/ui/TeacherSelect";
import {
  TeacherMissionItem,
  MissionProgressFilterTab,
  MissionStudentProgressItem,
  SortDirection,
} from "../types";
import { missionService } from "../services/missionService";
import { normalizeText } from "../utils";

export type StudentProgressSortField =
  | "student_name"
  | "submission_status"
  | "approval_status";

interface UseMissionProgressParams {
  mission: TeacherMissionItem;
  onClose: () => void;
  mutateMissions: KeyedMutator<TeacherMissionItem[]>;
}

const EMPTY_STUDENTS: MissionStudentProgressItem[] = [];

/**
 * Micro-Hook 6: Chuyên trách toàn bộ logic cho `MissionProgressModal`
 * - Tải dữ liệu qua 1 RPC rút gọn + hỗ trợ báo lỗi & Thử lại
 * - Tính toàn bộ KPIs trong 1 vòng lặp (đồng bộ 100% với bảng ngoài: không trừ tổng sĩ số,
 *   cộng `exemptCount` vào tiến độ hoàn thành và tô đoạn màu tím `percentExempt`)
 * - Khi Miễn bài / Bỏ miễn: Optimistic 0ms trong Modal + đồng bộ ngay `exempt_count` ở danh sách Missions cha
 * - Tích hợp 1-click "Sao chép DS chưa nộp (Zalo)" & "Sao chép SĐT phụ huynh"
 * - Điều hướng thẳng sang Studio học sinh `/teacher/submissions/[id]/[studentId]` (0 redirect)
 */
export function useMissionProgress({
  mission,
  onClose,
  mutateMissions,
}: UseMissionProgressParams) {
  const router = useRouter();
  const { mutate: globalMutate } = useSWRConfig();

  const {
    data,
    isLoading: isLoadingRaw,
    isValidating,
    error,
    mutate: rawMutate,
  } = useSWR<MissionStudentProgressItem[]>(
    CACHE_KEYS.MISSIONS.PROGRESS(mission.id),
    () => missionService.getMissionProgress(mission.id),
    {
      revalidateOnFocus: false,
    }
  );

  const allStudents = data ?? EMPTY_STUDENTS;
  const latestStudentsRef = useRef<MissionStudentProgressItem[] | undefined>(
    data
  );

  useEffect(() => {
    latestStudentsRef.current = data;
  }, [data]);

  const [activeTab, setActiveTab] =
    useState<MissionProgressFilterTab>("all");
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [approvalFilter, setApprovalFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const [sortField, setSortField] = useState<StudentProgressSortField | null>(
    null
  );
  const [sortDirection, setSortDirection] = useState<SortDirection>("none");
  const [exemptingStudentId, setExemptingStudentId] = useState<string | null>(
    null
  );

  const handleSortToggle = useCallback(
    (field: StudentProgressSortField) => {
      if (sortField !== field) {
        setSortField(field);
        setSortDirection("asc");
      } else if (sortDirection === "asc") {
        setSortDirection("desc");
      } else if (sortDirection === "desc") {
        setSortField(null);
        setSortDirection("none");
      } else {
        setSortField(field);
        setSortDirection("asc");
      }
    },
    [sortField, sortDirection]
  );

  // 1 vòng lặp duy nhất tính toàn bộ KPIs (thay cho 7 lệnh .filter() mỗi render)
  const kpis = useMemo(() => {
    const totalCount = allStudents.length;
    let exemptCount = 0;
    let submittedCount = 0;
    let notSubmittedCount = 0;
    let approvedCount = 0;
    let pendingCount = 0;
    let lateCount = 0;

    for (const s of allStudents) {
      const isSubmitted = s.submission_status === "submitted";
      if (isSubmitted) {
        submittedCount += 1;
        if (s.approval_status === SubmissionApprovalStatus.APPROVED) {
          approvedCount += 1;
        } else if (
          s.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL
        ) {
          pendingCount += 1;
        }
        if (s.is_late) {
          lateCount += 1;
        }
      } else if (s.is_exempt) {
        exemptCount += 1;
      } else {
        notSubmittedCount += 1;
      }
    }

    // Đồng bộ 100% với bảng ngoài: giữ nguyên tổng sĩ số (totalCount),
    // cộng học sinh được miễn vào tiến độ hoàn thành & tô đoạn màu tím
    const completedProgressCount = submittedCount + exemptCount;
    const percentProgress =
      totalCount > 0
        ? Math.min(100, Math.round((completedProgressCount / totalCount) * 100))
        : 0;
    const percentApproved =
      totalCount > 0
        ? Math.min(100, Math.round((approvedCount / totalCount) * 100))
        : 0;
    const percentPending =
      totalCount > 0
        ? Math.min(
            Math.max(0, 100 - percentApproved),
            Math.round((pendingCount / totalCount) * 100)
          )
        : 0;
    const percentExempt =
      totalCount > 0
        ? Math.min(
            Math.max(0, 100 - percentApproved - percentPending),
            Math.round((exemptCount / totalCount) * 100)
          )
        : 0;
    const notSubmittedPercent =
      totalCount > 0 ? Math.round((notSubmittedCount / totalCount) * 100) : 0;

    return {
      totalCount,
      exemptCount,
      submittedCount,
      completedProgressCount,
      notSubmittedCount,
      approvedCount,
      pendingCount,
      lateCount,
      percentProgress,
      percentApproved,
      percentPending,
      percentExempt,
      notSubmittedPercent,
    };
  }, [allStudents]);

  // Bật / Tắt miễn bài (Optimistic 0ms trong Modal + đồng bộ ngay bảng Missions phía ngoài)
  const handleToggleExempt = useCallback(
    async (studentId: string, currentExempt: boolean) => {
      if (exemptingStudentId) return;
      const nextExempt = !currentExempt;
      const delta = nextExempt ? 1 : -1;

      setExemptingStudentId(studentId);
      const patchLocalStudents = (
        list: MissionStudentProgressItem[] | undefined,
        targetExempt: boolean
      ) =>
        (list ?? latestStudentsRef.current ?? EMPTY_STUDENTS).map((s) =>
          s.id === studentId ? { ...s, is_exempt: targetExempt } : s
        );

      // 1. Optimistic UI 0ms trong Modal
      await rawMutate((prev) => patchLocalStudents(prev, nextExempt), {
        revalidate: false,
      });

      // 2. Đồng bộ 0ms cột tiến độ + thanh progress màu tím ở danh sách bài tập phía sau
      await mutateMissions(
        (prev) =>
          prev?.map((m) =>
            m.id === mission.id
              ? {
                  ...m,
                  exempt_count: Math.max(0, (m.exempt_count ?? 0) + delta),
                }
              : m
          ),
        { revalidate: false }
      );

      try {
        await missionService.toggleExemptStudent(
          mission.id,
          studentId,
          nextExempt
        );

        void invalidateSwrKeys(globalMutate, [
          matchKeyPrefix(CACHE_KEYS.SUBMISSIONS.OVERVIEW_PREFIX),
          matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
        ]);

        toast.success(
          nextExempt
            ? "Đã đánh dấu miễn bài tập cho học sinh!"
            : "Đã hủy đánh dấu miễn bài tập!",
          { id: "mission-exempt-toggle", duration: 2000 }
        );
      } catch (err: unknown) {
        // Rollback cả Modal lẫn danh sách Missions phía ngoài
        await Promise.all([
          rawMutate((prev) => patchLocalStudents(prev, currentExempt), {
            revalidate: false,
          }),
          mutateMissions(
            (prev) =>
              prev?.map((m) =>
                m.id === mission.id
                  ? {
                      ...m,
                      exempt_count: Math.max(0, (m.exempt_count ?? 0) - delta),
                    }
                  : m
              ),
            { revalidate: false }
          ),
        ]);
        toast.error(
          getErrorMessage(err, "Không thể cập nhật trạng thái miễn bài tập.")
        );
      } finally {
        setExemptingStudentId(null);
      }
    },
    [exemptingStudentId, globalMutate, mission.id, mutateMissions, rawMutate]
  );

  // Lọc và sắp xếp danh sách học sinh
  const filteredStudents = useMemo(() => {
    const query = normalizeText(deferredSearchQuery);

    const list = allStudents.filter((student) => {
      if (
        activeTab === "submitted" &&
        student.submission_status !== "submitted"
      ) {
        return false;
      }
      if (
        activeTab === "not_submitted" &&
        student.submission_status !== "not_submitted"
      ) {
        return false;
      }

      if (selectedClassId !== "all" && student.class_id !== selectedClassId) {
        return false;
      }

      if (
        approvalFilter !== "all" &&
        student.submission_status === "submitted" &&
        student.approval_status !== approvalFilter
      ) {
        return false;
      }

      if (query) {
        const matchName = normalizeText(student.student_name).includes(query);
        const matchPhone = student.student_phone
          ? normalizeText(student.student_phone).includes(query)
          : false;
        if (!matchName && !matchPhone) return false;
      }

      return true;
    });

    if (!sortField || sortDirection === "none") return list;

    return [...list].sort((a, b) => {
      let comparison = 0;

      if (sortField === "student_name") {
        const getLastName = (name: string) => {
          const parts = name.trim().split(/\s+/);
          return parts[parts.length - 1] || name;
        };
        comparison =
          getLastName(a.student_name).localeCompare(
            getLastName(b.student_name),
            "vi"
          ) || a.student_name.localeCompare(b.student_name, "vi");
      } else if (sortField === "submission_status") {
        const getStatusRank = (s: MissionStudentProgressItem) => {
          if (s.submission_status === "submitted") return s.is_late ? 2 : 3;
          return s.is_exempt ? 1 : 0;
        };
        comparison = getStatusRank(b) - getStatusRank(a);
        if (comparison === 0 && a.submitted_at && b.submitted_at) {
          comparison =
            new Date(b.submitted_at).getTime() -
            new Date(a.submitted_at).getTime();
        }
      } else if (sortField === "approval_status") {
        const getApprovalRank = (s: MissionStudentProgressItem) => {
          if (s.submission_status !== "submitted") return s.is_exempt ? 1 : 0;
          if (s.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL)
            return 4;
          if (s.approval_status === SubmissionApprovalStatus.APPROVED) return 3;
          return 2;
        };
        comparison = getApprovalRank(b) - getApprovalRank(a);
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [
    allStudents,
    activeTab,
    selectedClassId,
    approvalFilter,
    deferredSearchQuery,
    sortField,
    sortDirection,
  ]);

  const assignedClasses = useMemo(
    () => mission.assigned_classes ?? [],
    [mission.assigned_classes]
  );

  const classFilterOptions: TeacherSelectOption[] = useMemo(
    () => [
      {
        label: "Tất cả các lớp",
        value: "all",
        badge: `${kpis.totalCount}`,
      },
      ...assignedClasses.map((cls) => ({
        label: cls.class_name,
        value: cls.id,
        badge: `${cls.student_count} HS`,
      })),
    ],
    [assignedClasses, kpis.totalCount]
  );

  const approvalFilterOptions: TeacherSelectOption[] = useMemo(
    () => [
      { label: "Tất cả trạng thái duyệt", value: "all" },
      {
        label: "Chờ cô duyệt",
        value: SubmissionApprovalStatus.PENDING_APPROVAL,
        badge: `${kpis.pendingCount}`,
      },
      {
        label: "Đã duyệt",
        value: SubmissionApprovalStatus.APPROVED,
        badge: `${kpis.approvedCount}`,
      },
    ],
    [kpis.pendingCount, kpis.approvedCount]
  );

  // Sao chép danh sách học sinh chưa nộp (loại trừ học sinh được miễn) gửi nhóm Zalo phụ huynh
  const handleCopyUnsubmittedZalo = useCallback(async () => {
    const unsubmitted = allStudents.filter(
      (s) =>
        s.submission_status === "not_submitted" &&
        !s.is_exempt &&
        (selectedClassId === "all" || s.class_id === selectedClassId)
    );

    if (unsubmitted.length === 0) {
      toast.info("Tất cả học sinh đã nộp hoặc được miễn bài tập này!");
      return;
    }

    const lines = [
      `📌 Nhắc bài tập: ${mission.title}`,
      `Danh sách ${unsubmitted.length} bạn chưa nộp bài:`,
      ...unsubmitted.map(
        (s, idx) =>
          `${idx + 1}. ${s.student_name}${s.student_phone ? ` (${s.student_phone})` : ""}`
      ),
      "Phụ huynh nhắc con hoàn thành và nộp bài sớm nhé! 🌟",
    ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success(
        `Đã sao chép danh sách ${unsubmitted.length} học sinh chưa nộp để dán vào Zalo!`
      );
    } catch {
      toast.error("Trình duyệt chặn quyền sao chép tự động.");
    }
  }, [allStudents, mission.title, selectedClassId]);

  const handleCopyParentPhone = useCallback(
    async (studentName: string, phone: string) => {
      try {
        await navigator.clipboard.writeText(phone);
        toast.success(`Đã sao chép SĐT phụ huynh em ${studentName}: ${phone}`);
      } catch {
        toast.error(
          `Không thể sao chép tự động. SĐT phụ huynh em ${studentName}: ${phone}`
        );
      }
    },
    []
  );

  // Điều hướng thẳng sang Studio của đúng học sinh (0 redirect thừa)
  const handleGoToStudio = useCallback(
    (studentId?: string) => {
      onClose();
      if (studentId) {
        router.push(AppRoutes.TEACHER.STUDENT_GRADING(mission.id, studentId));
      } else {
        router.push(AppRoutes.TEACHER.SUBMISSION_DETAIL(mission.id));
      }
    },
    [mission.id, onClose, router]
  );

  const handleRetry = useCallback(async () => {
    await rawMutate();
  }, [rawMutate]);

  const isLoading = isLoadingRaw && !data;
  const isError = Boolean(error) && !data && !isValidating;

  return {
    isLoading,
    isError,
    isValidating,
    handleRetry,
    assignedClasses,
    ...kpis,
    activeTab,
    setActiveTab,
    selectedClassId,
    setSelectedClassId,
    approvalFilter,
    setApprovalFilter,
    searchQuery,
    setSearchQuery,
    sortField,
    sortDirection,
    handleSortToggle,
    exemptingStudentId,
    handleToggleExempt,
    filteredStudents,
    classFilterOptions,
    approvalFilterOptions,
    handleCopyUnsubmittedZalo,
    handleCopyParentPhone,
    handleGoToStudio,
  };
}
