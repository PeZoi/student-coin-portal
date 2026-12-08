import { z } from "zod";
import { MissionUploadConfig } from "@/constants/missions";

/**
 * Tạo Zod schema kiểm tra bài nộp theo đúng cấu hình số ảnh tối đa hiện hành trong DB
 */
export function createSubmitStudentMissionSchema(
  maxUploadImages: number = MissionUploadConfig.MAX_FILES
) {
  const safeMax = Math.max(1, Math.trunc(maxUploadImages));
  return z.object({
    proofImageUrls: z
      .array(z.string().trim().url("Đường dẫn ảnh minh chứng không hợp lệ."))
      .min(1, "Vui lòng tải lên ít nhất 1 ảnh minh chứng.")
      .max(safeMax, `Chỉ được nộp tối đa ${safeMax} ảnh minh chứng.`),
    studentNote: z
      .string()
      .trim()
      .max(500, "Ghi chú không được vượt quá 500 ký tự.")
      .optional()
      .nullable()
      .default(""),
  });
}

export const submitStudentMissionSchema = createSubmitStudentMissionSchema();

export type SubmitStudentMissionInput = z.infer<
  typeof submitStudentMissionSchema
>;
