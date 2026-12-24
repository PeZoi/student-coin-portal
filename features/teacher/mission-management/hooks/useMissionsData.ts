"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import useSWR, { KeyedMutator } from "swr";
import { toast } from "sonner";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";
import { useSeedSwrCache } from "@/hooks/useSeedSwrCache";
import { CACHE_KEYS } from "@/constants";
import { TeacherMissionItem, MissionAvailableClass } from "../types";
import { missionService } from "../services/missionService";

interface UseMissionsDataParams {
  initialMissions?: TeacherMissionItem[];
  initialClasses?: MissionAvailableClass[];
  initialClassId?: string;
  initialHasError?: boolean;
}

const EMPTY_MISSIONS: TeacherMissionItem[] = [];

/**
 * Micro-Hook 1: Data Fetching 2 tầng (SSR `initialMissions` + SWR theo lớp Workspace)
 * - Đọc trực tiếp primitive `selectedClassId` từ Zustand (chống re-render thừa)
 * - Bật `keepPreviousData: true` để chuyển lớp trên Header mượt không nháy Skeleton
 * - Bọc `mutateMissions` với `latestDataRef` để Optimistic/Local Patch hoạt động 0ms ngay sau SSR `fallbackData`
 */
export function useMissionsData({
  initialMissions,
  initialClasses,
  initialClassId,
  initialHasError = false,
}: UseMissionsDataParams) {
  const selectedWorkspaceClassId = useTeacherWorkspaceStore(
    (state) => state.selectedClassId
  );
  const workspaceClasses = useTeacherWorkspaceStore((state) => state.classes);
  const workspaceClassId = selectedWorkspaceClassId ?? initialClassId ?? null;

  const isMatchingInitialClass =
    !workspaceClassId || workspaceClassId === initialClassId;
  const hasServerInitial = Boolean(
    !initialHasError &&
      isMatchingInitialClass &&
      initialMissions !== undefined
  );

  const swrKey = CACHE_KEYS.MISSIONS.ALL(workspaceClassId);

  useSeedSwrCache(swrKey, initialMissions, hasServerInitial);

  const {
    data,
    mutate: rawMutateMissions,
    isLoading: isLoadingRaw,
    isValidating,
    error,
  } = useSWR<TeacherMissionItem[]>(
    swrKey,
    () =>
      missionService.getMissions({
        classId: workspaceClassId ?? undefined,
      }),
    {
      fallbackData: hasServerInitial ? initialMissions : undefined,
      revalidateOnMount: !hasServerInitial,
      revalidateIfStale: false,
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
      keepPreviousData: true,
    }
  );

  const missionsList = data ?? EMPTY_MISSIONS;

  const latestDataRef = useRef<TeacherMissionItem[] | undefined>(data);
  useEffect(() => {
    latestDataRef.current = data;
  }, [data]);

  const mutateMissions = useCallback<KeyedMutator<TeacherMissionItem[]>>(
    (updater, options) => {
      if (typeof updater === "function") {
        const fn = updater as (
          currentData?: TeacherMissionItem[]
        ) =>
          | TeacherMissionItem[]
          | Promise<TeacherMissionItem[] | undefined>
          | undefined;
        return rawMutateMissions(
          (prev) => fn(prev ?? latestDataRef.current),
          options
        );
      }
      return rawMutateMissions(updater, options);
    },
    [rawMutateMissions]
  );

  const availableClasses: MissionAvailableClass[] = useMemo(() => {
    if (workspaceClasses && workspaceClasses.length > 0) {
      return workspaceClasses.map((c) => ({
        id: c.id,
        class_name: c.class_name,
        student_count: c.student_count ?? 0,
        is_active: true,
      }));
    }
    return initialClasses ?? [];
  }, [workspaceClasses, initialClasses]);

  const handleRefresh = useCallback(async () => {
    try {
      await mutateMissions();
      toast.success("Đã làm mới danh sách bài tập!", {
        id: "missions-refresh",
        duration: 1800,
      });
    } catch (err: unknown) {
      const e = err instanceof Error ? err : new Error(String(err));
      toast.error(e.message || "Không thể làm mới danh sách bài tập.");
    }
  }, [mutateMissions]);

  const isLoading = isLoadingRaw && !data;
  const isRefreshing = isValidating && !isLoading;
  const isError =
    Boolean(error) || (initialHasError && !data && !isValidating);

  return useMemo(
    () => ({
      swrKey,
      workspaceClassId,
      missionsList,
      availableClasses,
      mutateMissions,
      isLoading,
      isRefreshing,
      isError,
      handleRefresh,
    }),
    [
      swrKey,
      workspaceClassId,
      missionsList,
      availableClasses,
      mutateMissions,
      isLoading,
      isRefreshing,
      isError,
      handleRefresh,
    ]
  );
}
