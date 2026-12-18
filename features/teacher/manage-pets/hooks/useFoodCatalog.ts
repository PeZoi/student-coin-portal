"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys } from "@/lib/cache/swrCache";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { petManagementService } from "../services/petManagementService";
import { FoodSize, ManagedFoodFormInput, ManagedFoodItem } from "../types";

export function useFoodCatalog() {
  const router = useRouter();
  const { mutate: globalMutate } = useSWRConfig();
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
            (prev) =>
              (prev ?? foods).map((item) =>
                item.id === editingId ? updated : item
              ),
            { revalidate: false }
          );
          toast.success(`Đã cập nhật thực phẩm "${updated.name}".`);
        } else {
          const created = await petManagementService.createFood(input);
          await mutate((prev) => [created, ...(prev ?? foods)], {
            revalidate: false,
          });
          toast.success(`Đã thêm thực phẩm mới "${created.name}".`);
        }
        closeFoodModal();
        void mutateStats();
        void invalidateSwrKeys(globalMutate, [
          CACHE_KEYS.PETS.STUDENT_SHOP,
          CACHE_KEYS.PETS.STUDENT_BAG,
        ]);
        router.refresh();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      } finally {
        setIsSavingFood(false);
      }
    },
    [closeFoodModal, foods, globalMutate, isAdmin, mutate, mutateStats, router]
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
          (prev) =>
            (prev ?? foods).map((item) => (item.id === foodId ? updated : item)),
          { revalidate: false }
        );
        toast.success(
          `Đã cập nhật giá thực phẩm thành ${safePrice.toLocaleString("vi-VN")} xu.`
        );
        void mutateStats();
        void invalidateSwrKeys(globalMutate, [
          CACHE_KEYS.PETS.STUDENT_SHOP,
          CACHE_KEYS.PETS.STUDENT_BAG,
        ]);
        router.refresh();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      }
    },
    [foods, globalMutate, isAdmin, mutate, mutateStats, router]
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
          (prev) =>
            (prev ?? foods).map((item) => (item.id === foodId ? updated : item)),
          { revalidate: false }
        );
        toast.success(
          updated.isActive
            ? `Đã mở bán lại "${updated.name}".`
            : `Đã tạm ẩn "${updated.name}" khỏi cửa hàng.`
        );
        void mutateStats();
        void invalidateSwrKeys(globalMutate, [
          CACHE_KEYS.PETS.STUDENT_SHOP,
          CACHE_KEYS.PETS.STUDENT_BAG,
        ]);
        router.refresh();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      }
    },
    [foods, globalMutate, isAdmin, mutate, mutateStats, router]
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
