import { HttpStatus, MissionUploadConfig } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import {
  buildSubmissionObjectKey,
  resolveFileExtension,
  uploadFileToR2,
} from "@/lib/storage/r2Service";
import { getDataRetentionConfig } from "@/lib/system/serverConfig";
import { validateStudentMissionSubmissionServer } from "@/features/student/missions/services/studentMissionServerService";

interface RouteParams {
  params: Promise<{ missionId: string }>;
}

/**
 * POST /api/student/missions/[missionId]/upload-proof
 * Tải lên từng ảnh minh chứng bài làm của học sinh lên Cloudflare R2
 * - Đặt tên đường dẫn chuẩn hóa theo tên bài tập và tên học sinh
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) {
      return auth.response;
    }

    const { missionId } = await params;
    const formData = await req.formData();
    const rawFile = formData.get("file");
    const rawIndex = Number(formData.get("fileIndex") ?? 1);
    const fileIndex =
      Number.isFinite(rawIndex) && rawIndex >= 1 ? Math.trunc(rawIndex) : 1;

    if (!(rawFile instanceof File) || rawFile.size <= 0) {
      return apiError(
        "Vui lòng chọn một tệp ảnh minh chứng hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const cleanMime = (rawFile.type || "").split(";")[0].trim().toLowerCase();
    const isAllowedImage = (
      MissionUploadConfig.ALLOWED_IMAGE_TYPES as readonly string[]
    ).includes(cleanMime);

    if (!isAllowedImage) {
      return apiError(
        "Chỉ hỗ trợ tải lên ảnh bài làm định dạng JPG, PNG hoặc WebP.",
        HttpStatus.BAD_REQUEST
      );
    }

    const [retentionConfig, validation] = await Promise.all([
      getDataRetentionConfig(),
      validateStudentMissionSubmissionServer(auth.session.userId, missionId),
    ]);

    if (!validation.success) {
      return apiError(validation.message, validation.status);
    }

    if (fileIndex > retentionConfig.max_upload_images) {
      return apiError(
        `Chỉ được tải lên tối đa ${retentionConfig.max_upload_images} ảnh minh chứng cho mỗi lần nộp.`,
        HttpStatus.BAD_REQUEST
      );
    }

    const maxBytes = retentionConfig.max_upload_file_size_mb * 1024 * 1024;
    if (rawFile.size > maxBytes) {
      return apiError(
        `Dung lượng ảnh vượt quá giới hạn ${retentionConfig.max_upload_file_size_mb}MB cho phép.`,
        HttpStatus.BAD_REQUEST
      );
    }

    const buffer = Buffer.from(await rawFile.arrayBuffer());
    const fileExtension = resolveFileExtension(cleanMime, rawFile.name);
    const key = buildSubmissionObjectKey({
      missionTitle: validation.context.missionTitle,
      studentName: validation.context.studentName,
      fileExtension,
      fileIndex,
      attemptNumber: validation.context.nextAttemptNumber,
    });

    const uploaded = await uploadFileToR2({
      key,
      body: buffer,
      contentType: cleanMime,
    });

    return apiSuccess(uploaded, "Tải ảnh minh chứng lên thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại POST /api/student/missions/[missionId]/upload-proof:",
      error.message
    );
    return apiError(
      error.message || "Không thể tải ảnh minh chứng lên máy chủ.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
