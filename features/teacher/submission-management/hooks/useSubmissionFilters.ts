"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import { AiGradingStatus, SubmissionApprovalStatus } from "@/constants";
import { AppRoutes } from "@/constants/routes";
import { IMAGE_VIEWER_CONFIG, SUBMISSION_GRADING_CONFIG } from "../constants";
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
 * xác định bài nộp đang chấm (`activeSubmission`), học sinh trước (`prevSubmission`)
 * và học sinh chờ duyệt kế tiếp (`nextPendingSubmission`)
 * - Đã tách `activePhotoIndex` về `useImageViewer` để lật ảnh không re-render toàn cây Context!
 */
export function useSubmissionFilters({
  submissionsList,
  initialMissionId,
  initialViewMode,
  initialStudentId,
}: UseSubmissionFiltersParams) {
  const params = useParams();
  const urlMissionId =
    (params?.id as string | undefined) || initialMissionId || null;
  const urlStudentId =
    (params?.studentId as string | undefined) || initialStudentId || null;

  // Hỗ trợ chuyển học sinh tức thì 0ms trên Client (giữ Fullscreen & 0 round-trip DB)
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

  const viewMode: MissionDetailViewMode = urlMissionId
    ? effectiveStudentId
      ? "studio"
      : (initialViewMode ?? "roster")
    : "roster";

  // Đồng bộ khi người dùng nhấn nút Back/Forward của trình duyệt
  useEffect(() => {
    if (!urlMissionId) return;
    const handlePopState = () => {
      const prefix = `${AppRoutes.TEACHER.SUBMISSION_DETAIL(urlMissionId)}/`;
      const path = window.location.pathname;
      if (path.startsWith(prefix)) {
        const nextId = decodeURIComponent(
          path.slice(prefix.length).split("/")[0] || ""
        );
        setClientStudentOverride({
          baseUrlStudentId: urlStudentId,
          studentId: nextId || null,
        });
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
      setClientStudentOverride({
        baseUrlStudentId: urlStudentId,
        studentId: nextStudentId,
      });
      const nextUrl = AppRoutes.TEACHER.STUDENT_GRADING(
        urlMissionId,
        nextStudentId
      );
      if (
        typeof window !== "undefined" &&
        window.location.pathname !== nextUrl
      ) {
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
  const activeSubmissionIndex = useMemo(() => {
    if (!effectiveStudentId) return -1;
    return submissionsList.findIndex(
      (s) => s.student_id === effectiveStudentId || s.id === effectiveStudentId
    );
  }, [submissionsList, effectiveStudentId]);

  const activeSubmission =
    activeSubmissionIndex >= 0 ? submissionsList[activeSubmissionIndex] : null;

  // Học sinh trước đó trong danh sách đã nộp (giúp cô giáo quay lại bài vừa chấm 0ms)
  const prevSubmission = useMemo(() => {
    if (activeSubmissionIndex <= 0) return null;
    return submissionsList[activeSubmissionIndex - 1] ?? null;
  }, [submissionsList, activeSubmissionIndex]);

  // Học sinh chờ duyệt kế tiếp (khác bài đang xem)
  const nextPendingSubmission = useMemo(() => {
    const pendingList = submissionsList.filter(
      (s) =>
        s.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL &&
        s.id !== activeSubmission?.id
    );
    if (pendingList.length === 0) return null;

    if (activeSubmissionIndex >= 0) {
      const afterCurrent = submissionsList
        .slice(activeSubmissionIndex + 1)
        .find(
          (s) =>
            s.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL
        );
      if (afterCurrent) return afterCurrent;
    }

    return pendingList[0];
  }, [submissionsList, activeSubmission, activeSubmissionIndex]);

  // Tải ngầm sẵn ảnh bài làm của học sinh chờ duyệt tiếp theo vào cache trình duyệt
  const preloadedImageUrlsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (typeof window === "undefined" || !nextPendingSubmission) return;
    const urls = nextPendingSubmission.proof_image_urls.slice(
      0,
      IMAGE_VIEWER_CONFIG.PRELOAD_NEXT_IMAGES_COUNT
    );
    for (const url of urls) {
      if (!url || preloadedImageUrlsRef.current.has(url)) continue;
      preloadedImageUrlsRef.current.add(url);
      const img = new window.Image();
      img.src = url;
    }
  }, [nextPendingSubmission]);

  return useMemo(
    () => ({
      selectedMissionId,
      viewMode,
      activeSubmission,
      prevSubmission,
      nextPendingSubmission,
      selectStudentInStudio,
      ...kpiStats,
    }),
    [
      selectedMissionId,
      viewMode,
      activeSubmission,
      prevSubmission,
      nextPendingSubmission,
      selectStudentInStudio,
      kpiStats,
    ]
  );
}
