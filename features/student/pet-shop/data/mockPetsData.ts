import { PetShopItem } from "../types";

/**
 * Fastly CDN của GitHub (raw.githubusercontent.com) phục vụ sprite WebP Gen IX (Scarlet & Violet)
 * - Không bị giới hạn 50MB như jsDelivr, toàn bộ 45/45 ảnh đã kiểm tra trả về 200 OK
 */
export const PET_SPRITE_CDN_BASE =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-ix/scarlet-violet";

export function getPetSpriteUrl(spriteId: number): string {
  return `${PET_SPRITE_CDN_BASE}/${spriteId}.webp`;
}

/**
 * Mock 16 thú cưng quen thuộc với học sinh, đầy đủ lộ trình tiến hóa 2 cấp & 3 cấp
 * - Có sẵn 2 thú cưng `defaultOwned: true` để minh họa cơ chế tự động sort xuống cuối & trạng thái "Đã sở hữu"
 */
export const MOCK_PET_SHOP_ITEMS: readonly PetShopItem[] = [
  {
    id: "pet-1",
    spriteId: 1,
    name: "Bulbasaur",
    subtitle: "Hạt giống rừng xanh",
    element: "grass",
    elementLabel: "Hệ Cỏ",
    priceCoins: 350,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 1, name: "Bulbasaur", stage: 1 },
      { spriteId: 2, name: "Ivysaur", stage: 2 },
      { spriteId: 3, name: "Venusaur", stage: 3 },
    ],
  },
  {
    id: "pet-4",
    spriteId: 4,
    name: "Charmander",
    subtitle: "Ngọn lửa dũng cảm",
    element: "fire",
    elementLabel: "Hệ Lửa",
    priceCoins: 420,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 4, name: "Charmander", stage: 1 },
      { spriteId: 5, name: "Charmeleon", stage: 2 },
      { spriteId: 6, name: "Charizard", stage: 3 },
    ],
  },
  {
    id: "pet-7",
    spriteId: 7,
    name: "Squirtle",
    subtitle: "Chú rùa sóng biển",
    element: "water",
    elementLabel: "Hệ Nước",
    priceCoins: 360,
    evolutionStages: 3,
    defaultOwned: true,
    evolutions: [
      { spriteId: 7, name: "Squirtle", stage: 1 },
      { spriteId: 8, name: "Wartortle", stage: 2 },
      { spriteId: 9, name: "Blastoise", stage: 3 },
    ],
  },
  {
    id: "pet-25",
    spriteId: 25,
    name: "Pikachu",
    subtitle: "Tia chớp năng động",
    element: "electric",
    elementLabel: "Hệ Điện",
    priceCoins: 300,
    evolutionStages: 2,
    defaultOwned: true,
    evolutions: [
      { spriteId: 25, name: "Pikachu", stage: 1 },
      { spriteId: 26, name: "Raichu", stage: 2 },
    ],
  },
  {
    id: "pet-133",
    spriteId: 133,
    name: "Eevee",
    subtitle: "Chú cáo biến hóa",
    element: "normal",
    elementLabel: "Hệ Thường",
    priceCoins: 280,
    evolutionStages: 2,
    evolutions: [
      { spriteId: 133, name: "Eevee", stage: 1 },
      { spriteId: 134, name: "Vaporeon", stage: 2 },
    ],
  },
  {
    id: "pet-152",
    spriteId: 152,
    name: "Chikorita",
    subtitle: "Chiếc lá mùa xuân",
    element: "grass",
    elementLabel: "Hệ Cỏ",
    priceCoins: 320,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 152, name: "Chikorita", stage: 1 },
      { spriteId: 153, name: "Bayleef", stage: 2 },
      { spriteId: 154, name: "Meganium", stage: 3 },
    ],
  },
  {
    id: "pet-155",
    spriteId: 155,
    name: "Cyndaquil",
    subtitle: "Nhím lửa tinh nghịch",
    element: "fire",
    elementLabel: "Hệ Lửa",
    priceCoins: 380,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 155, name: "Cyndaquil", stage: 1 },
      { spriteId: 156, name: "Quilava", stage: 2 },
      { spriteId: 157, name: "Typhlosion", stage: 3 },
    ],
  },
  {
    id: "pet-158",
    spriteId: 158,
    name: "Totodile",
    subtitle: "Cá sấu vui vẻ",
    element: "water",
    elementLabel: "Hệ Nước",
    priceCoins: 340,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 158, name: "Totodile", stage: 1 },
      { spriteId: 159, name: "Croconaw", stage: 2 },
      { spriteId: 160, name: "Feraligatr", stage: 3 },
    ],
  },
  {
    id: "pet-252",
    spriteId: 252,
    name: "Treecko",
    subtitle: "Thằn lằn rừng rậm",
    element: "grass",
    elementLabel: "Hệ Cỏ",
    priceCoins: 390,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 252, name: "Treecko", stage: 1 },
      { spriteId: 253, name: "Grovyle", stage: 2 },
      { spriteId: 254, name: "Sceptile", stage: 3 },
    ],
  },
  {
    id: "pet-255",
    spriteId: 255,
    name: "Torchic",
    subtitle: "Gà con rực cháy",
    element: "fire",
    elementLabel: "Hệ Lửa",
    priceCoins: 400,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 255, name: "Torchic", stage: 1 },
      { spriteId: 256, name: "Combusken", stage: 2 },
      { spriteId: 257, name: "Blaziken", stage: 3 },
    ],
  },
  {
    id: "pet-258",
    spriteId: 258,
    name: "Mudkip",
    subtitle: "Kỳ nhông đầm lầy",
    element: "water",
    elementLabel: "Hệ Nước",
    priceCoins: 370,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 258, name: "Mudkip", stage: 1 },
      { spriteId: 259, name: "Marshtomp", stage: 2 },
      { spriteId: 260, name: "Swampert", stage: 3 },
    ],
  },
  {
    id: "pet-447",
    spriteId: 447,
    name: "Riolu",
    subtitle: "Chiến binh hào quang",
    element: "fighting",
    elementLabel: "Hệ Giác Đấu",
    priceCoins: 450,
    evolutionStages: 2,
    evolutions: [
      { spriteId: 447, name: "Riolu", stage: 1 },
      { spriteId: 448, name: "Lucario", stage: 2 },
    ],
  },
  {
    id: "pet-722",
    spriteId: 722,
    name: "Rowlet",
    subtitle: "Cú mèo lá xanh",
    element: "grass",
    elementLabel: "Hệ Cỏ",
    priceCoins: 360,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 722, name: "Rowlet", stage: 1 },
      { spriteId: 723, name: "Dartrix", stage: 2 },
      { spriteId: 724, name: "Decidueye", stage: 3 },
    ],
  },
  {
    id: "pet-906",
    spriteId: 906,
    name: "Sprigatito",
    subtitle: "Mèo con hương cỏ",
    element: "grass",
    elementLabel: "Hệ Cỏ",
    priceCoins: 410,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 906, name: "Sprigatito", stage: 1 },
      { spriteId: 907, name: "Floragato", stage: 2 },
      { spriteId: 908, name: "Meowscarada", stage: 3 },
    ],
  },
  {
    id: "pet-909",
    spriteId: 909,
    name: "Fuecoco",
    subtitle: "Cá sấu lửa nhỏ",
    element: "fire",
    elementLabel: "Hệ Lửa",
    priceCoins: 430,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 909, name: "Fuecoco", stage: 1 },
      { spriteId: 910, name: "Crocalor", stage: 2 },
      { spriteId: 911, name: "Skeledirge", stage: 3 },
    ],
  },
  {
    id: "pet-912",
    spriteId: 912,
    name: "Quaxly",
    subtitle: "Vịt con thủy thủ",
    element: "water",
    elementLabel: "Hệ Nước",
    priceCoins: 390,
    evolutionStages: 3,
    evolutions: [
      { spriteId: 912, name: "Quaxly", stage: 1 },
      { spriteId: 913, name: "Quaxwell", stage: 2 },
      { spriteId: 914, name: "Quaquaval", stage: 3 },
    ],
  },
];
