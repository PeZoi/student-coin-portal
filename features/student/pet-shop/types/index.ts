export type PetElement =
  | "grass"
  | "fire"
  | "water"
  | "electric"
  | "normal"
  | "fighting";

export type PetEvolutionCount = 2 | 3;

export interface PetEvolutionStage {
  spriteId: number;
  name: string;
  stage: 1 | 2 | 3;
}

export interface PetShopItem {
  id: string;
  spriteId: number;
  name: string;
  subtitle: string;
  element: PetElement;
  elementLabel: string;
  priceCoins: number;
  /** Tổng số cấp tiến hóa (2 hoặc 3) */
  evolutionStages: PetEvolutionCount;
  /** Danh sách các dạng tiến hóa để học sinh xem trước */
  evolutions: PetEvolutionStage[];
  /** Trạng thái đã mua mặc định (mock) */
  defaultOwned?: boolean;
}

/** Phân loại kích cỡ thực phẩm: Nhỏ, Trung bình, Lớn, Đặc biệt */
export type FoodSize = "small" | "medium" | "large" | "special";

export interface PetFoodItem {
  id: string;
  name: string;
  filename: string; // Tên file trong folder sprites/items/dream-world
  size: FoodSize;
  sizeLabel: string; // "Nhỏ", "Vừa", "Lớn", "Đặc biệt"
  expGain: number; // Điểm kinh nghiệm tăng cho thú cưng
  priceCoins: number; // Giá xu
  description: string; // Mô tả công dụng thú vị
  colorTheme: "amber" | "emerald" | "purple" | "sky" | "rose";
}

export type PetShopTab = "pets" | "foods";
