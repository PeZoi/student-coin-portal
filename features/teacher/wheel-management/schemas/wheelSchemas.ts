import { z } from "zod";
import { WHEEL_CONSTANTS, WHEEL_PRIZE_TYPES } from "@/constants/wheel";
import { httpUrlSchema } from "@/features/student/rewards/schemas/rewardSchemas";

const SAFE_SLOT_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export const wheelPrizeTypeSchema = z.enum([
  WHEEL_PRIZE_TYPES.COIN,
  WHEEL_PRIZE_TYPES.FREE_SPIN,
  WHEEL_PRIZE_TYPES.LUCK,
  WHEEL_PRIZE_TYPES.GIFT,
  WHEEL_PRIZE_TYPES.DEDUCT_COIN,
]);

export const wheelSlotItemSchema = z
  .object({
    id: z
      .string()
      .trim()
      .regex(
        SAFE_SLOT_ID_REGEX,
        "ID ô phần thưởng chỉ được chứa chữ cái, số, dấu gạch ngang hoặc gạch dưới (tối đa 64 ký tự)."
      ),
    slot_order: z.number().int().min(1, "Thứ tự ô phải từ 1 trở lên"),
    label: z
      .string()
      .trim()
      .min(1, "Tên hiển thị đầy đủ không được để trống")
      .max(
        WHEEL_CONSTANTS.MAX_LABEL_LENGTH,
        `Tên hiển thị tối đa ${WHEEL_CONSTANTS.MAX_LABEL_LENGTH} ký tự`
      ),
    short_label: z
      .string()
      .trim()
      .min(1, "Tên ngắn không được để trống")
      .max(
        WHEEL_CONSTANTS.MAX_SHORT_LABEL_LENGTH,
        `Tên ngắn tối đa ${WHEEL_CONSTANTS.MAX_SHORT_LABEL_LENGTH} ký tự`
      ),
    prize_type: wheelPrizeTypeSchema,
    reward_coins: z
      .number()
      .int("Số xu thưởng/phạt phải là số nguyên")
      .min(
        -WHEEL_CONSTANTS.MAX_REWARD_COINS,
        `Số xu phạt tối đa ${WHEEL_CONSTANTS.MAX_REWARD_COINS.toLocaleString("vi-VN")} xu`
      )
      .max(
        WHEEL_CONSTANTS.MAX_REWARD_COINS,
        `Số xu thưởng tối đa ${WHEEL_CONSTANTS.MAX_REWARD_COINS.toLocaleString("vi-VN")} xu`
      ),
    reward_free_spins: z
      .number()
      .int("Số lượt quay miễn phí phải là số nguyên")
      .min(0, "Số lượt quay miễn phí không được âm")
      .max(
        WHEEL_CONSTANTS.MAX_REWARD_FREE_SPINS,
        `Số lượt quay miễn phí tối đa là ${WHEEL_CONSTANTS.MAX_REWARD_FREE_SPINS}`
      ),
    probability_weight: z
      .number()
      .int("Trọng số xác suất phải là số nguyên")
      .min(
        WHEEL_CONSTANTS.MIN_SLOT_WEIGHT,
        `Trọng số xác suất tối thiểu là ${WHEEL_CONSTANTS.MIN_SLOT_WEIGHT}%`
      )
      .max(
        WHEEL_CONSTANTS.TARGET_TOTAL_WEIGHT,
        `Trọng số xác suất tối đa là ${WHEEL_CONSTANTS.TARGET_TOTAL_WEIGHT}%`
      ),
    is_active: z.boolean(),
    is_locked: z.boolean().optional().default(false),
  })
  .superRefine((slot, ctx) => {
    if (slot.prize_type === WHEEL_PRIZE_TYPES.COIN && slot.reward_coins <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ô Cộng Xu phải có số xu thưởng lớn hơn 0.",
        path: ["reward_coins"],
      });
    }
    if (
      slot.prize_type === WHEEL_PRIZE_TYPES.DEDUCT_COIN &&
      slot.reward_coins === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ô Bị Trừ Xu phải có số xu phạt khác 0.",
        path: ["reward_coins"],
      });
    }
    if (
      slot.prize_type === WHEEL_PRIZE_TYPES.FREE_SPIN &&
      slot.reward_free_spins < 1
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ô Lượt quay miễn phí phải tặng ít nhất 1 lượt.",
        path: ["reward_free_spins"],
      });
    }
  });

export const saveWheelSlotsSchema = z
  .object({
    slots: z
      .array(wheelSlotItemSchema)
      .min(
        WHEEL_CONSTANTS.MIN_SLOTS,
        `Vòng quay cần có tối thiểu ${WHEEL_CONSTANTS.MIN_SLOTS} ô giải thưởng để đảm bảo tính mỹ thuật.`
      )
      .max(
        WHEEL_CONSTANTS.MAX_SLOTS,
        `Vòng quay chỉ hỗ trợ tối đa ${WHEEL_CONSTANTS.MAX_SLOTS} ô giải thưởng.`
      ),
  })
  .superRefine((data, ctx) => {
    const idSet = new Set<string>();
    for (const s of data.slots) {
      if (idSet.has(s.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Phát hiện mã ô giải thưởng bị trùng lặp (${s.id}).`,
          path: ["slots"],
        });
        return;
      }
      idSet.add(s.id);
    }

    const activeSlots = data.slots.filter((s) => s.is_active);
    if (activeSlots.length < WHEEL_CONSTANTS.MIN_SLOTS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Vòng quay cần tối thiểu ${WHEEL_CONSTANTS.MIN_SLOTS} ô đang kích hoạt (Active) để học sinh có thể quay.`,
        path: ["slots"],
      });
      return;
    }

    const totalWeight = activeSlots.reduce(
      (sum, s) => sum + (s.probability_weight || 0),
      0
    );

    if (totalWeight !== WHEEL_CONSTANTS.TARGET_TOTAL_WEIGHT) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Tổng xác suất các ô kích hoạt phải đúng ${WHEEL_CONSTANTS.TARGET_TOTAL_WEIGHT}% (Hiện tại là ${totalWeight}%).`,
        path: ["slots"],
      });
    }
  });

export const wheelGeneralSettingsSchema = z.object({
  spin_cost: z
    .number({ message: "Phí mỗi lượt quay phải là số" })
    .int("Phí quay phải là số nguyên")
    .min(0, "Phí mỗi lượt quay không hợp lệ (phải >= 0).")
    .max(
      WHEEL_CONSTANTS.MAX_SPIN_COST,
      `Phí mỗi lượt quay tối đa là ${WHEEL_CONSTANTS.MAX_SPIN_COST.toLocaleString("vi-VN")} xu.`
    ),
  allow_free_spin: z.boolean(),
  is_maintenance: z.boolean().default(false),
});

export const studentSpinRequestSchema = z.object({
  /** Danh sách ID các ô active hiện đang vẽ trên đĩa quay của trình duyệt học sinh */
  client_slot_ids: z.array(z.string()).optional(),
  /** Dấu vân tay cấu hình (spin_cost + slots) chống Desync giá trị xu / phí quay */
  client_config_fingerprint: z.string().optional(),
});

export const claimWheelGiftSchema = z.object({
  link: httpUrlSchema,
  priceVnd: z
    .number({ message: "Số tiền món quà phải là số hợp lệ." })
    .finite("Số tiền món quà không hợp lệ.")
    .positive("Số tiền món quà phải lớn hơn 0đ."),
  note: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự.").optional(),
});

export type ClaimWheelGiftInput = z.infer<typeof claimWheelGiftSchema>;
