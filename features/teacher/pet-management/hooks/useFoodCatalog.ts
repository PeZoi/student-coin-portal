"use client";

import { useCallback, useMemo, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { petManagementService } from "../services/petManagementService";
import { FoodSize, ManagedFoodFormInput, ManagedFoodItem } from "../types";

export function useFoodCatalog() {
  const { initialData, isAdmin, mutateStats, closeFoodModal } =
    usePetManagementContext();

  const [foodSearch, setFoodSearch] = useState("");
  const [foodSizeFilter, setFoodSizeFilter] = useState<"all" | FoodSize>("all");
  const [foodStatusFilter, setFoodStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [isSavingFood, setIsSavingFood] = useState(false);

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

  const filteredFoods = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    return foods.filter((food) => {
      if (q) {
        const matched =
          food.name.toLowerCase().includes(q) ||
          food.description.toLowerCase().includes(q) ||
          food.sizeLabel.toLowerCase().includes(q);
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

  const handleSaveFood = useCallback(
    async (input: ManagedFoodFormInput, editingId?: string) => {
      if (!isAdmin) {
        toast.error("Chỉ Quản trị viên (Admin) mới có quyền thực hiện.");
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
            (prev = []) =>
              prev.map((item) => (item.id === editingId ? updated : item)),
            { revalidate: false }
          );
          toast.success(`Đã cập nhật thực phẩm "${updated.name}".`);
        } else {
          const created = await petManagementService.createFood(input);
          await mutate((prev = []) => [created, ...prev], {
            revalidate: false,
          });
          toast.success(`Đã thêm thực phẩm mới "${created.name}".`);
        }
        closeFoodModal();
        void mutateStats();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      } finally {
        setIsSavingFood(false);
      }
    },
    [closeFoodModal, isAdmin, mutate, mutateStats]
  );

  const handleQuickUpdateFoodPrice = useCallback(
    async (foodId: string, newPrice: number) => {
      if (!isAdmin) {
        toast.error("Chỉ Quản trị viên (Admin) mới có quyền chỉnh giá.");
        return;
      }

      const safePrice = Number.isFinite(newPrice)
        ? Math.max(0, Math.trunc(newPrice))
        : 0;
      try {
        const updated = await petManagementService.updateFood(foodId, {
          priceCoins: safePrice,
        });
        await mutate(
          (prev = []) =>
            prev.map((item) => (item.id === foodId ? updated : item)),
          { revalidate: false }
        );
        toast.success(
          `Đã cập nhật giá thực phẩm thành ${safePrice.toLocaleString("vi-VN")} xu.`
        );
        void mutateStats();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      }
    },
    [isAdmin, mutate, mutateStats]
  );

  const handleToggleFoodActive = useCallback(
    async (foodId: string) => {
      if (!isAdmin) {
        toast.error("Chỉ Quản trị viên (Admin) mới có quyền thay đổi.");
        return;
      }

      const target: ManagedFoodItem | undefined = foods.find(
        (item) => item.id === foodId
      );
      if (!target) return;

      try {
        const updated = await petManagementService.updateFood(foodId, {
          isActive: !target.isActive,
        });
        await mutate(
          (prev = []) =>
            prev.map((item) => (item.id === foodId ? updated : item)),
          { revalidate: false }
        );
        toast.success(
          updated.isActive
            ? `Đã mở bán lại "${updated.name}".`
            : `Đã tạm ẩn "${updated.name}" khỏi cửa hàng.`
        );
        void mutateStats();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      }
    },
    [foods, isAdmin, mutate, mutateStats]
  );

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
    handleSaveFood,
    handleQuickUpdateFoodPrice,
    handleToggleFoodActive,
  };
}
