"use client";

import useSWR from "swr";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import {
  DEMO_TOUR_MISSION,
  DEMO_TOUR_MISSION_ID,
} from "@/features/student/onboarding/constants/mockTourData";
import { studentMissionService } from "../services/studentMissionService";
import { StudentMissionDetailPayload, StudentMissionItem } from "../types";

/**
 * Lazy-load chi tiết 1 bài tập (mô tả, bản nộp mới nhất & lỗi AI) kèm cache SWR
 * - Quay lại mở lại bài đã xem là 0ms (không gọi API lại)
 * - Tự bỏ qua API nếu đang mở bài mẫu Hướng dẫn tân thủ
 */
export function useStudentMissionDetail(missionId?: string | null) {
  const isDemoMission = missionId === DEMO_TOUR_MISSION_ID;
  const shouldFetch = Boolean(missionId && !isDemoMission);

  const { data, error, isLoading, mutate } =
    useSWR<StudentMissionDetailPayload>(
      shouldFetch ? CACHE_KEYS.MISSIONS.STUDENT_DETAIL(missionId!) : null,
      () => studentMissionService.getMissionDetail(missionId!),
      {
        revalidateOnFocus: false,
        revalidateIfStale: false,
      }
    );

  const detailMission: StudentMissionItem | undefined = isDemoMission
    ? DEMO_TOUR_MISSION
    : data?.mission;

  return {
    detailMission,
    detailPayload: data,
    isLoading: shouldFetch && isLoading && !data,
    isError: shouldFetch && Boolean(error),
    mutateDetail: mutate,
    retryDetail: () => {
      void mutate();
    },
  };
}
