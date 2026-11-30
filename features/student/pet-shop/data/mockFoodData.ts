import { PetFoodItem } from "../types";

/**
 * URL lấy sprite vật phẩm Dream World từ GitHub PokeAPI sprites
 */
export function getItemSpriteUrl(filename: string): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/dream-world/${filename}`;
}

/**
 * Danh sách Thực phẩm bổ sung cho Thú cưng
 * Phân chia theo kích cỡ: Nhỏ, Trung bình, Lớn và Đặc biệt
 */
export const MOCK_PET_FOOD_ITEMS: PetFoodItem[] = [
  // --- KÍCH CỠ NHỎ (Bổ sung năng lượng nhẹ, giá hợp túi tiền) ---
  {
    id: "food-oran-berry",
    name: "Quả Mọng Oran",
    filename: "oran-berry.png",
    size: "small",
    sizeLabel: "Nhỏ",
    expGain: 50,
    priceCoins: 30,
    description: "Quả mọng màu xanh mọng nước, vị ngọt thanh giúp thú cưng hồi phục năng lượng và vui vẻ.",
    colorTheme: "sky",
  },
  {
    id: "food-fresh-water",
    name: "Nước Suối Tinh Khiết",
    filename: "fresh-water.png",
    size: "small",
    sizeLabel: "Nhỏ",
    expGain: 60,
    priceCoins: 40,
    description: "Nguồn nước suối khoáng tự nhiên mát lạnh, giúp giải khát và tăng cường sức đề kháng.",
    colorTheme: "sky",
  },
  {
    id: "food-sweet-heart",
    name: "Sô-cô-la Trái Tim",
    filename: "sweet-heart.png",
    size: "small",
    sizeLabel: "Nhỏ",
    expGain: 80,
    priceCoins: 50,
    description: "Viên kẹo sô-cô-la ngọt ngào hình trái tim giúp gắn kết tình cảm với người nuôi.",
    colorTheme: "rose",
  },

  // --- KÍCH CỠ TRUNG BÌNH (Dinh dưỡng dồi dào, phát triển nhanh) ---
  {
    id: "food-sitrus-berry",
    name: "Quả Vàng Sitrus",
    filename: "sitrus-berry.png",
    size: "medium",
    sizeLabel: "Vừa",
    expGain: 150,
    priceCoins: 90,
    description: "Quả mọng vàng giàu vitamin, cung cấp lượng dinh dưỡng dồi dào cho thú cưng đang lớn.",
    colorTheme: "amber",
  },
  {
    id: "food-soda-pop",
    name: "Nước Giải Khát Soda",
    filename: "soda-pop.png",
    size: "medium",
    sizeLabel: "Vừa",
    expGain: 180,
    priceCoins: 110,
    description: "Đồ uống sủi bọt mát lành sảng khoái, kích thích tinh thần học tập và tập luyện hăng say.",
    colorTheme: "sky",
  },
  {
    id: "food-lava-cookie",
    name: "Bánh Quy Dung Nham",
    filename: "lava-cookie.png",
    size: "medium",
    sizeLabel: "Vừa",
    expGain: 220,
    priceCoins: 130,
    description: "Món bánh quy nướng giòn rụm từ vùng núi lửa, hương vị ấm áp béo ngậy.",
    colorTheme: "amber",
  },
  {
    id: "food-casteliacone",
    name: "Kem Ốc Quế Castelia",
    filename: "casteliacone.png",
    size: "medium",
    sizeLabel: "Vừa",
    expGain: 250,
    priceCoins: 150,
    description: "Món kem ốc quế mát lạnh nổi tiếng xoa dịu mọi mệt mỏi và tăng cường thể lực.",
    colorTheme: "emerald",
  },

  // --- KÍCH CỠ LỚN (Đậm đặc dưỡng chất, bứt phá sức mạnh) ---
  {
    id: "food-moomoo-milk",
    name: "Sữa Tươi Moomoo",
    filename: "moomoo-milk.png",
    size: "large",
    sizeLabel: "Lớn",
    expGain: 400,
    priceCoins: 240,
    description: "Sữa bò tươi thượng hạng nguyên chất cực kỳ giàu canxi giúp thú cưng lớn nhanh như thổi.",
    colorTheme: "amber",
  },
  {
    id: "food-old-gateau",
    name: "Bánh Gateau Hoàng Gia",
    filename: "old-gateau.png",
    size: "large",
    sizeLabel: "Lớn",
    expGain: 500,
    priceCoins: 300,
    description: "Bánh kem cổ điển thơm lừng theo công thức bí truyền hoàng gia, đậm đặc tinh hoa dinh dưỡng.",
    colorTheme: "purple",
  },
  {
    id: "food-honey",
    name: "Mật Ong Rừng Thơm Ngọt",
    filename: "honey.png",
    size: "large",
    sizeLabel: "Lớn",
    expGain: 600,
    priceCoins: 350,
    description: "Mật ong rừng vàng óng ngọt lịm từ ngàn hoa, bổ sung sinh lực tức thì cho thú cưng.",
    colorTheme: "amber",
  },

  // --- ĐẶC BIỆT / CAO CẤP (Kẹo thần kỳ tăng cấp vượt bậc) ---
  {
    id: "food-rare-candy",
    name: "Kẹo Thần Kỳ",
    filename: "rare-candy.png",
    size: "special",
    sizeLabel: "Đặc biệt",
    expGain: 1200,
    priceCoins: 650,
    description: "Viên kẹo ánh cầu vồng huyền thoại chứa nguồn ma thuật vô tận, giúp thú cưng thăng cấp vượt bậc!",
    colorTheme: "purple",
  },
];
