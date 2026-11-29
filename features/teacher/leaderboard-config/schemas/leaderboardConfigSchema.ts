import { z } from "zod";

const coinAmountSchema = z
  .number({ message: "Số xu phải là một số hợp lệ." })
  .int("Số xu thưởng phải là số nguyên.")
  .min(0, "Số xu thưởng không được âm.")
  .max(100000, "Số xu thưởng tối đa là 100.000 xu.");

const boardRewardTierSchema = z
  .object({
    top1Coins: coinAmountSchema,
    top2Coins: coinAmountSchema,
    top3Coins: coinAmountSchema,
  })
  .refine(
    (tier) =>
      tier.top1Coins >= tier.top2Coins && tier.top2Coins >= tier.top3Coins,
    {
      message:
        "Mức thưởng cần hợp lý theo thứ hạng (Top 1 >= Top 2 >= Top 3).",
    }
  );

export const leaderboardConfigSchema = z.object({
  cutoffDayMode: z.enum(["last_day_of_month", "fixed_day"], {
    message: "Chế độ ngày chốt sổ không hợp lệ.",
  }),
  cutoffDay: z
    .number({ message: "Ngày chốt sổ phải là số." })
    .int("Ngày chốt sổ phải là số nguyên.")
    .min(1, "Ngày chốt cố định tối thiểu là ngày 1.")
    .max(28, "Ngày chốt cố định tối đa là ngày 28 để hợp lệ cho mọi tháng."),
  cutoffTime: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d$/,
      "Giờ chốt sổ phải đúng định dạng HH:mm (từ 00:00 đến 23:59)."
    ),
  autoCloseEnabled: z.boolean(),
  boards: z.object({
    top_coins: boardRewardTierSchema,
    progress_leaders: boardRewardTierSchema,
    progress_risers: boardRewardTierSchema,
  }),
});

export type LeaderboardConfigInput = z.infer<typeof leaderboardConfigSchema>;
