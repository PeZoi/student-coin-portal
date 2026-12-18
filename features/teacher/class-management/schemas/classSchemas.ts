import { z } from "zod";
import {
  CLASS_BATCH_LIMIT,
  CLASS_NAME_MAX_LENGTH,
  CLASS_NAME_MIN_LENGTH,
} from "../constants";

/**
 * Schema xác thực dữ liệu khi Tạo lớp học mới
 */
export const createClassSchema = z.object({
  class_name: z
    .string()
    .trim()
    .min(
      CLASS_NAME_MIN_LENGTH,
      `Tên lớp học phải có ít nhất ${CLASS_NAME_MIN_LENGTH} ký tự.`
    )
    .max(
      CLASS_NAME_MAX_LENGTH,
      `Tên lớp học không được vượt quá ${CLASS_NAME_MAX_LENGTH} ký tự.`
    ),
  is_active: z.boolean().optional().default(true),
});

export type CreateClassInput = z.infer<typeof createClassSchema>;

/**
 * Schema xác thực dữ liệu khi Cập nhật thông tin lớp học
 */
export const updateClassSchema = z
  .object({
    class_name: z
      .string()
      .trim()
      .min(
        CLASS_NAME_MIN_LENGTH,
        `Tên lớp học phải có ít nhất ${CLASS_NAME_MIN_LENGTH} ký tự.`
      )
      .max(
        CLASS_NAME_MAX_LENGTH,
        `Tên lớp học không được vượt quá ${CLASS_NAME_MAX_LENGTH} ký tự.`
      )
      .optional(),
    is_active: z.boolean().optional(),
  })
  .refine(
    (data) => data.class_name !== undefined || data.is_active !== undefined,
    {
      message:
        "Vui lòng cung cấp ít nhất một thông tin cần cập nhật (tên lớp hoặc trạng thái).",
    }
  );

export type UpdateClassInput = z.infer<typeof updateClassSchema>;

/**
 * Schema xác thực dữ liệu khi Phân công giáo viên cho lớp học
 */
export const assignTeachersSchema = z.object({
  teacher_ids: z
    .array(z.string().trim().min(1, "Mã giáo viên không được để trống."))
    .max(CLASS_BATCH_LIMIT, `Tối đa ${CLASS_BATCH_LIMIT} giáo viên mỗi lớp.`),
});

export type AssignTeachersInput = z.infer<typeof assignTeachersSchema>;

/**
 * Schema xác thực thao tác hàng loạt trên nhiều lớp học
 */
export const batchClassActionSchema = z.object({
  ids: z
    .array(z.string().trim().min(1, "Mã lớp học không hợp lệ."))
    .min(1, "Vui lòng chọn ít nhất một lớp học.")
    .max(
      CLASS_BATCH_LIMIT,
      `Mỗi lần chỉ được chọn tối đa ${CLASS_BATCH_LIMIT} lớp học.`
    ),
  action: z.enum(
    ["restore", "delete_permanent", "activate", "deactivate", "delete_soft"],
    {
      message: "Hành động hàng loạt không hợp lệ.",
    }
  ),
});

export type BatchClassActionInput = z.infer<typeof batchClassActionSchema>;
