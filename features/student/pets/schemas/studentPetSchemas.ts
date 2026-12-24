import { z } from "zod";
import { HttpStatus } from "@/constants";
import { HttpStatusCode } from "@/types/api";

export const buyPetSchema = z.object({
  petId: z.string().trim().min(1, "Mã thú cưng không hợp lệ."),
});

export const buyFoodSchema = z.object({
  foodId: z.string().trim().min(1, "Mã thực phẩm không hợp lệ."),
  quantity: z.number().int().min(1).max(99).default(1),
});

export const deployPetSchema = z.object({
  petId: z.string().trim().min(1, "Mã thú cưng không hợp lệ."),
});

export const feedPetSchema = z.object({
  petId: z.string().trim().min(1, "Mã thú cưng không hợp lệ."),
  foodId: z.string().trim().min(1, "Mã thực phẩm không hợp lệ."),
});

export const ackEvolutionSchema = z.object({
  studentPetId: z.string().trim().min(1, "Mã thú cưng sở hữu không hợp lệ."),
});

const RPC_ERROR_MAP: Record<
  string,
  { message: string; status: HttpStatusCode }
> = {
  STUDENT_NOT_FOUND: {
    message: "Không tìm thấy hồ sơ học sinh.",
    status: HttpStatus.NOT_FOUND,
  },
  STUDENT_INACTIVE: {
    message: "Tài khoản học sinh hiện đang bị tạm khóa.",
    status: HttpStatus.FORBIDDEN,
  },
  PET_NOT_FOUND: {
    message: "Không tìm thấy thú cưng yêu cầu.",
    status: HttpStatus.NOT_FOUND,
  },
  PET_INACTIVE: {
    message: "Thú cưng này hiện đang tạm ẩn khỏi cửa hàng.",
    status: HttpStatus.BAD_REQUEST,
  },
  PET_ALREADY_OWNED: {
    message: "Con đã sở hữu thú cưng này rồi!",
    status: HttpStatus.CONFLICT,
  },
  FOOD_NOT_FOUND: {
    message: "Không tìm thấy thực phẩm yêu cầu.",
    status: HttpStatus.NOT_FOUND,
  },
  FOOD_INACTIVE: {
    message: "Thực phẩm này hiện đang tạm ẩn khỏi cửa hàng.",
    status: HttpStatus.BAD_REQUEST,
  },
  INSUFFICIENT_COINS: {
    message: "Số xu trong ví của con không đủ để thực hiện giao dịch này.",
    status: HttpStatus.BAD_REQUEST,
  },
  INVALID_QUANTITY: {
    message: "Số lượng mua không hợp lệ (từ 1 đến 99).",
    status: HttpStatus.BAD_REQUEST,
  },
  STUDENT_PET_NOT_FOUND: {
    message: "Con chưa sở hữu thú cưng này trong Túi đồ.",
    status: HttpStatus.NOT_FOUND,
  },
  PET_ALREADY_MAX_STAGE: {
    message: "Thú cưng này đã đạt cấp tiến hóa tối đa!",
    status: HttpStatus.BAD_REQUEST,
  },
  FOOD_OUT_OF_STOCK: {
    message: "Món thực phẩm này trong túi đồ của con đã hết.",
    status: HttpStatus.BAD_REQUEST,
  },
  STARTER_PET_ALREADY_CLAIMED: {
    message: "Con đã nhận thú cưng khởi đầu rồi!",
    status: HttpStatus.CONFLICT,
  },
  STARTER_PET_GACHA_DISABLED: {
    message: "Tính năng tặng thú cưng khởi đầu hiện đang tạm tắt.",
    status: HttpStatus.FORBIDDEN,
  },
  NO_ACTIVE_PET_AVAILABLE: {
    message: "Hiện chưa có thú cưng mở bán để tặng.",
    status: HttpStatus.BAD_REQUEST,
  },
};

export function mapPetRpcError(
  rawMessage: string,
  fallbackMessage: string
): { message: string; status: HttpStatusCode } {
  for (const [code, info] of Object.entries(RPC_ERROR_MAP)) {
    if (rawMessage.includes(code)) {
      return info;
    }
  }
  return {
    message: fallbackMessage,
    status: HttpStatus.INTERNAL_SERVER_ERROR,
  };
}
