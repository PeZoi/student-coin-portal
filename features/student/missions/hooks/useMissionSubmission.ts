"use client";

import { useCallback, useRef, useState } from "react";
import { KeyedMutator } from "swr";
import { toast } from "sonner";
import { DEMO_TOUR_MISSION_ID } from "@/features/student/onboarding/constants/mockTourData";
import { compressImageClient } from "@/lib/media/compressImage";
import { studentMissionService } from "../services/studentMissionService";
import {
  StudentMissionItem,
  StudentMissionsPayload,
  UploadFileProgress,
} from "../types";

export type SubmissionPhase = "idle" | "compressing" | "uploading" | "saving";

interface UseMissionSubmissionParams {
  mission?: StudentMissionItem;
  mutate: KeyedMutator<StudentMissionsPayload>;
  fileInputRef?: React.RefObject<HTMLInputElement | null>;
  onSubmittedSuccess?: (missionId: string) => void;
}

function getFileSignature(file: File): string {
  return `${file.name}__${file.size}__${file.lastModified}`;
}

/**
 * Micro-Hook dùng chung cho cả Desktop & Mobile:
 * Quản lý chọn ảnh, nén ảnh client, upload từng ảnh lên Cloudflare R2 kèm progress và nộp/nộp lại bài
 */
export function useMissionSubmission({
  mission,
  mutate,
  fileInputRef,
  onSubmittedSuccess,
}: UseMissionSubmissionParams) {
  const [files, setFiles] = useState<File[]>([]);
  const [studentNote, setStudentNote] = useState("");
  const [isResubmittingMode, setIsResubmittingMode] = useState(false);
  const [submissionPhase, setSubmissionPhase] =
    useState<SubmissionPhase>("idle");
  const [uploadProgress, setUploadProgress] = useState<UploadFileProgress[]>(
    []
  );
  const [currentFileNumber, setCurrentFileNumber] = useState(0);

  // Giữ cache URL các ảnh đã upload thành công trong trường hợp thử lại sau lỗi mạng
  const uploadedUrlsCacheRef = useRef<Map<string, string>>(new Map());

  const isSubmitting = submissionPhase !== "idle";

  const handleFilesChange = useCallback((nextFiles: File[]) => {
    setFiles(nextFiles);
    setUploadProgress((prev) =>
      nextFiles.map((file, idx) => {
        const existing = prev.find(
          (p) => p.fileName === file.name && p.stage === "done"
        );
        return (
          existing ?? {
            fileIndex: idx + 1,
            fileName: file.name,
            stage: "idle",
          }
        );
      })
    );
  }, []);

  const handleClearFiles = useCallback(() => {
    setFiles([]);
    setUploadProgress([]);
  }, []);

  const handleStartResubmit = useCallback(() => {
    setIsResubmittingMode(true);
    setFiles([]);
    setUploadProgress([]);
  }, []);

  const handleCancelResubmit = useCallback(() => {
    setIsResubmittingMode(false);
    setFiles([]);
    setUploadProgress([]);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!mission || isSubmitting) return;

    if (mission.id === DEMO_TOUR_MISSION_ID) {
      toast.info(
        "Đây là bài mẫu hướng dẫn! Khi cô giao bài thật, bé chọn ảnh bài làm rồi bấm Nộp bài nhé!"
      );
      return;
    }

    if (!mission.canSubmit && !mission.canResubmit) {
      toast.error("Bài tập này hiện không thể nộp hoặc chỉnh sửa.");
      return;
    }

    if (files.length === 0) {
      toast.warning("Vui lòng chọn ít nhất một ảnh chụp bài làm trước khi nộp nhé!");
      fileInputRef?.current?.click();
      return;
    }

    const initialList: UploadFileProgress[] = files.map((file, idx) => {
      const cachedUrl = uploadedUrlsCacheRef.current.get(
        getFileSignature(file)
      );
      return {
        fileIndex: idx + 1,
        fileName: file.name,
        stage: cachedUrl ? "done" : "idle",
        uploadedUrl: cachedUrl,
      };
    });
    setUploadProgress(initialList);

    const finalProofUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const sig = getFileSignature(file);
        const cachedUrl = uploadedUrlsCacheRef.current.get(sig);

        setCurrentFileNumber(i + 1);

        if (cachedUrl) {
          finalProofUrls.push(cachedUrl);
          continue;
        }

        // Bước 1: Nén ảnh nhẹ giữ nét chữ trước khi gửi lên server
        setSubmissionPhase("compressing");
        setUploadProgress((prev) =>
          prev.map((item, idx) =>
            idx === i
              ? { ...item, stage: "compressing", errorMessage: undefined }
              : item
          )
        );

        let fileToUpload = file;
        if (file.type.startsWith("image/")) {
          const { compressedFile } = await compressImageClient(file, {
            maxWidth: 1600,
            maxHeight: 1600,
            quality: 0.8,
            maxSizeMB: 1.0,
            fileType: "image/webp",
          });
          fileToUpload = compressedFile;
        }

        // Bước 2: Upload từng ảnh lên Cloudflare R2
        setSubmissionPhase("uploading");
        setUploadProgress((prev) =>
          prev.map((item, idx) =>
            idx === i ? { ...item, stage: "uploading" } : item
          )
        );

        const uploaded = await studentMissionService.uploadProofImage(
          mission.id,
          fileToUpload,
          i + 1
        );

        uploadedUrlsCacheRef.current.set(sig, uploaded.url);
        finalProofUrls.push(uploaded.url);

        setUploadProgress((prev) =>
          prev.map((item, idx) =>
            idx === i
              ? { ...item, stage: "done", uploadedUrl: uploaded.url }
              : item
          )
        );
      }

      // Bước 3: Lưu bản nộp bài vào DB (kèm hủy bài pending cũ nếu nộp lại)
      setSubmissionPhase("saving");
      const result = await studentMissionService.submitMission(
        mission.id,
        finalProofUrls,
        studentNote
      );

      await mutate(result.payload, false);

      uploadedUrlsCacheRef.current.clear();
      setFiles([]);
      setStudentNote("");
      setUploadProgress([]);
      setIsResubmittingMode(false);
      setCurrentFileNumber(0);

      toast.success(result.message);
      onSubmittedSuccess?.(mission.id);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      const failingIndex = Math.max(0, currentFileNumber - 1);

      setUploadProgress((prev) =>
        prev.map((item, idx) =>
          idx === failingIndex && item.stage !== "done"
            ? { ...item, stage: "error", errorMessage: error.message }
            : item
        )
      );

      toast.error(error.message || "Không thể nộp bài tập. Vui lòng thử lại!");
    } finally {
      setSubmissionPhase("idle");
    }
  }, [
    currentFileNumber,
    fileInputRef,
    files,
    isSubmitting,
    mission,
    mutate,
    onSubmittedSuccess,
    studentNote,
  ]);

  return {
    files,
    setFiles: handleFilesChange,
    clearFiles: handleClearFiles,
    studentNote,
    setStudentNote,
    isResubmittingMode,
    handleStartResubmit,
    handleCancelResubmit,
    submissionPhase,
    isSubmitting,
    uploadProgress,
    currentFileNumber,
    totalFilesCount: files.length,
    handleSubmit,
  };
}
