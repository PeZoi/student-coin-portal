import { MOCK_PET_FOOD_ITEMS } from "@/features/student/pet-shop/data/mockFoodData";
import { MOCK_PET_SHOP_ITEMS } from "@/features/student/pet-shop/data/mockPetsData";
import {
  FoodColorTheme,
  FoodSize,
  ManagedFoodItem,
  ManagedPetItem,
  PetElement,
  PetLevelSystemConfig,
  PetPurchaseHistoryItem,
} from "../types";

/**
 * Tông màu nền sân khấu & vòng sáng phát sáng đặc trưng của từng thú cưng (đồng bộ với student shop)
 */
export const PET_THEME_STYLES: Record<
  PetElement,
  {
    stageBg: string;
    ringColor: string;
  }
> = {
  grass: {
    stageBg: "from-emerald-50 via-teal-50/70 to-white",
    ringColor: "bg-emerald-200/45",
  },
  fire: {
    stageBg: "from-orange-50 via-amber-50/70 to-white",
    ringColor: "bg-orange-200/45",
  },
  water: {
    stageBg: "from-sky-50 via-blue-50/70 to-white",
    ringColor: "bg-sky-200/50",
  },
  electric: {
    stageBg: "from-amber-50 via-yellow-50/70 to-white",
    ringColor: "bg-amber-200/50",
  },
  fighting: {
    stageBg: "from-indigo-50 via-violet-50/70 to-white",
    ringColor: "bg-indigo-200/45",
  },
  normal: {
    stageBg: "from-stone-100 via-amber-50/50 to-white",
    ringColor: "bg-stone-200/55",
  },
};

export const FOOD_SIZE_META: Record<
  FoodSize,
  {
    label: string;
    badgeClass: string;
  }
> = {
  small: {
    label: "Nhỏ",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  medium: {
    label: "Vừa",
    badgeClass: "bg-[#EAF2FF] text-[#0A62D6] border-[#CFE1FB]",
  },
  large: {
    label: "Lớn",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  special: {
    label: "Đặc biệt",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
};

export const FOOD_COLOR_THEME_META: Record<
  FoodColorTheme,
  {
    label: string;
    stageBg: string;
    avatarBg: string;
    avatarBorder: string;
    swatchClass: string;
  }
> = {
  sky: {
    label: "Xanh trời",
    stageBg: "from-sky-50/80 to-white",
    avatarBg: "bg-sky-100/80",
    avatarBorder: "border-sky-200",
    swatchClass: "bg-sky-500",
  },
  amber: {
    label: "Vàng ấm",
    stageBg: "from-amber-50/80 to-white",
    avatarBg: "bg-amber-100/80",
    avatarBorder: "border-amber-200",
    swatchClass: "bg-amber-500",
  },
  emerald: {
    label: "Xanh ngọc",
    stageBg: "from-emerald-50/80 to-white",
    avatarBg: "bg-emerald-100/80",
    avatarBorder: "border-emerald-200",
    swatchClass: "bg-emerald-600",
  },
  purple: {
    label: "Tím huyền bí",
    stageBg: "from-purple-50/80 to-white",
    avatarBg: "bg-purple-100/80",
    avatarBorder: "border-purple-200",
    swatchClass: "bg-purple-600",
  },
  rose: {
    label: "Hồng dâu",
    stageBg: "from-rose-50/80 to-white",
    avatarBg: "bg-rose-100/80",
    avatarBorder: "border-rose-200",
    swatchClass: "bg-rose-500",
  },
};

/**
 * Danh sách file sprite thực phẩm Dream World gợi ý trong modal Thêm/Sửa
 */
export const FOOD_FILENAME_PRESETS = MOCK_PET_FOOD_ITEMS.map((item) => ({
  filename: item.filename,
  label: item.name,
}));

/**
 * Số lượng học sinh sở hữu mẫu cho từng thú cưng (dữ liệu thống kê quản lý)
 */
export const MOCK_PET_OWNERS_COUNT: Record<string, number> = {
  "pet-1": 18, // Bulbasaur
  "pet-4": 32, // Charmander
  "pet-7": 45, // Squirtle
  "pet-25": 56, // Pikachu
  "pet-133": 24, // Eevee
  "pet-152": 11, // Chikorita
  "pet-155": 27, // Cyndaquil
  "pet-158": 16, // Totodile
  "pet-252": 9, // Treecko
  "pet-255": 22, // Torchic
  "pet-258": 14, // Mudkip
  "pet-447": 31, // Riolu
  "pet-387": 8, // Turtwig
  "pet-390": 19, // Chimchar
  "pet-393": 17, // Piplup
  "pet-143": 13, // Snorlax
};

/**
 * Kế thừa 16 thú cưng từ student data (kèm theme màu sân khấu đặc trưng & số người sở hữu)
 */
export const INITIAL_MANAGED_PETS: ManagedPetItem[] = MOCK_PET_SHOP_ITEMS.map(
  (pet) => ({
    id: pet.id,
    spriteId: pet.spriteId,
    name: pet.name,
    element: pet.element,
    priceCoins: pet.priceCoins,
    evolutionStages: pet.evolutionStages,
    evolutions: pet.evolutions.map((evo) => ({
      spriteId: evo.spriteId,
      name: evo.name,
      stage: evo.stage,
    })),
    isActive: true,
    defaultOwned: pet.defaultOwned,
    ownersCount:
      MOCK_PET_OWNERS_COUNT[pet.id] ?? (pet.defaultOwned ? 35 : 12),
  })
);

/**
 * Kế thừa trực tiếp 11 thực phẩm từ `features/student/pet-shop/data/mockFoodData`
 */
export const INITIAL_MANAGED_FOODS: ManagedFoodItem[] = MOCK_PET_FOOD_ITEMS.map(
  (food) => ({
    ...food,
    isActive: true,
  })
);

/**
 * Mốc EXP khởi tạo đồng bộ với quy chuẩn trong `stores/usePetInventoryStore.ts`
 * - Hệ 2 Level: Lv.1 (0 EXP) -> Lv.2 (1.000 EXP)
 * - Hệ 3 Level: Lv.1 (0 EXP) -> Lv.2 (1.000 EXP) -> Lv.3 (3.500 EXP tích lũy / +2.500 EXP từ Lv.2)
 */
export const INITIAL_LEVEL_CONFIG: PetLevelSystemConfig = {
  twoLevel: {
    label: "Thú cưng 2 Level",
    description: "Cấu hình lượng EXP và số xu cần thiết để thú cưng 2 cấp thăng tiến.",
    stages: [
      {
        level: 1,
        title: "Cấp 1",
        requiredExp: 0,
        requiredCoins: 0,
        bonusCoinsOnReach: 0,
        note: "Mặc định khi nhận nuôi",
      },
      {
        level: 2,
        title: "Cấp 2 (Max)",
        requiredExp: 1000,
        requiredCoins: 600,
        bonusCoinsOnReach: 50,
        note: "Tiến hóa hoàn chỉnh",
      },
    ],
  },
  threeLevel: {
    label: "Thú cưng 3 Level",
    description: "Cấu hình lượng EXP và số xu cần thiết cho từng mốc tiến hóa của thú cưng 3 cấp.",
    stages: [
      {
        level: 1,
        title: "Cấp 1",
        requiredExp: 0,
        requiredCoins: 0,
        bonusCoinsOnReach: 0,
        note: "Mặc định khi nhận nuôi",
      },
      {
        level: 2,
        title: "Cấp 2",
        requiredExp: 1000,
        requiredCoins: 600,
        bonusCoinsOnReach: 40,
        note: "Tiến hóa bậc 1",
      },
      {
        level: 3,
        title: "Cấp 3 (Max)",
        requiredExp: 3500,
        requiredCoins: 2100,
        bonusCoinsOnReach: 120,
        note: "Tiến hóa tối thượng",
      },
    ],
  },
};

/**
 * Lịch sử mua thú cưng & thực phẩm mẫu của học sinh
 */
export const MOCK_PET_PURCHASE_HISTORY: PetPurchaseHistoryItem[] = [
  {
    id: "tx-pet-01",
    studentId: "std-01",
    studentName: "Nguyễn Văn An",
    studentAvatar: "/avatar-chibi/male-1.webp",
    className: "10A1",
    itemType: "pet",
    itemId: "pet-4",
    itemName: "Charmander",
    itemSpriteId: 4,
    quantity: 1,
    totalCoins: 420,
    purchasedAt: "2026-11-30T14:35:00Z",
  },
  {
    id: "tx-food-01",
    studentId: "std-02",
    studentName: "Trần Thị Mai",
    studentAvatar: "/avatar-chibi/female-1.webp",
    className: "10A2",
    itemType: "food",
    itemId: "food-soda-pop",
    itemName: "Nước Giải Khát Soda",
    itemFilename: "soda-pop.png",
    quantity: 2,
    totalCoins: 220,
    purchasedAt: "2026-11-30T13:20:00Z",
  },
  {
    id: "tx-pet-02",
    studentId: "std-03",
    studentName: "Lê Hoàng Nam",
    studentAvatar: "/avatar-chibi/male-2.webp",
    className: "11B1",
    itemType: "pet",
    itemId: "pet-25",
    itemName: "Pikachu",
    itemSpriteId: 25,
    quantity: 1,
    totalCoins: 300,
    purchasedAt: "2026-11-30T11:15:00Z",
  },
  {
    id: "tx-food-02",
    studentId: "std-01",
    studentName: "Nguyễn Văn An",
    studentAvatar: "/avatar-chibi/male-1.webp",
    className: "10A1",
    itemType: "food",
    itemId: "food-oran-berry",
    itemName: "Quả Mọng Oran",
    itemFilename: "oran-berry.png",
    quantity: 3,
    totalCoins: 90,
    purchasedAt: "2026-11-30T09:40:00Z",
  },
  {
    id: "tx-pet-03",
    studentId: "std-04",
    studentName: "Phạm Thu Hà",
    studentAvatar: "/avatar-chibi/female-2.webp",
    className: "10A1",
    itemType: "pet",
    itemId: "pet-1",
    itemName: "Bulbasaur",
    itemSpriteId: 1,
    quantity: 1,
    totalCoins: 350,
    purchasedAt: "2026-11-29T16:50:00Z",
  },
  {
    id: "tx-food-03",
    studentId: "std-05",
    studentName: "Hoàng Đức Minh",
    studentAvatar: "/avatar-chibi/male-3.webp",
    className: "12A3",
    itemType: "food",
    itemId: "food-casteliacone",
    itemName: "Kem Casteliacone",
    itemFilename: "casteliacone.png",
    quantity: 1,
    totalCoins: 150,
    purchasedAt: "2026-11-29T14:10:00Z",
  },
  {
    id: "tx-pet-04",
    studentId: "std-06",
    studentName: "Đỗ Thùy Linh",
    studentAvatar: "/avatar-chibi/female-3.webp",
    className: "11B2",
    itemType: "pet",
    itemId: "pet-133",
    itemName: "Eevee",
    itemSpriteId: 133,
    quantity: 1,
    totalCoins: 450,
    purchasedAt: "2026-11-29T10:05:00Z",
  },
  {
    id: "tx-food-04",
    studentId: "std-03",
    studentName: "Lê Hoàng Nam",
    studentAvatar: "/avatar-chibi/male-2.webp",
    className: "11B1",
    itemType: "food",
    itemId: "food-moomoo-milk",
    itemName: "Sữa Bò Moomoo",
    itemFilename: "moomoo-milk.png",
    quantity: 2,
    totalCoins: 240,
    purchasedAt: "2026-11-28T18:30:00Z",
  },
  {
    id: "tx-pet-05",
    studentId: "std-07",
    studentName: "Vũ Minh Khôi",
    studentAvatar: "/avatar-chibi/male-4.webp",
    className: "10A3",
    itemType: "pet",
    itemId: "pet-7",
    itemName: "Squirtle",
    itemSpriteId: 7,
    quantity: 1,
    totalCoins: 380,
    purchasedAt: "2026-11-28T15:20:00Z",
  },
  {
    id: "tx-food-05",
    studentId: "std-08",
    studentName: "Bùi Tuấn Anh",
    studentAvatar: "/avatar-chibi/male-5.webp",
    className: "11A1",
    itemType: "food",
    itemId: "food-rare-candy",
    itemName: "Kẹo Hiếm Rare Candy",
    itemFilename: "rare-candy.png",
    quantity: 1,
    totalCoins: 250,
    purchasedAt: "2026-11-28T09:12:00Z",
  },
  {
    id: "tx-pet-06",
    studentId: "std-09",
    studentName: "Đặng Phương Vy",
    studentAvatar: "/avatar-chibi/female-4.webp",
    className: "12A1",
    itemType: "pet",
    itemId: "pet-447",
    itemName: "Riolu",
    itemSpriteId: 447,
    quantity: 1,
    totalCoins: 500,
    purchasedAt: "2026-11-27T17:45:00Z",
  },
  {
    id: "tx-food-06",
    studentId: "std-10",
    studentName: "Ngô Gia Huy",
    studentAvatar: "/avatar-chibi/male-6.webp",
    className: "10A2",
    itemType: "food",
    itemId: "food-fresh-water",
    itemName: "Nước Suối Tinh Khiết",
    itemFilename: "fresh-water.png",
    quantity: 4,
    totalCoins: 200,
    purchasedAt: "2026-11-27T11:25:00Z",
  },
];
