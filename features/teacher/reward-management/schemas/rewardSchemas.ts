import { z } from "zod";

export const rewardIdParamSchema = z
  .string()
  .trim()
  .min(1, "Mã yêu cầu đổi quà không hợp lệ.");

export const batchApproveRewardsSchema = z.object({
  requestIds: z
    .array(z.string().trim().min(1, "Mã yêu cầu đổi quà không hợp lệ."))
    .min(1, "Vui lòng chọn ít nhất một yêu cầu đổi quà để duyệt.")
    .max(50, "Mỗi lượt duyệt tối đa 50 yêu cầu."),
});

export const rejectRewardSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(500, "Lý do từ chối không được vượt quá 500 ký tự.")
    .optional(),
});
