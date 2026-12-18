import { z } from "zod";

/**
 * Schema kiểm tra dữ liệu khi tạo hồ sơ học sinh mới
 */
export const createStudentSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Họ và tên học sinh phải có ít nhất 2 ký tự.")
    .max(100, "Họ và tên không được vượt quá 100 ký tự."),
  phone_zalo: z
    .string()
    .trim()
    .regex(
      /^(0|\+84)[3|5|7|8|9][0-9]{8}$/,
      "Số điện thoại Zalo không hợp lệ."
    ),
  class_id: z.string().trim().optional().nullable(),
  pin_number: z
    .string()
    .regex(/^\d{4}$/, "Mã PIN phải gồm đúng 4 chữ số.")
    .optional()
    .default("0000"),
  initial_coins: z.coerce
    .number()
    .int("Số xu khởi tạo phải là số nguyên.")
    .min(0, "Số xu khởi tạo không được âm.")
    .optional()
    .default(0),
});

export type CreateStudentInput = z.infer<typeof createStudentSchema>;

/**
 * Schema kiểm tra dữ liệu khi cập nhật hồ sơ học sinh
 */
export const updateStudentSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Họ và tên học sinh phải có ít nhất 2 ký tự.")
    .max(100, "Họ và tên không được vượt quá 100 ký tự.")
    .optional(),
  phone_zalo: z
    .string()
    .trim()
    .regex(
      /^(0|\+84)[3|5|7|8|9][0-9]{8}$/,
      "Số điện thoại Zalo không hợp lệ (ví dụ: 0912345678)."
    )
    .optional(),
  class_id: z.string().trim().optional().nullable(),
});

export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;

/**
 * Schema kiểm tra chuyển lớp học cho 1 học sinh
 */
export const changeStudentClassSchema = z.object({
  new_class_id: z.string().trim().optional().nullable(),
  reset_progress: z.boolean().optional().default(false),
});

export type ChangeStudentClassInput = z.infer<typeof changeStudentClassSchema>;

/**
 * Schema kiểm tra chuyển lớp học hàng loạt
 */
export const batchChangeStudentClassSchema = z.object({
  student_ids: z
    .array(z.string().trim().min(1, "Mã học sinh không hợp lệ."))
    .min(1, "Vui lòng chọn ít nhất 1 học sinh để chuyển lớp."),
  new_class_id: z.string().trim().optional().nullable(),
  reset_progress: z.boolean().optional().default(false),
});

export type BatchChangeStudentClassInput = z.infer<
  typeof batchChangeStudentClassSchema
>;

/**
 * Schema điều chỉnh số xu và lượt quay Heo Đất
 */
const baseAdjustStudentCoinsSchema = z.object({
  type: z.enum(["add", "deduct"]),
  amount: z
    .number()
    .int("Số xu phải là số nguyên.")
    .min(0, "Số xu không được âm."),
  spins_change: z
    .number()
    .int("Lượt quay phải là số nguyên.")
    .optional()
    .default(0),
  reason: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập lý do ghi nhận sổ nhật ký.")
    .max(255, "Lý do ghi nhận không được vượt quá 255 ký tự."),
  tx_type: z.string().optional(),
});

export const adjustStudentCoinsSchema = baseAdjustStudentCoinsSchema.refine(
  (data) => data.amount > 0 || (data.spins_change ?? 0) !== 0,
  { message: "Số xu hoặc số lượt quay điều chỉnh phải khác 0." }
);

export type AdjustStudentCoinsInput = z.infer<typeof adjustStudentCoinsSchema>;

export const batchAdjustStudentCoinsSchema = baseAdjustStudentCoinsSchema
  .extend({
    student_ids: z
      .array(z.string().trim().min(1, "Mã học sinh không hợp lệ."))
      .min(1, "Vui lòng chọn ít nhất 1 học sinh.")
      .max(100, "Mỗi lượt chỉ điều chỉnh tối đa 100 học sinh."),
  })
  .refine((data) => data.amount > 0 || (data.spins_change ?? 0) !== 0, {
    message: "Số xu hoặc số lượt quay điều chỉnh phải khác 0.",
  });

export type BatchAdjustStudentCoinsInput = z.infer<
  typeof batchAdjustStudentCoinsSchema
>;

export const exemptStudentMissionSchema = z.object({
  is_exempt: z.boolean().optional().default(true),
});

/**
 * Schema đặt lại mã PIN học sinh
 */
export const resetStudentPinSchema = z.object({
  new_pin: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Mã PIN phải gồm đúng 4 chữ số."),
});

export type ResetStudentPinInput = z.infer<typeof resetStudentPinSchema>;

/**
 * Schema cập nhật trạng thái hoạt động học sinh (Tạm ngưng / Hoạt động)
 */
export const updateStudentStatusSchema = z.object({
  is_active: z.boolean(),
});

export type UpdateStudentStatusInput = z.infer<typeof updateStudentStatusSchema>;

/**
 * Schema thực thi thao tác hàng loạt trên nhiều học sinh
 */
export const batchManageStudentsSchema = z.object({
  student_ids: z
    .array(z.string().trim().min(1, "Mã học sinh không hợp lệ."))
    .min(1, "Vui lòng chọn ít nhất 1 học sinh.")
    .max(200, "Mỗi lượt chỉ thực hiện tối đa 200 học sinh."),
  action: z.enum([
    "activate",
    "deactivate",
    "soft_delete",
    "restore",
    "permanent_delete",
    "unlock_pin",
  ]),
});

export type BatchManageStudentsInput = z.infer<
  typeof batchManageStudentsSchema
>;
