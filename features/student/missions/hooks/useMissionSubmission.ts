"use client";

import { useCallback, useRef, useState } from "react";
import { KeyedMutator } from "swr";
import { studentFeedback } from "@/features/student/feedback/stores/useStudentFeedbackStore";
import { DEMO_TOUR_MISSION_ID } from "@/features/student/onboarding/constants/mockTourData";
import { compressImageClient } from "@/lib/media/compressImage";
import { studentMissionService } from "../services/studentMissionService";
import {
  StudentMissionDetailPayload,
  StudentMissionItem,
  UploadFileProgress,
} from "../types";

export type SubmissionPhase = "idle" | "compressing" | "uploading" | "saving";

interface UseMissionSubmissionParams {
  mission?: StudentMissionItem;
  mutateDetail: KeyedMutator<StudentMissionDetailPayload>;
  invalidateListTabs: () => Promise<void>;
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
  mutateDetail,
  invalidateListTabs,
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
      studentFeedback.info({
        title: "Đây là bài mẫu thôi",
        message:
          "Khi nào cô giao bài thật, con chọn ảnh chụp bài làm rồi bấm Nộp bài ở đây nhé.",
      });
      return;
    }

    if (!mission.canSubmit && !mission.canResubmit) {
      studentFeedback.warning({
        title: "Chưa nộp bài được",
        message: "Bài tập này hiện không thể nộp hoặc sửa lại rồi con ơi.",
      });
      return;
    }

    if (files.length === 0) {
      studentFeedback.warning({
        title: "Con quên chọn ảnh rồi",
        message: "Con chọn ít nhất 1 ảnh chụp bài làm rồi bấm Nộp bài nhé.",
        onConfirm: () => {
          fileInputRef?.current?.click();
        },
        confirmLabel: "Chọn ảnh ngay",
      });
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

      await mutateDetail(result.detailPayload, false);
      void invalidateListTabs();

      uploadedUrlsCacheRef.current.clear();
      setFiles([]);
      setStudentNote("");
      setUploadProgress([]);
      setIsResubmittingMode(false);
      setCurrentFileNumber(0);

      studentFeedback.success({
        title: "Nộp bài xong rồi!",
        message:
          result.message ||
          "Cô đã nhận được bài làm của con rồi. Con đợi cô chấm điểm và cộng xu nhé.",
        confirmLabel: "Xong rồi",
      });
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

      studentFeedback.error({
        title: "Chưa nộp được bài",
        message:
          error.message || "Mạng đang hơi trục trặc. Con thử bấm Nộp bài lại nhé.",
      });
    } finally {
      setSubmissionPhase("idle");
    }
  }, [
    currentFileNumber,
    fileInputRef,
    files,
    invalidateListTabs,
    isSubmitting,
    mission,
    mutateDetail,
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
