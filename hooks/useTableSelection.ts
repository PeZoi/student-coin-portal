"use client";

import { useState, useCallback, useMemo } from "react";

/**
 * Hook dùng chung quản lý chọn checkbox nhiều dòng trong bảng dữ liệu (Batch / Table Selection)
 * - Memoize return object & dùng Set O(1) cho `isAllSelected`
 */
export function useTableSelection<T extends string = string>(
  initialSelected: T[] = []
) {
  const [selectedIds, setSelectedIds] = useState<T[]>(initialSelected);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const handleToggleSelect = useCallback((id: T) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleSelectAll = useCallback((idsToSelect: T[]) => {
    setSelectedIds((prev) => {
      if (idsToSelect.length === 0) return [];
      const prevSet = new Set(prev);
      const allVisibleSelected = idsToSelect.every((id) => prevSet.has(id));
      return allVisibleSelected ? [] : idsToSelect;
    });
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const isSelected = useCallback((id: T) => selectedSet.has(id), [selectedSet]);

  const isAllSelected = useCallback(
    (visibleIds: T[]) =>
      visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id)),
    [selectedSet]
  );

  return useMemo(
    () => ({
      selectedIds,
      setSelectedIds,
      handleToggleSelect,
      handleSelectAll,
      handleClearSelection,
      isSelected,
      isAllSelected,
    }),
    [
      selectedIds,
      handleToggleSelect,
      handleSelectAll,
      handleClearSelection,
      isSelected,
      isAllSelected,
    ]
  );
}
