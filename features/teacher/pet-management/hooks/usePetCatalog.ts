"use client";

import { useCallback, useMemo, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { petManagementService } from "../services/petManagementService";
import { ManagedPetFormInput, ManagedPetItem } from "../types";

export function usePetCatalog() {
  const { initialData, isAdmin, mutateStats, closePetModal } =
    usePetManagementContext();

  const [petSearch, setPetSearch] = useState("");
  const [petLevelFilter, setPetLevelFilter] = useState<"all" | "2" | "3">(
    "all"
  );
  const [petStatusFilter, setPetStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [isSavingPet, setIsSavingPet] = useState(false);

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

  const filteredPets = useMemo(() => {
    const q = petSearch.trim().toLowerCase();
    return pets.filter((pet) => {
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
  }, [pets, petSearch, petLevelFilter, petStatusFilter]);

  const handleSavePet = useCallback(
    async (input: ManagedPetFormInput, editingId?: string) => {
      if (!isAdmin) {
        toast.error("Chỉ Quản trị viên (Admin) mới có quyền thực hiện.");
        return;
      }

      setIsSavingPet(true);
      try {
        if (editingId) {
          const updated = await petManagementService.updatePet(editingId, input);
          await mutate(
            (prev = []) =>
              prev.map((item) => (item.id === editingId ? updated : item)),
            { revalidate: false }
          );
          toast.success(`Đã cập nhật thông tin "${updated.name}".`);
        } else {
          const created = await petManagementService.createPet(input);
          await mutate((prev = []) => [created, ...prev], {
            revalidate: false,
          });
          toast.success(`Đã thêm thú cưng mới "${created.name}".`);
        }
        closePetModal();
        void mutateStats();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      } finally {
        setIsSavingPet(false);
      }
    },
    [closePetModal, isAdmin, mutate, mutateStats]
  );

  const handleQuickUpdatePetPrice = useCallback(
    async (petId: string, newPrice: number) => {
      if (!isAdmin) {
        toast.error("Chỉ Quản trị viên (Admin) mới có quyền chỉnh giá.");
        return;
      }

      const safePrice = Number.isFinite(newPrice)
        ? Math.max(0, Math.trunc(newPrice))
        : 0;
      try {
        const updated = await petManagementService.updatePet(petId, {
          priceCoins: safePrice,
        });
        await mutate(
          (prev = []) =>
            prev.map((item) => (item.id === petId ? updated : item)),
          { revalidate: false }
        );
        toast.success(
          `Đã cập nhật giá thú cưng thành ${safePrice.toLocaleString("vi-VN")} xu.`
        );
        void mutateStats();
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      }
    },
    [isAdmin, mutate, mutateStats]
  );

  const handleTogglePetActive = useCallback(
    async (petId: string) => {
      if (!isAdmin) {
        toast.error("Chỉ Quản trị viên (Admin) mới có quyền thay đổi.");
        return;
      }

      const target: ManagedPetItem | undefined = pets.find(
        (item) => item.id === petId
      );
      if (!target) return;

      try {
        const updated = await petManagementService.updatePet(petId, {
          isActive: !target.isActive,
        });
        await mutate(
          (prev = []) =>
            prev.map((item) => (item.id === petId ? updated : item)),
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
    [isAdmin, mutate, mutateStats, pets]
  );

  return {
    pets,
    filteredPets,
    petSearch,
    setPetSearch,
    petLevelFilter,
    setPetLevelFilter,
    petStatusFilter,
    setPetStatusFilter,
    isSavingPet,
    handleSavePet,
    handleQuickUpdatePetPrice,
    handleTogglePetActive,
  };
}
