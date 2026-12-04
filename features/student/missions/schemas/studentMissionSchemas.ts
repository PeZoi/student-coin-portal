import { z } from "zod";
import { MissionUploadConfig } from "@/constants/missions";

export const submitStudentMissionSchema = z.object({
  proofImageUrls: z
    .array(z.string().trim().url("Đường dẫn ảnh minh chứng không hợp lệ."))
    .min(1, "Vui lòng tải lên ít nhất 1 ảnh minh chứng.")
    .max(
      MissionUploadConfig.MAX_FILES,
      `Chỉ được nộp tối đa ${MissionUploadConfig.MAX_FILES} ảnh minh chứng.`
    ),
  studentNote: z
    .string()
    .trim()
    .max(500, "Ghi chú không được vượt quá 500 ký tự.")
    .optional()
    .nullable()
    .default(""),
});

export type SubmitStudentMissionInput = z.infer<
  typeof submitStudentMissionSchema
>;
