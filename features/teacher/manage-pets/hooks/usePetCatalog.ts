"use client";

import { useCallback, useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys } from "@/lib/cache/swrCache";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { petManagementService } from "../services/petManagementService";
import { ManagedPetFormInput, ManagedPetItem } from "../types";

const NO_PERMISSION_MSG =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên chính (Super Teacher) mới có quyền thực hiện.";

export type PetCatalogSortOption =
  | "default"
  | "price_desc"
  | "price_asc"
  | "owners_desc";

export function usePetCatalog() {
  const { mutate: globalMutate } = useSWRConfig();
  const { initialData, canManage, mutateStats, closePetModal } =
    usePetManagementContext();

  const [petSearch, setPetSearch] = useState("");
  const [petLevelFilter, setPetLevelFilter] = useState<
    "all" | "1" | "2" | "3"
  >("all");
  const [petStatusFilter, setPetStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [petSortBy, setPetSortBy] = useState<PetCatalogSortOption>("default");
  const [isSavingPet, setIsSavingPet] = useState(false);
  const [busyPetIds, setBusyPetIds] = useState<ReadonlySet<string>>(
    () => new Set()
  );
  const [deletingPetTarget, setDeletingPetTarget] =
    useState<ManagedPetItem | null>(null);
  const [isDeletingPet, setIsDeletingPet] = useState(false);

  const { data: pets = initialData.pets, mutate } = useSWR(
    CACHE_KEYS.PETS.TEACHER_PETS,
    () => petManagementService.getPets(),
    {
      fallbackData: initialData.pets,
      revalidateOnMount: false,
      revalidateIfStale: false,
      revalidateOnFocus: false,
    }
  );

  const markBusy = useCallback((petId: string, busy: boolean) => {
    setBusyPetIds((prev) => {
      const next = new Set(prev);
      if (busy) {
        next.add(petId);
      } else {
        next.delete(petId);
      }
      return next;
    });
  }, []);

  const filteredPets = useMemo(() => {
    const q = petSearch.trim().toLowerCase();
    const list = pets.filter((pet) => {
      if (q) {
        const matched =
          pet.name.toLowerCase().includes(q) ||
          pet.evolutions.some((evo) => evo.name.toLowerCase().includes(q));
        if (!matched) return false;
      }
      if (
        petLevelFilter !== "all" &&
        String(pet.evolutionStages) !== petLevelFilter
      ) {
        return false;
      }
      if (petStatusFilter === "active" && !pet.isActive) return false;
      if (petStatusFilter === "inactive" && pet.isActive) return false;
      return true;
    });

    if (petSortBy === "price_desc") {
      return [...list].sort((a, b) => b.priceCoins - a.priceCoins);
    }
    if (petSortBy === "price_asc") {
      return [...list].sort((a, b) => a.priceCoins - b.priceCoins);
    }
    if (petSortBy === "owners_desc") {
      return [...list].sort((a, b) => {
        const diff = (b.ownersCount ?? 0) - (a.ownersCount ?? 0);
        return diff !== 0 ? diff : b.priceCoins - a.priceCoins;
      });
    }
    return list;
  }, [pets, petSearch, petLevelFilter, petStatusFilter, petSortBy]);

  const invalidateStudentPetCache = useCallback(() => {
    void mutateStats();
    void invalidateSwrKeys(globalMutate, [
      CACHE_KEYS.PETS.STUDENT_SHOP,
      CACHE_KEYS.PETS.STUDENT_BAG,
    ]);
  }, [globalMutate, mutateStats]);

  const handleSavePet = useCallback(
    async (input: ManagedPetFormInput, editingId?: string) => {
      if (!canManage) {
        toast.error(NO_PERMISSION_MSG);
        return;
      }

      setIsSavingPet(true);
      try {
        if (editingId) {
          const updated = await petManagementService.updatePet(
            editingId,
            input
          );
          await mutate(
            (prev) =>
              (prev ?? initialData.pets).map((item) =>
                item.id === editingId ? { ...item, ...updated } : item
              ),
            { revalidate: false }
          );
          toast.success(
            `Đã cập nhật thông tin "${updated.name ?? input.name}".`
          );
        } else {
          const created = await petManagementService.createPet(input);
          await mutate((prev) => [created, ...(prev ?? initialData.pets)], {
            revalidate: false,
          });
          toast.success(`Đã thêm thú cưng mới "${created.name}".`);
        }
        closePetModal();
        invalidateStudentPetCache();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      } finally {
        setIsSavingPet(false);
      }
    },
    [
      canManage,
      closePetModal,
      initialData.pets,
      invalidateStudentPetCache,
      mutate,
    ]
  );

  const handleQuickUpdatePetPrice = useCallback(
    async (petId: string, newPrice: number): Promise<boolean> => {
      if (!canManage) {
        toast.error(NO_PERMISSION_MSG);
        return false;
      }

      const safePrice = Number.isFinite(newPrice)
        ? Math.max(0, Math.trunc(newPrice))
        : 0;

      markBusy(petId, true);
      try {
        const updated = await petManagementService.updatePet(petId, {
          priceCoins: safePrice,
        });
        await mutate(
          (prev) =>
            (prev ?? initialData.pets).map((item) =>
              item.id === petId ? { ...item, ...updated } : item
            ),
          { revalidate: false }
        );
        toast.success(
          `Đã cập nhật giá thú cưng thành ${safePrice.toLocaleString("vi-VN")} xu.`
        );
        invalidateStudentPetCache();
        return true;
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
        return false;
      } finally {
        markBusy(petId, false);
      }
    },
    [canManage, initialData.pets, invalidateStudentPetCache, markBusy, mutate]
  );

  const handleTogglePetActive = useCallback(
    async (pet: ManagedPetItem) => {
      if (!canManage) {
        toast.error(NO_PERMISSION_MSG);
        return;
      }

      const nextActive = !pet.isActive;
      markBusy(pet.id, true);
      try {
        const updated = await petManagementService.updatePet(pet.id, {
          isActive: nextActive,
        });
        await mutate(
          (prev) =>
            (prev ?? initialData.pets).map((item) =>
              item.id === pet.id ? { ...item, ...updated } : item
            ),
          { revalidate: false }
        );
        toast.success(
          (updated.isActive ?? nextActive)
            ? `Đã mở bán lại "${updated.name ?? pet.name}".`
            : `Đã tạm ẩn "${updated.name ?? pet.name}" khỏi cửa hàng.`
        );
        invalidateStudentPetCache();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      } finally {
        markBusy(pet.id, false);
      }
    },
    [canManage, initialData.pets, invalidateStudentPetCache, markBusy, mutate]
  );

  const openDeletePetConfirm = useCallback(
    (pet: ManagedPetItem) => {
      if (!canManage) {
        toast.error(NO_PERMISSION_MSG);
        return;
      }
      setDeletingPetTarget(pet);
    },
    [canManage]
  );

  const closeDeletePetConfirm = useCallback(() => {
    if (isDeletingPet) return;
    setDeletingPetTarget(null);
  }, [isDeletingPet]);

  const handleConfirmDeletePet = useCallback(async () => {
    if (!deletingPetTarget) return;
    if (!canManage) {
      toast.error(NO_PERMISSION_MSG);
      return;
    }

    setIsDeletingPet(true);
    try {
      const result = await petManagementService.deletePet(deletingPetTarget.id);
      await mutate(
        (prev) =>
          (prev ?? initialData.pets).filter(
            (item) => item.id !== deletingPetTarget.id
          ),
        { revalidate: false }
      );
      if (result.mode === "SOFT_DELETED") {
        toast.success(
          `Đã ẩn và xóa mềm "${deletingPetTarget.name}" (dữ liệu học sinh đã mua vẫn được giữ nguyên).`
        );
      } else {
        toast.success(`Đã xóa vĩnh viễn thú cưng "${deletingPetTarget.name}".`);
      }
      setDeletingPetTarget(null);
      invalidateStudentPetCache();
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast.error(err.message);
    } finally {
      setIsDeletingPet(false);
    }
  }, [
    canManage,
    deletingPetTarget,
    initialData.pets,
    invalidateStudentPetCache,
    mutate,
  ]);

  return {
    pets,
    filteredPets,
    petSearch,
    setPetSearch,
    petLevelFilter,
    setPetLevelFilter,
    petStatusFilter,
    setPetStatusFilter,
    petSortBy,
    setPetSortBy,
    isSavingPet,
    busyPetIds,
    deletingPetTarget,
    isDeletingPet,
    openDeletePetConfirm,
    closeDeletePetConfirm,
    handleConfirmDeletePet,
    handleSavePet,
    handleQuickUpdatePetPrice,
    handleTogglePetActive,
  };
}
