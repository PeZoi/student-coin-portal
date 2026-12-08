"use client";

import useSWR from "swr";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { studentMissionService } from "../services/studentMissionService";
import { StudentMissionsPayload } from "../types";

const EMPTY_MISSIONS_PAYLOAD: StudentMissionsPayload = {
  missions: [],
  maxUploadFileSizeMb: 5,
  maxUploadImages: 5,
  lateSubmissionGraceDays: 7,
  serverNowIso: "",
};

/**
 * Micro-Hook 1: Quản lý Data Fetching 2 tầng (SSR initialData + SWR Cache)
 */
export function useStudentMissionsData(initialData?: StudentMissionsPayload) {
  const { data, mutate, isLoading, error } = useSWR<StudentMissionsPayload>(
    CACHE_KEYS.MISSIONS.STUDENT_LIST,
    () => studentMissionService.getMissions(),
    {
      fallbackData: initialData,
      revalidateOnMount: !initialData,
      revalidateIfStale: !initialData,
      revalidateOnFocus: false,
    }
  );

  const payload = data ?? initialData ?? EMPTY_MISSIONS_PAYLOAD;

  return {
    missions: payload.missions,
    maxUploadFileSizeMb: payload.maxUploadFileSizeMb,
    maxUploadImages: payload.maxUploadImages,
    lateSubmissionGraceDays: payload.lateSubmissionGraceDays,
    isLoading: isLoading && !data && !initialData,
    isError: Boolean(error),
    mutate,
  };
}
