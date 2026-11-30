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
