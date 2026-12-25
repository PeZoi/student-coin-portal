"use client";

import { useState, useEffect, useCallback } from "react";
import { MissionFilter, StudentMissionListItem } from "../types";

// Re-export giữ tương thích các component đang import từ useMissionFilter
export {
  checkIsMissionOverdue,
  checkIsMissionWithinDeadline,
} from "../utils/missionFilterHelpers";

/**
 * Custom hook quản lý trạng thái tab lọc (Còn hạn / Đã nộp / Chưa nộp),
 * bài tập đang chọn và điều hướng Danh sách <-> Chi tiết (hỗ trợ nút Back vật lý popstate)
 */
export function useMissionFilter() {
  const [selectedFilter, setSelectedFilter] = useState<MissionFilter>("pending");
  const [selectedMissionId, setSelectedMissionId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      return url.searchParams.get("mission") ?? "";
    }
    return "";
  });
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      return url.searchParams.has("mission");
    }
    return false;
  });
  const [mobileTab, setMobileTab] = useState<"list" | "detail">(() => {
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      return url.searchParams.has("mission") ? "detail" : "list";
    }
    return "list";
  });

  const handleSelectFilter = useCallback((filter: MissionFilter) => {
    setSelectedFilter(filter);
  }, []);

  const handleOpenDetailSheet = useCallback(
    (mission: Pick<StudentMissionListItem, "id">) => {
      setSelectedMissionId(mission.id);
      setIsDetailSheetOpen(true);
      setMobileTab("detail");

      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        if (url.searchParams.get("mission") !== mission.id) {
          url.searchParams.set("mission", mission.id);
          window.history.pushState(
            { missionSheetOpen: true, missionId: mission.id },
            "",
            url.toString()
          );
        }
      }
    },
    []
  );

  const handleCloseDetailSheet = useCallback(() => {
    setIsDetailSheetOpen(false);
    setMobileTab("list");

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.has("mission")) {
        url.searchParams.delete("mission");
        window.history.replaceState({}, "", url.toString());
      }
    }
  }, []);

  const handleSelectMission = useCallback(
    (mission: StudentMissionListItem) => {
      handleOpenDetailSheet(mission);
    },
    [handleOpenDetailSheet]
  );

  const handleBackToMobileList = useCallback(() => {
    handleCloseDetailSheet();
  }, [handleCloseDetailSheet]);

  // Lắng nghe sự kiện popstate khi bấm nút Back của trình duyệt/điện thoại
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePopState = () => {
      const currentUrl = new URL(window.location.href);
      const missionIdInUrl = currentUrl.searchParams.get("mission");
      if (missionIdInUrl) {
        setSelectedMissionId(missionIdInUrl);
        setIsDetailSheetOpen(true);
        setMobileTab("detail");
      } else {
        setSelectedMissionId("");
        setIsDetailSheetOpen(false);
        setMobileTab("list");
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  return {
    selectedFilter,
    setSelectedFilter: handleSelectFilter,
    selectedMissionId,
    mobileTab,
    setMobileTab,
    isDetailSheetOpen,
    setIsDetailSheetOpen,
    handleOpenDetailSheet,
    handleCloseDetailSheet,
    handleSelectMission,
    handleBackToMobileList,
  };
}
