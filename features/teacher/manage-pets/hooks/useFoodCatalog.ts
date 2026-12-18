"use client";

import { useCallback, useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys } from "@/lib/cache/swrCache";
import { FOOD_SIZE_META } from "../constants/petUiMeta";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { petManagementService } from "../services/petManagementService";
import { FoodSize, ManagedFoodFormInput, ManagedFoodItem } from "../types";

const NO_PERMISSION_MSG =
  "Chỉ Quản trị viên (Admin) hoặc Tổ trưởng chuyên môn (Super Teacher) mới có quyền thực hiện.";

export function useFoodCatalog() {
  const { mutate: globalMutate } = useSWRConfig();
  const { initialData, canManage, mutateStats, closeFoodModal } =
    usePetManagementContext();

  const [foodSearch, setFoodSearch] = useState("");
  const [foodSizeFilter, setFoodSizeFilter] = useState<"all" | FoodSize>("all");
  const [foodStatusFilter, setFoodStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [isSavingFood, setIsSavingFood] = useState(false);
  const [busyFoodIds, setBusyFoodIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const [deletingFoodTarget, setDeletingFoodTarget] =
    useState<ManagedFoodItem | null>(null);
  const [isDeletingFood, setIsDeletingFood] = useState(false);

  const { data: foods = initialData.foods, mutate } = useSWR(
    CACHE_KEYS.PETS.TEACHER_FOODS,
    () => petManagementService.getFoods(),
    {
      fallbackData: initialData.foods,
      revalidateOnMount: false,
      revalidateIfStale: false,
      revalidateOnFocus: false,
    }
  );

  const markBusy = useCallback((foodId: string, busy: boolean) => {
    setBusyFoodIds((prev) => {
      const next = new Set(prev);
      if (busy) {
        next.add(foodId);
      } else {
        next.delete(foodId);
      }
      return next;
    });
  }, []);

  const filteredFoods = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    return foods.filter((food) => {
      if (q) {
        const sizeLabel = FOOD_SIZE_META[food.size]?.label ?? "";
        const matched =
          food.name.toLowerCase().includes(q) ||
          food.description.toLowerCase().includes(q) ||
          sizeLabel.toLowerCase().includes(q);
        if (!matched) return false;
      }
      if (foodSizeFilter !== "all" && food.size !== foodSizeFilter) {
        return false;
      }
      if (foodStatusFilter === "active" && !food.isActive) return false;
      if (foodStatusFilter === "inactive" && food.isActive) return false;
      return true;
    });
  }, [foods, foodSearch, foodSizeFilter, foodStatusFilter]);

  const invalidateStudentPetCache = useCallback(() => {
    void mutateStats();
    void invalidateSwrKeys(globalMutate, [
      CACHE_KEYS.PETS.STUDENT_SHOP,
      CACHE_KEYS.PETS.STUDENT_BAG,
    ]);
  }, [globalMutate, mutateStats]);

  const handleSaveFood = useCallback(
    async (input: ManagedFoodFormInput, editingId?: string) => {
      if (!canManage) {
        toast.error(NO_PERMISSION_MSG);
        return;
      }

      setIsSavingFood(true);
      try {
        if (editingId) {
          const updated = await petManagementService.updateFood(
            editingId,
            input
          );
          await mutate(
            (prev) =>
              (prev ?? initialData.foods).map((item) =>
                item.id === editingId ? { ...item, ...updated } : item
              ),
            { revalidate: false }
          );
          toast.success(
            `Đã cập nhật thực phẩm "${updated.name ?? input.name}".`
          );
        } else {
          const created = await petManagementService.createFood(input);
          await mutate((prev) => [created, ...(prev ?? initialData.foods)], {
            revalidate: false,
          });
          toast.success(`Đã thêm thực phẩm mới "${created.name}".`);
        }
        closeFoodModal();
        invalidateStudentPetCache();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      } finally {
        setIsSavingFood(false);
      }
    },
    [
      canManage,
      closeFoodModal,
      initialData.foods,
      invalidateStudentPetCache,
      mutate,
    ]
  );

  const handleQuickUpdateFoodPrice = useCallback(
    async (foodId: string, newPrice: number): Promise<boolean> => {
      if (!canManage) {
        toast.error(NO_PERMISSION_MSG);
        return false;
      }

      const safePrice = Number.isFinite(newPrice)
        ? Math.max(0, Math.trunc(newPrice))
        : 0;

      markBusy(foodId, true);
      try {
        const updated = await petManagementService.updateFood(foodId, {
          priceCoins: safePrice,
        });
        await mutate(
          (prev) =>
            (prev ?? initialData.foods).map((item) =>
              item.id === foodId ? { ...item, ...updated } : item
            ),
          { revalidate: false }
        );
        toast.success(
          `Đã cập nhật giá thực phẩm thành ${safePrice.toLocaleString("vi-VN")} xu.`
        );
        invalidateStudentPetCache();
        return true;
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
        return false;
      } finally {
        markBusy(foodId, false);
      }
    },
    [canManage, initialData.foods, invalidateStudentPetCache, markBusy, mutate]
  );

  const handleToggleFoodActive = useCallback(
    async (food: ManagedFoodItem) => {
      if (!canManage) {
        toast.error(NO_PERMISSION_MSG);
        return;
      }

      const nextActive = !food.isActive;
      markBusy(food.id, true);
      try {
        const updated = await petManagementService.updateFood(food.id, {
          isActive: nextActive,
        });
        await mutate(
          (prev) =>
            (prev ?? initialData.foods).map((item) =>
              item.id === food.id ? { ...item, ...updated } : item
            ),
          { revalidate: false }
        );
        toast.success(
          (updated.isActive ?? nextActive)
            ? `Đã mở bán lại "${updated.name ?? food.name}".`
            : `Đã tạm ẩn "${updated.name ?? food.name}" khỏi cửa hàng.`
        );
        invalidateStudentPetCache();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      } finally {
        markBusy(food.id, false);
      }
    },
    [canManage, initialData.foods, invalidateStudentPetCache, markBusy, mutate]
  );

  const openDeleteFoodConfirm = useCallback(
    (food: ManagedFoodItem) => {
      if (!canManage) {
        toast.error(NO_PERMISSION_MSG);
        return;
      }
      setDeletingFoodTarget(food);
    },
    [canManage]
  );

  const closeDeleteFoodConfirm = useCallback(() => {
    if (isDeletingFood) return;
    setDeletingFoodTarget(null);
  }, [isDeletingFood]);

  const handleConfirmDeleteFood = useCallback(async () => {
    if (!deletingFoodTarget) return;
    if (!canManage) {
      toast.error(NO_PERMISSION_MSG);
      return;
    }

    setIsDeletingFood(true);
    try {
      const result = await petManagementService.deleteFood(
        deletingFoodTarget.id
      );
      await mutate(
        (prev) =>
          (prev ?? initialData.foods).filter(
            (item) => item.id !== deletingFoodTarget.id
          ),
        { revalidate: false }
      );
      if (result.mode === "SOFT_DELETED") {
        toast.success(
          `Đã ẩn và xóa mềm "${deletingFoodTarget.name}" (túi đồ học sinh đã mua vẫn được giữ nguyên).`
        );
      } else {
        toast.success(
          `Đã xóa vĩnh viễn thực phẩm "${deletingFoodTarget.name}".`
        );
      }
      setDeletingFoodTarget(null);
      invalidateStudentPetCache();
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast.error(err.message);
    } finally {
      setIsDeletingFood(false);
    }
  }, [
    canManage,
    deletingFoodTarget,
    initialData.foods,
    invalidateStudentPetCache,
    mutate,
  ]);

  return {
    foods,
    filteredFoods,
    foodSearch,
    setFoodSearch,
    foodSizeFilter,
    setFoodSizeFilter,
    foodStatusFilter,
    setFoodStatusFilter,
    isSavingFood,
    busyFoodIds,
    deletingFoodTarget,
    isDeletingFood,
    openDeleteFoodConfirm,
    closeDeleteFoodConfirm,
    handleConfirmDeleteFood,
    handleSaveFood,
    handleQuickUpdateFoodPrice,
    handleToggleFoodActive,
  };
}
