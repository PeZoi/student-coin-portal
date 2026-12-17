"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { KeyedMutator, useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import { getErrorMessage } from "@/lib/http/httpClient";
import { TeacherMissionItem, MissionFormValues } from "../types";
import { missionService } from "../services/missionService";
import { useMissionModals } from "./useMissionModals";

type MissionListSwrKey = string | readonly [string, ...unknown[]];

function isSameSwrKey(key: unknown, target: MissionListSwrKey): boolean {
  if (typeof target === "string") {
    return key === target;
  }
  return (
    Array.isArray(key) &&
    key.length === target.length &&
    key[0] === target[0] &&
    key[1] === target[1]
  );
}

interface UseMissionMutationsParams {
  swrKey: MissionListSwrKey;
  isAdmin: boolean;
  mutateMissions: KeyedMutator<TeacherMissionItem[]>;
  selectedIds: string[];
  handleClearSelection: () => void;
  modals: ReturnType<typeof useMissionModals>;
}

/**
 * Micro-Hook 4: Quản lý toàn bộ API Mutations & Local SWR Cache Patch 0ms
 * - Triệt tiêu hoàn toàn bug Duplicate Fetch (chỉ invalidate các cache khác `swrKey` hiện tại)
 * - Patch ngay SWR cache cục bộ (0ms) cho Toggle, Delete, Restore, Permanent Delete và Batch Actions
 * - Dùng refs cập nhật trong `useEffect` (chuẩn React 19 `react-hooks/refs`) để giữ callback ổn định
 */
export function useMissionMutations({
  swrKey,
  isAdmin,
  mutateMissions,
  selectedIds,
  handleClearSelection,
  modals,
}: UseMissionMutationsParams) {
  const { mutate: globalMutate } = useSWRConfig();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [batchActionLoading, setBatchActionLoading] = useState<string | null>(
    null
  );

  const selectedIdsRef = useRef(selectedIds);
  const modalsRef = useRef(modals);

  useEffect(() => {
    selectedIdsRef.current = selectedIds;
    modalsRef.current = modals;
  }, [selectedIds, modals]);

  /**
   * Invalidate nền các cache liên quan (loại trừ chính `swrKey` đang active để không bao giờ bắn request trùng!)
   */
  const invalidateSecondaryCachesInBackground = useCallback(() => {
    const matchesAnyMissionList = matchKeyPrefix(CACHE_KEYS.MISSIONS.ALL_PREFIX);
    void invalidateSwrKeys(globalMutate, [
      (key) => matchesAnyMissionList(key) && !isSameSwrKey(key, swrKey),
      matchKeyPrefix(CACHE_KEYS.SUBMISSIONS.OVERVIEW_PREFIX),
      matchKeyPrefix(CACHE_KEYS.SIDEBAR.TEACHER_BADGES_PREFIX),
      matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
    ]);
  }, [globalMutate, swrKey]);

  // 1. Tạo mới / Nhân bản / Chỉnh sửa bài tập
  const handleMissionFormSubmit = useCallback(
    async (values: MissionFormValues): Promise<boolean> => {
      const editing = modalsRef.current.editingMission;
      setIsSubmitting(true);
      try {
        if (editing) {
          await missionService.updateMission(editing.id, values);
          toast.success("Đã cập nhật bài tập thành công!");
        } else {
          const created = await missionService.createMission(values);
          toast.success(
            created.count > 1
              ? `Đã giao bài tập độc lập cho ${created.count} lớp học thành công!`
              : "Đã giao bài tập mới thành công!"
          );
        }

        await mutateMissions();
        invalidateSecondaryCachesInBackground();
        modalsRef.current.handleCloseMissionForm();
        return true;
      } catch (err: unknown) {
        toast.error(
          getErrorMessage(err, "Không thể lưu thông tin bài tập.")
        );
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [invalidateSecondaryCachesInBackground, mutateMissions]
  );

  // 2. Bật / Tắt nhận bài nhanh (Optimistic UI 0ms, 0 refetch thừa)
  const handleToggleMissionStatus = useCallback(
    async (mission: TeacherMissionItem) => {
      const nextActive = !mission.is_active;

      await mutateMissions(
        (prev) =>
          prev?.map((m) =>
            m.id === mission.id ? { ...m, is_active: nextActive } : m
          ),
        { revalidate: false }
      );

      try {
        await missionService.toggleMissionStatus(mission.id, nextActive);
        invalidateSecondaryCachesInBackground();

        toast.success(
          nextActive
            ? `Đã mở nhận bài cho "${mission.title}"!`
            : `Đã tạm đóng "${mission.title}".`
        );
      } catch (err: unknown) {
        // Rollback chính xác trạng thái cũ
        await mutateMissions(
          (prev) =>
            prev?.map((m) =>
              m.id === mission.id ? { ...m, is_active: mission.is_active } : m
            ),
          { revalidate: false }
        );
        toast.error(
          getErrorMessage(err, "Không thể đổi trạng thái bài tập.")
        );
      }
    },
    [invalidateSecondaryCachesInBackground, mutateMissions]
  );

  // 3. Xóa bài tập thông minh (`safe_delete_mission`) + Local SWR patch 0ms
  const handleConfirmDelete = useCallback(async (): Promise<boolean> => {
    const target = modalsRef.current.deletingMission;
    if (!target) return false;

    setIsSubmitting(true);
    try {
      const res = await missionService.deleteMission(target.id);
      const isHardDeleted = res.resultType === "HARD_DELETED";

      await mutateMissions(
        (prev) => {
          if (!prev) return prev;
          if (isHardDeleted || !isAdmin) {
            return prev.filter((m) => m.id !== target.id);
          }
          return prev.map((m) =>
            m.id === target.id
              ? { ...m, is_deleted: true, is_active: false }
              : m
          );
        },
        { revalidate: false }
      );
      invalidateSecondaryCachesInBackground();

      if (isHardDeleted) {
        toast.success(`Đã xóa vĩnh viễn bài tập "${target.title}".`);
      } else {
        toast.success(`Đã chuyển bài tập "${target.title}" vào thùng rác.`);
      }

      modalsRef.current.handleCloseDeleteModal();
      return true;
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Không thể xóa bài tập."));
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [invalidateSecondaryCachesInBackground, isAdmin, mutateMissions]);

  // 4. Khôi phục bài tập từ thùng rác + Local SWR patch 0ms
  const handleRestoreMission = useCallback(
    async (mission: TeacherMissionItem) => {
      setRestoringId(mission.id);
      try {
        await missionService.restoreMission(mission.id);
        await mutateMissions(
          (prev) =>
            prev?.map((m) =>
              m.id === mission.id
                ? { ...m, is_deleted: false, is_active: true }
                : m
            ),
          { revalidate: false }
        );
        invalidateSecondaryCachesInBackground();
        toast.success(`Đã khôi phục bài tập "${mission.title}"!`);
      } catch (err: unknown) {
        toast.error(getErrorMessage(err, "Không thể khôi phục bài tập."));
      } finally {
        setRestoringId(null);
      }
    },
    [invalidateSecondaryCachesInBackground, mutateMissions]
  );

  // 5. Xóa vĩnh viễn 1 bài tập (Admin) + Local SWR patch 0ms
  const handleConfirmPermanentDelete =
    useCallback(async (): Promise<boolean> => {
      const target = modalsRef.current.permanentTargetMission;
      if (!target) return false;

      setIsSubmitting(true);
      try {
        await missionService.permanentDeleteMission(target.id);
        await mutateMissions(
          (prev) => prev?.filter((m) => m.id !== target.id),
          { revalidate: false }
        );
        invalidateSecondaryCachesInBackground();
        toast.success(`Đã xóa vĩnh viễn bài tập "${target.title}".`);
        modalsRef.current.handleClosePermanentModal();
        return true;
      } catch (err: unknown) {
        toast.error(getErrorMessage(err, "Không thể xóa vĩnh viễn bài tập."));
        return false;
      } finally {
        setIsSubmitting(false);
      }
    }, [invalidateSecondaryCachesInBackground, mutateMissions]);

  // 6. Các thao tác hàng loạt (Batch Actions)
  const handleBatchActivate = useCallback(async () => {
    const ids = selectedIdsRef.current;
    if (ids.length === 0) return;
    const idSet = new Set(ids);

    setBatchActionLoading("activate");
    try {
      await missionService.batchActions("activate", ids);
      await mutateMissions(
        (prev) =>
          prev?.map((m) => (idSet.has(m.id) ? { ...m, is_active: true } : m)),
        { revalidate: false }
      );
      invalidateSecondaryCachesInBackground();
      toast.success(`Đã mở nhận bài cho ${ids.length} bài tập!`);
      handleClearSelection();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Lỗi thao tác hàng loạt."));
    } finally {
      setBatchActionLoading(null);
    }
  }, [
    handleClearSelection,
    invalidateSecondaryCachesInBackground,
    mutateMissions,
  ]);

  const handleBatchDeactivate = useCallback(async () => {
    const ids = selectedIdsRef.current;
    if (ids.length === 0) return;
    const idSet = new Set(ids);

    setBatchActionLoading("deactivate");
    try {
      await missionService.batchActions("deactivate", ids);
      await mutateMissions(
        (prev) =>
          prev?.map((m) => (idSet.has(m.id) ? { ...m, is_active: false } : m)),
        { revalidate: false }
      );
      invalidateSecondaryCachesInBackground();
      toast.success(`Đã tạm đóng ${ids.length} bài tập.`);
      handleClearSelection();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Lỗi thao tác hàng loạt."));
    } finally {
      setBatchActionLoading(null);
    }
  }, [
    handleClearSelection,
    invalidateSecondaryCachesInBackground,
    mutateMissions,
  ]);

  const handleBatchSoftDelete = useCallback(async () => {
    const ids = selectedIdsRef.current;
    if (ids.length === 0) return;

    setBatchActionLoading("delete_soft");
    try {
      const res = await missionService.batchActions("delete_soft", ids);
      await mutateMissions();
      invalidateSecondaryCachesInBackground();
      toast.success(`Đã xử lý xóa ${res.affectedCount} bài tập.`);
      handleClearSelection();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Lỗi thao tác hàng loạt."));
    } finally {
      setBatchActionLoading(null);
    }
  }, [
    handleClearSelection,
    invalidateSecondaryCachesInBackground,
    mutateMissions,
  ]);

  const handleBatchRestore = useCallback(async () => {
    const ids = selectedIdsRef.current;
    if (ids.length === 0) return;
    const idSet = new Set(ids);

    setBatchActionLoading("restore");
    try {
      await missionService.batchActions("restore", ids);
      await mutateMissions(
        (prev) =>
          prev?.map((m) =>
            idSet.has(m.id) ? { ...m, is_deleted: false, is_active: true } : m
          ),
        { revalidate: false }
      );
      invalidateSecondaryCachesInBackground();
      toast.success(`Đã khôi phục ${ids.length} bài tập!`);
      handleClearSelection();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Lỗi thao tác hàng loạt."));
    } finally {
      setBatchActionLoading(null);
    }
  }, [
    handleClearSelection,
    invalidateSecondaryCachesInBackground,
    mutateMissions,
  ]);

  const handleConfirmBatchPermanentDelete =
    useCallback(async (): Promise<boolean> => {
      const ids = selectedIdsRef.current;
      if (ids.length === 0) return false;
      const idSet = new Set(ids);

      setBatchActionLoading("delete_permanent");
      try {
        await missionService.batchActions("delete_permanent", ids);
        await mutateMissions(
          (prev) => prev?.filter((m) => !idSet.has(m.id)),
          { revalidate: false }
        );
        invalidateSecondaryCachesInBackground();
        toast.success(`Đã xóa vĩnh viễn ${ids.length} bài tập.`);
        modalsRef.current.handleCloseBatchPermanentModal();
        handleClearSelection();
        return true;
      } catch (err: unknown) {
        toast.error(getErrorMessage(err, "Lỗi thao tác hàng loạt."));
        return false;
      } finally {
        setBatchActionLoading(null);
      }
    }, [
      handleClearSelection,
      invalidateSecondaryCachesInBackground,
      mutateMissions,
    ]);

  return useMemo(
    () => ({
      isSubmitting,
      restoringId,
      batchActionLoading,
      handleMissionFormSubmit,
      handleToggleMissionStatus,
      handleConfirmDelete,
      handleRestoreMission,
      handleConfirmPermanentDelete,
      handleBatchActivate,
      handleBatchDeactivate,
      handleBatchSoftDelete,
      handleBatchRestore,
      handleConfirmBatchPermanentDelete,
    }),
    [
      isSubmitting,
      restoringId,
      batchActionLoading,
      handleMissionFormSubmit,
      handleToggleMissionStatus,
      handleConfirmDelete,
      handleRestoreMission,
      handleConfirmPermanentDelete,
      handleBatchActivate,
      handleBatchDeactivate,
      handleBatchSoftDelete,
      handleBatchRestore,
      handleConfirmBatchPermanentDelete,
    ]
  );
}
