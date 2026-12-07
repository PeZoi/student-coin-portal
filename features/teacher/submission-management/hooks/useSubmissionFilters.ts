"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import { AiGradingStatus, SubmissionApprovalStatus } from "@/constants";
import { AppRoutes } from "@/constants/routes";
import { SUBMISSION_GRADING_CONFIG } from "../constants";
import {
  TeacherGradingSubmissionItem,
  MissionDetailViewMode,
} from "../types";

interface UseSubmissionFiltersParams {
  submissionsList: TeacherGradingSubmissionItem[];
  initialMissionId?: string;
  initialViewMode?: MissionDetailViewMode;
  initialStudentId?: string;
}

/**
 * Micro-Hook: Điều hướng URL (Single Source of Truth), Thống kê KPI Level 2,
 * xác định bài nộp đang chấm (`activeSubmission`) và học sinh chờ duyệt kế tiếp (`nextPendingSubmission`)
 */
export function useSubmissionFilters({
  submissionsList,
  initialMissionId,
  initialViewMode,
  initialStudentId,
}: UseSubmissionFiltersParams) {
  // Đọc thông số trực tiếp từ URL (Single Source of Truth)
  const params = useParams();
  const urlMissionId =
    (params?.id as string | undefined) || initialMissionId || null;
  const urlStudentId =
    (params?.studentId as string | undefined) || initialStudentId || null;

  // Hỗ trợ chuyển học sinh tức thì trên Client (giữ nguyên chế độ toàn màn hình & 0ms tải lại DB)
  const [clientStudentOverride, setClientStudentOverride] = useState<{
    baseUrlStudentId: string | null;
    studentId: string | null;
  } | null>(null);

  const effectiveStudentId =
    clientStudentOverride &&
    clientStudentOverride.baseUrlStudentId === urlStudentId
      ? clientStudentOverride.studentId
      : urlStudentId;

  const selectedMissionId = urlMissionId;

  // Quyết định chế độ xem hoàn toàn dựa vào URL hoặc student đang chọn trên Client
  const viewMode: MissionDetailViewMode = urlMissionId
    ? effectiveStudentId
      ? "studio"
      : (initialViewMode ?? "roster")
    : "roster";

  // Trang ảnh đang soi (0-based index)
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);

  // Đồng bộ khi người dùng nhấn nút Back/Forward của trình duyệt
  useEffect(() => {
    if (!urlMissionId) return;
    const handlePopState = () => {
      const prefix = `${AppRoutes.TEACHER.SUBMISSION_DETAIL(urlMissionId)}/`;
      const path = window.location.pathname;
      if (path.startsWith(prefix)) {
        const nextId = decodeURIComponent(path.slice(prefix.length).split("/")[0] || "");
        setClientStudentOverride({
          baseUrlStudentId: urlStudentId,
          studentId: nextId || null,
        });
        setActivePhotoIndex(0);
      } else {
        setClientStudentOverride(null);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [urlMissionId, urlStudentId]);

  const selectStudentInStudio = useCallback(
    (nextStudentId: string) => {
      if (!urlMissionId || !nextStudentId) return;
      setActivePhotoIndex(0);
      setClientStudentOverride({
        baseUrlStudentId: urlStudentId,
        studentId: nextStudentId,
      });
      const nextUrl = AppRoutes.TEACHER.STUDENT_GRADING(
        urlMissionId,
        nextStudentId
      );
      if (typeof window !== "undefined" && window.location.pathname !== nextUrl) {
        window.history.pushState(null, "", nextUrl);
      }
    },
    [urlMissionId, urlStudentId]
  );

  // Thống kê KPIs trên phạm vi bài tập đang chọn
  const kpiStats = useMemo(() => {
    let pendingCount = 0;
    let approvedCount = 0;
    let rejectedCount = 0;
    let lateCount = 0;
    const validAiPendingIds: string[] = [];
    let validAiPendingTotalCoins = 0;
    const batchAiGradableIds: string[] = [];

    for (const sub of submissionsList) {
      if (sub.is_late) {
        lateCount += 1;
      }
      if (sub.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL) {
        pendingCount += 1;
        if (
          sub.ai_grading_status === AiGradingStatus.COMPLETED &&
          sub.readable &&
          sub.ai_score !== null &&
          sub.ai_score >=
            SUBMISSION_GRADING_CONFIG.VALID_AI_BATCH_APPROVE_MIN_SCORE
        ) {
          validAiPendingIds.push(sub.id);
          validAiPendingTotalCoins += sub.ai_suggested_coins;
        } else if (
          !sub.is_media_purged &&
          sub.proof_image_urls.length > 0 &&
          (sub.ai_grading_status === AiGradingStatus.FAILED ||
            ((sub.ai_grading_status === AiGradingStatus.IDLE ||
              sub.ai_grading_status === AiGradingStatus.SKIPPED) &&
              sub.ai_score === null))
        ) {
          batchAiGradableIds.push(sub.id);
        }
      } else if (sub.approval_status === SubmissionApprovalStatus.APPROVED) {
        approvedCount += 1;
      } else if (sub.approval_status === SubmissionApprovalStatus.REJECTED) {
        rejectedCount += 1;
      }
    }

    return {
      totalCount: submissionsList.length,
      pendingCount,
      approvedCount,
      rejectedCount,
      lateCount,
      validAiPendingIds,
      validAiPendingCount: validAiPendingIds.length,
      validAiPendingTotalCoins,
      batchAiGradableIds,
      batchAiGradableCount: batchAiGradableIds.length,
    };
  }, [submissionsList]);

  // Tìm bài nộp đích danh của học sinh đang xem
  const activeSubmission = useMemo(() => {
    if (!effectiveStudentId) return null;
    return (
      submissionsList.find(
        (s) =>
          s.student_id === effectiveStudentId || s.id === effectiveStudentId
      ) ?? null
    );
  }, [submissionsList, effectiveStudentId]);

  // Tìm học sinh chờ duyệt kế tiếp (khác bài đang xem) để hiển thị nút "Chấm học sinh tiếp theo →"
  const nextPendingSubmission = useMemo(() => {
    const pendingList = submissionsList.filter(
      (s) =>
        s.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL &&
        s.id !== activeSubmission?.id
    );
    if (pendingList.length === 0) return null;

    if (activeSubmission) {
      const currentIdx = submissionsList.findIndex(
        (s) => s.id === activeSubmission.id
      );
      if (currentIdx >= 0) {
        const afterCurrent = submissionsList
          .slice(currentIdx + 1)
          .find(
            (s) =>
              s.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL
          );
        if (afterCurrent) return afterCurrent;
      }
    }

    return pendingList[0];
  }, [submissionsList, activeSubmission]);

  // Tải ngầm sẵn ảnh bài làm của học sinh tiếp theo vào cache trình duyệt
  const preloadedImageUrlsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (typeof window === "undefined" || !nextPendingSubmission) return;
    const urls = nextPendingSubmission.proof_image_urls.slice(0, 3);
    for (const url of urls) {
      if (!url || preloadedImageUrlsRef.current.has(url)) continue;
      preloadedImageUrlsRef.current.add(url);
      const img = new window.Image();
      img.src = url;
    }
  }, [nextPendingSubmission]);

  // Đảm bảo activePhotoIndex luôn hợp lệ với số ảnh của bài đang xem
  const safePhotoIndex = useMemo(() => {
    if (!activeSubmission) return 0;
    const maxIdx = Math.max(0, activeSubmission.proof_image_urls.length - 1);
    return activePhotoIndex > maxIdx ? 0 : activePhotoIndex;
  }, [activeSubmission, activePhotoIndex]);

  return {
    selectedMissionId,
    viewMode,
    activeSubmission,
    nextPendingSubmission,
    selectStudentInStudio,
    activePhotoIndex: safePhotoIndex,
    setActivePhotoIndex,
    ...kpiStats,
  };
}
