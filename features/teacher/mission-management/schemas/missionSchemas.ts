import { z } from "zod";
import {
  MissionSubmissionType,
  AiGradingErrorType,
  DEFAULT_GRADING_FOCUS,
  DEFAULT_MISSION_FORM_VALUES,
} from "@/constants";

/**
 * Tiêu chí trọng tâm bắt lỗi của AI
 */
export const aiGradingErrorTypeSchema = z.enum([
  AiGradingErrorType.SPELLING,
  AiGradingErrorType.GRAMMAR,
  AiGradingErrorType.VOCAB,
  AiGradingErrorType.PUNCTUATION,
  AiGradingErrorType.CONTENT,
]);

/**
 * Hình thức nộp bài
 */
export const missionSubmissionTypeSchema = z.enum([
  MissionSubmissionType.PLATFORM_PROOF,
  MissionSubmissionType.SUBJECTIVE_WRITING,
]);

export const autoApproveOperatorSchema = z.enum(["gte", "gt"]);

/**
 * Schema xác thực dữ liệu khi tạo bài tập mới
 */
export const createMissionSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Tên bài tập phải có ít nhất 3 ký tự")
      .max(255, "Tên bài tập không được vượt quá 255 ký tự"),
    description: z.string().trim().optional().nullable().default(""),
    submission_type: missionSubmissionTypeSchema.default(
      DEFAULT_MISSION_FORM_VALUES.SUBMISSION_TYPE
    ),
    min_reward_coins: z.coerce
      .number()
      .int("Xu thưởng phải là số nguyên")
      .min(0, "Xu thưởng tối thiểu không được âm")
      .default(DEFAULT_MISSION_FORM_VALUES.MIN_REWARD_COINS),
    max_reward_coins: z.coerce
      .number()
      .int("Xu thưởng phải là số nguyên")
      .positive("Xu thưởng tối đa phải lớn hơn 0")
      .default(DEFAULT_MISSION_FORM_VALUES.MAX_REWARD_COINS),
    due_at: z.string().min(10, "Hạn chót nộp bài không hợp lệ"),
    is_active: z.boolean().default(DEFAULT_MISSION_FORM_VALUES.IS_ACTIVE),
    assigned_class_ids: z
      .array(z.string().trim().min(1, "ID lớp học không hợp lệ"))
      .min(1, "Vui lòng chọn ít nhất một lớp học nhận bài tập"),
    grading_focus: z
      .array(aiGradingErrorTypeSchema)
      .default([...DEFAULT_GRADING_FOCUS]),
    custom_ai_prompt: z.string().trim().optional().nullable().default(""),
    allow_late_submission: z.boolean().default(
      DEFAULT_MISSION_FORM_VALUES.ALLOW_LATE_SUBMISSION
    ),
    enable_ai_grading: z.boolean().default(
      DEFAULT_MISSION_FORM_VALUES.ENABLE_AI_GRADING
    ),
    auto_approve_enabled: z.boolean().default(
      DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_ENABLED
    ),
    auto_approve_operator: autoApproveOperatorSchema.default(
      DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_OPERATOR
    ),
    auto_approve_min_score: z.coerce
      .number()
      .min(0, "Mốc điểm tự động duyệt không nhỏ hơn 0")
      .max(10, "Mốc điểm tự động duyệt tối đa 10")
      .default(DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_MIN_SCORE),
  })
  .refine((data) => data.min_reward_coins <= data.max_reward_coins, {
    message: "Xu thưởng tối thiểu không được lớn hơn xu thưởng tối đa",
    path: ["min_reward_coins"],
  });

export type CreateMissionInput = z.infer<typeof createMissionSchema>;

/**
 * Schema xác thực khi cập nhật bài tập
 */
export const updateMissionSchema = z
  .object({
    title: z.string().trim().min(3).max(255).optional(),
    description: z.string().trim().optional().nullable(),
    submission_type: missionSubmissionTypeSchema.optional(),
    min_reward_coins: z.coerce.number().int().min(0).optional(),
    max_reward_coins: z.coerce.number().int().positive().optional(),
    due_at: z.string().min(10).optional(),
    is_active: z.boolean().optional(),
    assigned_class_ids: z.array(z.string().trim().min(1)).optional(),
    grading_focus: z.array(aiGradingErrorTypeSchema).optional(),
    custom_ai_prompt: z.string().trim().optional().nullable(),
    allow_late_submission: z.boolean().optional(),
    enable_ai_grading: z.boolean().optional(),
    auto_approve_enabled: z.boolean().optional(),
    auto_approve_operator: autoApproveOperatorSchema.optional(),
    auto_approve_min_score: z.coerce.number().min(0).max(10).optional(),
  })
  .refine(
    (data) => {
      if (
        data.min_reward_coins !== undefined &&
        data.max_reward_coins !== undefined
      ) {
        return data.min_reward_coins <= data.max_reward_coins;
      }
      return true;
    },
    {
      message: "Xu thưởng tối thiểu không được lớn hơn xu thưởng tối đa",
      path: ["min_reward_coins"],
    }
  );

export type UpdateMissionInput = z.infer<typeof updateMissionSchema>;

/**
 * Schema xác thực khi bật/tắt nhận bài
 */
export const toggleMissionStatusSchema = z.object({
  is_active: z.boolean(),
});

export type ToggleMissionStatusInput = z.infer<typeof toggleMissionStatusSchema>;

/**
 * Schema xác thực bật/tắt miễn bài tập cho học sinh (`PATCH /progress`)
 */
export const toggleStudentExemptSchema = z.object({
  student_id: z.string().trim().min(1, "ID học sinh không hợp lệ"),
  is_exempt: z.boolean(),
});

export type ToggleStudentExemptInput = z.infer<typeof toggleStudentExemptSchema>;

/**
 * Schema xác thực các thao tác hàng loạt (Batch Actions)
 */
export const batchMissionActionSchema = z.object({
  action: z.enum([
    "activate",
    "deactivate",
    "delete_soft",
    "restore",
    "delete_permanent",
  ]),
  ids: z
    .array(z.string().trim().min(1, "ID bài tập không hợp lệ"))
    .min(1, "Vui lòng chọn ít nhất một bài tập"),
});

export type BatchMissionActionInput = z.infer<typeof batchMissionActionSchema>;
