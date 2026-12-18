import { z } from "zod";
import {
  STAFF_BATCH_LIMIT,
  STAFF_PASSWORD_MAX_LENGTH,
  STAFF_PASSWORD_MIN_LENGTH,
  VN_PHONE_REGEX,
} from "../constants";

const normalizedPhoneRequiredSchema = z
  .string()
  .transform((val) => val.replace(/\s+/g, "").trim())
  .refine(
    (val) => VN_PHONE_REGEX.test(val),
    "Số điện thoại Zalo không hợp lệ (VD: 0912345678)."
  );

const normalizedPhoneOptionalSchema = z
  .string()
  .transform((val) => val.replace(/\s+/g, "").trim())
  .refine(
    (val) => val === "" || VN_PHONE_REGEX.test(val),
    "Số điện thoại Zalo không hợp lệ (VD: 0912345678)."
  )
  .optional();

/**
 * Schema xác thực dữ liệu khi Tạo tài khoản giáo viên mới
 * - Chặn tuyệt đối tạo tài khoản `admin` qua API quản lý giáo viên
 */
export const createTeacherSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Họ và tên phải có ít nhất 2 ký tự.")
    .max(100, "Họ và tên không được vượt quá 100 ký tự."),
  username: z
    .string()
    .trim()
    .min(3, "Tên đăng nhập phải có ít nhất 3 ký tự.")
    .max(50, "Tên đăng nhập không được vượt quá 50 ký tự.")
    .regex(
      /^[a-zA-Z0-9_.]+$/,
      "Tên đăng nhập chỉ chứa chữ cái, số, dấu gạch dưới và dấu chấm."
    ),
  password: z
    .string()
    .trim()
    .min(
      STAFF_PASSWORD_MIN_LENGTH,
      `Mật khẩu khởi tạo phải có ít nhất ${STAFF_PASSWORD_MIN_LENGTH} ký tự.`
    )
    .max(
      STAFF_PASSWORD_MAX_LENGTH,
      `Mật khẩu không được vượt quá ${STAFF_PASSWORD_MAX_LENGTH} ký tự.`
    ),
  phone_zalo: normalizedPhoneRequiredSchema,
  email: z
    .string()
    .trim()
    .email("Email không đúng định dạng.")
    .optional()
    .or(z.literal("")),
  role: z.enum(["teacher", "super_teacher"]).optional().default("teacher"),
});

export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;

/**
 * Schema xác thực dữ liệu khi Cập nhật thông tin giáo viên
 */
export const updateTeacherSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Họ và tên phải có ít nhất 2 ký tự.")
      .max(100, "Họ và tên không được vượt quá 100 ký tự.")
      .optional(),
    phone_zalo: normalizedPhoneOptionalSchema,
    email: z
      .string()
      .trim()
      .email("Email không đúng định dạng.")
      .optional()
      .or(z.literal("")),
    role: z.enum(["teacher", "super_teacher"]).optional(),
    is_active: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.full_name !== undefined ||
      data.phone_zalo !== undefined ||
      data.email !== undefined ||
      data.role !== undefined ||
      data.is_active !== undefined,
    {
      message: "Vui lòng cung cấp ít nhất một thông tin cần cập nhật.",
    }
  );

export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>;

/**
 * Schema xác thực dữ liệu khi Phân công lớp học cho giáo viên
 */
export const assignTeacherClassesSchema = z.object({
  class_ids: z
    .array(z.string().trim().min(1, "Mã lớp học không được để trống."))
    .max(STAFF_BATCH_LIMIT, `Tối đa ${STAFF_BATCH_LIMIT} lớp mỗi lượt.`),
});

export type AssignTeacherClassesInput = z.infer<
  typeof assignTeacherClassesSchema
>;

/**
 * Schema xác thực dữ liệu khi Đặt lại mật khẩu giáo viên
 */
export const resetTeacherPasswordSchema = z.object({
  new_password: z
    .string()
    .trim()
    .min(
      STAFF_PASSWORD_MIN_LENGTH,
      `Mật khẩu mới phải có ít nhất ${STAFF_PASSWORD_MIN_LENGTH} ký tự.`
    )
    .max(
      STAFF_PASSWORD_MAX_LENGTH,
      `Mật khẩu không được vượt quá ${STAFF_PASSWORD_MAX_LENGTH} ký tự.`
    ),
});

export type ResetTeacherPasswordInput = z.infer<
  typeof resetTeacherPasswordSchema
>;

/**
 * Schema xác thực thao tác hàng loạt trên nhiều giáo viên
 */
export const teacherBatchActionSchema = z.object({
  ids: z
    .array(z.string().trim().min(1, "Mã giáo viên không hợp lệ."))
    .min(1, "Vui lòng chọn ít nhất một giáo viên.")
    .max(
      STAFF_BATCH_LIMIT,
      `Mỗi lần chỉ được chọn tối đa ${STAFF_BATCH_LIMIT} giáo viên.`
    ),
  action: z.enum(
    [
      "activate",
      "deactivate",
      "delete_soft",
      "restore",
      "delete_permanent",
      "unlock_login",
    ],
    {
      message: "Hành động hàng loạt không hợp lệ.",
    }
  ),
});

export type TeacherBatchActionInput = z.infer<typeof teacherBatchActionSchema>;
