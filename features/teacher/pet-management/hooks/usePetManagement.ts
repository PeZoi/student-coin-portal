"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { UserRole } from "@/constants/auth";
import { useUserStore } from "@/stores/useUserStore";
import {
  INITIAL_LEVEL_CONFIG,
  INITIAL_MANAGED_FOODS,
  INITIAL_MANAGED_PETS,
  MOCK_PET_OWNERS_COUNT,
  MOCK_PET_PURCHASE_HISTORY,
} from "../constants/mockData";
import {
  FoodSize,
  LevelStageConfig,
  ManagedFoodFormInput,
  ManagedFoodItem,
  ManagedPetFormInput,
  ManagedPetItem,
  PetLevelSystemConfig,
  PetManagementStats,
  PetManagementTab,
  PetPurchaseHistoryItem,
  PetPurchaseItemType,
} from "../types";

export interface PetModalState {
  isOpen: boolean;
  editingPet: ManagedPetItem | null;
}

export interface FoodModalState {
  isOpen: boolean;
  editingFood: ManagedFoodItem | null;
}

export interface LevelConfigErrors {
  twoLevel?: string;
  threeLevel?: string;
}

const ADMIN_ONLY_MESSAGE =
  "Chỉ Quản trị viên (Admin) mới có quyền thêm, chỉnh sửa hoặc thay đổi cấu hình.";

function cloneLevelConfig(config: PetLevelSystemConfig): PetLevelSystemConfig {
  return {
    twoLevel: {
      ...config.twoLevel,
      stages: config.twoLevel.stages.map((s) => ({ ...s })),
    },
    threeLevel: {
      ...config.threeLevel,
      stages: config.threeLevel.stages.map((s) => ({ ...s })),
    },
  };
}

/**
 * Custom Hook quản lý toàn bộ trạng thái & nghiệp vụ trang Quản lý Thú cưng
 * - Đồng bộ dữ liệu gốc từ Student (`MOCK_PET_SHOP_ITEMS` & `MOCK_PET_FOOD_ITEMS`)
 * - Chỉ ADMIN được phép thêm, sửa, chỉnh giá và lưu cấu hình Level
 * - TEACHER & SUPER_TEACHER chỉ có quyền xem (Read-only)
 */
export function usePetManagement() {
  const currentRole = useUserStore((state) => state.student?.role);
  const isAdmin = currentRole === UserRole.ADMIN;

  const [activeTab, setActiveTab] = useState<PetManagementTab>("pets");

  const [pets, setPets] = useState<ManagedPetItem[]>(() => INITIAL_MANAGED_PETS);
  const [foods, setFoods] = useState<ManagedFoodItem[]>(
    () => INITIAL_MANAGED_FOODS
  );

  // Cấu hình Level chung cho Hệ 2 Level & Hệ 3 Level
  const [savedLevelConfig, setSavedLevelConfig] =
    useState<PetLevelSystemConfig>(() => cloneLevelConfig(INITIAL_LEVEL_CONFIG));
  const [draftLevelConfig, setDraftLevelConfig] =
    useState<PetLevelSystemConfig>(() => cloneLevelConfig(INITIAL_LEVEL_CONFIG));

  // Bộ lọc tab Thú cưng
  const [petSearch, setPetSearch] = useState("");
  const [petLevelFilter, setPetLevelFilter] = useState<"all" | "2" | "3">("all");
  const [petStatusFilter, setPetStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  // Bộ lọc tab Thực phẩm
  const [foodSearch, setFoodSearch] = useState("");
  const [foodSizeFilter, setFoodSizeFilter] = useState<"all" | FoodSize>("all");
  const [foodStatusFilter, setFoodStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");

  // Tab Lịch sử mua
  const [purchaseHistory, setPurchaseHistory] = useState<
    PetPurchaseHistoryItem[]
  >(() => MOCK_PET_PURCHASE_HISTORY);
  const [historySearch, setHistorySearch] = useState("");
  const [historyTypeFilter, setHistoryTypeFilter] = useState<
    "all" | PetPurchaseItemType
  >("all");
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  // Trạng thái Modal Thêm / Chỉnh sửa
  const [petModalState, setPetModalState] = useState<PetModalState>({
    isOpen: false,
    editingPet: null,
  });
  const [foodModalState, setFoodModalState] = useState<FoodModalState>({
    isOpen: false,
    editingFood: null,
  });

  // Lọc danh sách Thú cưng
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

  // Lọc danh sách Thực phẩm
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

  // Lọc danh sách Lịch sử mua (Học sinh, Lớp, Sản phẩm)
  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return purchaseHistory.filter((item) => {
      if (historyTypeFilter !== "all" && item.itemType !== historyTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.className.toLowerCase().includes(q) ||
        item.itemName.toLowerCase().includes(q)
      );
    });
  }, [purchaseHistory, historySearch, historyTypeFilter]);

  const totalHistoryPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredHistory.length / historyPageSize));
  }, [filteredHistory.length, historyPageSize]);

  const paginatedHistory = useMemo(() => {
    const start = (historyPage - 1) * historyPageSize;
    return filteredHistory.slice(start, start + historyPageSize);
  }, [filteredHistory, historyPage, historyPageSize]);

  const handleHistorySearchChange = useCallback((val: string) => {
    setHistorySearch(val);
    setHistoryPage(1);
  }, []);

  const handleHistoryTypeFilterChange = useCallback(
    (val: "all" | PetPurchaseItemType) => {
      setHistoryTypeFilter(val);
      setHistoryPage(1);
    },
    []
  );

  // Thống kê KPI tổng quan
  const stats = useMemo<PetManagementStats>(() => {
    const totalPets = pets.length;
    const twoLevelPets = pets.filter((p) => p.evolutionStages === 2).length;
    const threeLevelPets = pets.filter((p) => p.evolutionStages === 3).length;
    const activePets = pets.filter((p) => p.isActive).length;
    const totalFoods = foods.length;
    const activeFoods = foods.filter((f) => f.isActive).length;

    const avgPetPrice =
      totalPets > 0
        ? Math.round(
            pets.reduce((sum, p) => sum + p.priceCoins, 0) / totalPets
          )
        : 0;

    const activeFoodsList = foods.filter((f) => f.isActive);
    const expSource = activeFoodsList.length > 0 ? activeFoodsList : foods;
    const avgFoodExp =
      expSource.length > 0
        ? Math.round(
            expSource.reduce((sum, f) => sum + f.expGain, 0) / expSource.length
          )
        : 100;

    const totalPetPurchases = pets.reduce(
      (sum, p) =>
        sum +
        (p.ownersCount ??
          MOCK_PET_OWNERS_COUNT[p.id] ??
          (p.defaultOwned ? 35 : 12)),
      0
    );

    // Ước tính tổng lượt mua thực phẩm từ học sinh
    const totalFoodPurchases = 1248;

    return {
      totalPets,
      activePets,
      totalPetPurchases,
      totalFoods,
      activeFoods,
      totalFoodPurchases,
      twoLevelPets,
      threeLevelPets,
      avgPetPrice,
      avgFoodExp,
    };
  }, [pets, foods]);

  // Điều khiển Modal (Chỉ Admin mới mở được)
  const openCreatePetModal = useCallback(() => {
    if (!isAdmin) {
      toast.error(ADMIN_ONLY_MESSAGE);
      return;
    }
    setPetModalState({ isOpen: true, editingPet: null });
  }, [isAdmin]);

  const openEditPetModal = useCallback(
    (pet: ManagedPetItem) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }
      setPetModalState({ isOpen: true, editingPet: pet });
    },
    [isAdmin]
  );

  const closePetModal = useCallback(() => {
    setPetModalState({ isOpen: false, editingPet: null });
  }, []);

  const openCreateFoodModal = useCallback(() => {
    if (!isAdmin) {
      toast.error(ADMIN_ONLY_MESSAGE);
      return;
    }
    setFoodModalState({ isOpen: true, editingFood: null });
  }, [isAdmin]);

  const openEditFoodModal = useCallback(
    (food: ManagedFoodItem) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }
      setFoodModalState({ isOpen: true, editingFood: food });
    },
    [isAdmin]
  );

  const closeFoodModal = useCallback(() => {
    setFoodModalState({ isOpen: false, editingFood: null });
  }, []);

  // Lưu Thêm mới / Chỉnh sửa Thú cưng
  const handleSavePet = useCallback(
    (input: ManagedPetFormInput, editingId?: string) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }

      const normalizedEvolutions = input.evolutions
        .slice(0, input.evolutionStages)
        .map((evo, idx) => ({
          spriteId: evo.spriteId > 0 ? evo.spriteId : input.spriteId,
          name: evo.name.trim() || `${input.name} Lv.${idx + 1}`,
          stage: (idx + 1) as 1 | 2 | 3,
        }));

      const primarySpriteId =
        normalizedEvolutions[0]?.spriteId ?? input.spriteId;

      if (editingId) {
        setPets((prev) =>
          prev.map((item) =>
            item.id === editingId
              ? {
                  ...item,
                  ...input,
                  spriteId: primarySpriteId,
                  evolutions: normalizedEvolutions,
                }
              : item
          )
        );
        toast.success(`Đã cập nhật thông tin "${input.name}".`);
      } else {
        const newPet: ManagedPetItem = {
          id: `pet-${primarySpriteId}-${Date.now()}`,
          ...input,
          spriteId: primarySpriteId,
          evolutions: normalizedEvolutions,
        };
        setPets((prev) => [newPet, ...prev]);
        toast.success(`Đã thêm thú cưng mới "${input.name}".`);
      }

      setPetModalState({ isOpen: false, editingPet: null });
    },
    [isAdmin]
  );

  // Chỉnh giá nhanh Thú cưng
  const handleQuickUpdatePetPrice = useCallback(
    (petId: string, newPrice: number) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }
      const safePrice = Number.isFinite(newPrice)
        ? Math.max(0, Math.trunc(newPrice))
        : 0;
      setPets((prev) =>
        prev.map((item) =>
          item.id === petId ? { ...item, priceCoins: safePrice } : item
        )
      );
      toast.success(
        `Đã cập nhật giá thú cưng thành ${safePrice.toLocaleString("vi-VN")} xu.`
      );
    },
    [isAdmin]
  );

  // Bật / tắt trạng thái bán Thú cưng
  const handleTogglePetActive = useCallback(
    (petId: string) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }
      setPets((prev) =>
        prev.map((item) =>
          item.id === petId ? { ...item, isActive: !item.isActive } : item
        )
      );
      toast.success("Đã cập nhật trạng thái mở bán thú cưng.");
    },
    [isAdmin]
  );

  // Lưu Thêm mới / Chỉnh sửa Thực phẩm
  const handleSaveFood = useCallback(
    (input: ManagedFoodFormInput, editingId?: string) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }

      if (editingId) {
        setFoods((prev) =>
          prev.map((item) =>
            item.id === editingId ? { ...item, ...input } : item
          )
        );
        toast.success(`Đã cập nhật thực phẩm "${input.name}".`);
      } else {
        const newFood: ManagedFoodItem = {
          id: `food-${Date.now()}`,
          ...input,
        };
        setFoods((prev) => [newFood, ...prev]);
        toast.success(`Đã thêm thực phẩm mới "${input.name}".`);
      }

      setFoodModalState({ isOpen: false, editingFood: null });
    },
    [isAdmin]
  );

  // Chỉnh giá nhanh Thực phẩm
  const handleQuickUpdateFoodPrice = useCallback(
    (foodId: string, newPrice: number) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }
      const safePrice = Number.isFinite(newPrice)
        ? Math.max(0, Math.trunc(newPrice))
        : 0;
      setFoods((prev) =>
        prev.map((item) =>
          item.id === foodId ? { ...item, priceCoins: safePrice } : item
        )
      );
      toast.success(
        `Đã cập nhật giá thực phẩm thành ${safePrice.toLocaleString("vi-VN")} xu.`
      );
    },
    [isAdmin]
  );

  // Bật / tắt trạng thái bán Thực phẩm
  const handleToggleFoodActive = useCallback(
    (foodId: string) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }
      setFoods((prev) =>
        prev.map((item) =>
          item.id === foodId ? { ...item, isActive: !item.isActive } : item
        )
      );
      toast.success("Đã cập nhật trạng thái mở bán thực phẩm.");
    },
    [isAdmin]
  );

  // Cập nhật một trường trong Cấu hình Level (Hệ 2 Level hoặc Hệ 3 Level)
  const updateLevelStage = useCallback(
    <K extends keyof LevelStageConfig>(
      system: "twoLevel" | "threeLevel",
      stageIndex: number,
      field: K,
      value: LevelStageConfig[K]
    ) => {
      if (!isAdmin) {
        toast.error(ADMIN_ONLY_MESSAGE);
        return;
      }

      setDraftLevelConfig((prev) => {
        const targetRule = prev[system];
        const nextStages = targetRule.stages.map((stage, idx) => {
          if (idx !== stageIndex) return stage;
          if (idx === 0 && field === "requiredExp") {
            return { ...stage, requiredExp: 0 };
          }
          return { ...stage, [field]: value };
        });

        return {
          ...prev,
          [system]: {
            ...targetRule,
            stages: nextStages,
          },
        };
      });
    },
    [isAdmin]
  );

  // Kiểm tra tính hợp lệ của mốc EXP tiến hóa
  const levelConfigErrors = useMemo<LevelConfigErrors>(() => {
    const errors: LevelConfigErrors = {};
    const twoLv2 = draftLevelConfig.twoLevel.stages[1]?.requiredExp ?? 0;
    if (twoLv2 <= 0) {
      errors.twoLevel = "Mốc EXP lên Cấp 2 của hệ 2 Level phải lớn hơn 0.";
    }

    const threeLv2 = draftLevelConfig.threeLevel.stages[1]?.requiredExp ?? 0;
    const threeLv3 = draftLevelConfig.threeLevel.stages[2]?.requiredExp ?? 0;
    if (threeLv2 <= 0) {
      errors.threeLevel = "Mốc EXP lên Cấp 2 của hệ 3 Level phải lớn hơn 0.";
    } else if (threeLv3 <= threeLv2) {
      errors.threeLevel =
        "Mốc EXP lên Cấp 3 phải lớn hơn mốc EXP của Cấp 2.";
    }

    return errors;
  }, [draftLevelConfig]);

  const isLevelConfigDirty = useMemo(
    () =>
      JSON.stringify(draftLevelConfig) !== JSON.stringify(savedLevelConfig),
    [draftLevelConfig, savedLevelConfig]
  );

  const handleResetLevelConfig = useCallback(() => {
    setDraftLevelConfig(cloneLevelConfig(savedLevelConfig));
    toast.info("Đã khôi phục cấu hình Level về phiên bản đã lưu.");
  }, [savedLevelConfig]);

  const handleSaveLevelConfig = useCallback(() => {
    if (!isAdmin) {
      toast.error(ADMIN_ONLY_MESSAGE);
      return;
    }
    if (levelConfigErrors.twoLevel || levelConfigErrors.threeLevel) {
      toast.error(
        levelConfigErrors.twoLevel ||
          levelConfigErrors.threeLevel ||
          "Mốc EXP tiến hóa chưa hợp lệ."
      );
      return;
    }

    setSavedLevelConfig(cloneLevelConfig(draftLevelConfig));
    toast.success(
      "Đã lưu cấu hình Level chung cho cả Hệ 2 Level và Hệ 3 Level!"
    );
  }, [isAdmin, levelConfigErrors, draftLevelConfig]);

  return {
    isAdmin,
    activeTab,
    setActiveTab,
    stats,
    // Thú cưng
    pets,
    filteredPets,
    petSearch,
    setPetSearch,
    petLevelFilter,
    setPetLevelFilter,
    petStatusFilter,
    setPetStatusFilter,
    petModalState,
    openCreatePetModal,
    openEditPetModal,
    closePetModal,
    handleSavePet,
    handleQuickUpdatePetPrice,
    handleTogglePetActive,
    // Thực phẩm
    foods,
    filteredFoods,
    foodSearch,
    setFoodSearch,
    foodSizeFilter,
    setFoodSizeFilter,
    foodStatusFilter,
    setFoodStatusFilter,
    foodModalState,
    openCreateFoodModal,
    openEditFoodModal,
    closeFoodModal,
    handleSaveFood,
    handleQuickUpdateFoodPrice,
    handleToggleFoodActive,
    // Cấu hình Level chung
    draftLevelConfig,
    isLevelConfigDirty,
    levelConfigErrors,
    updateLevelStage,
    handleResetLevelConfig,
    handleSaveLevelConfig,
    // Lịch sử mua
    purchaseHistory,
    setPurchaseHistory,
    filteredHistory,
    paginatedHistory,
    historySearch,
    setHistorySearch: handleHistorySearchChange,
    historyTypeFilter,
    setHistoryTypeFilter: handleHistoryTypeFilterChange,
    historyPage,
    setHistoryPage,
    historyPageSize,
    setHistoryPageSize,
    totalHistoryPages,
  };
}
