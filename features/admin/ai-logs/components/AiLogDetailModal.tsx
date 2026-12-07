"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  Copy,
  ExternalLink,
  FileCode2,
  Image as ImageIcon,
  Loader2,
  Terminal,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";
import { AppRoutes } from "@/constants/routes";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { AI_LOG_STATUS_META, AI_LOG_TRIGGER_SOURCE_META } from "../constants";
import { useAiLogsContext } from "../contexts/AiLogsContext";
import { AiLogDetailItem } from "../types";

type DetailTab = "prompt" | "response" | "images";

function formatResponseBlock(detail: AiLogDetailItem): string {
  if (detail.parsedResponse) {
    return JSON.stringify(detail.parsedResponse, null, 2);
  }
  return detail.rawResponseText || "(Không có dữ liệu phản hồi từ AI)";
}

function AiLogDetailModalBody({
  detail,
}: {
  detail: AiLogDetailItem;
}) {
  const [activeTab, setActiveTab] = useState<DetailTab>("prompt");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const statusMeta = AI_LOG_STATUS_META[detail.status];
  const sourceMeta = AI_LOG_TRIGGER_SOURCE_META[detail.triggerSource];
  const responseText = formatResponseBlock(detail);

  const handleCopy = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      toast.error("Không thể sao chép vào bộ nhớ tạm.");
    }
  };

  return (
    <div className="space-y-4">
      {/* Tóm tắt thông số lượt gọi */}
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <span className="text-[11px] text-slate-500 block">Trạng thái</span>
          <span
            className={cn(
              "mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-bold",
              statusMeta.badgeClass
            )}
          >
            <span className={cn("w-1.5 h-1.5 rounded-full", statusMeta.dotClass)} />
            <span>{statusMeta.label}</span>
          </span>
        </div>

        <div>
          <span className="text-[11px] text-slate-500 block">Nguồn &amp; Người chạy</span>
          <span className="mt-1 inline-block font-bold text-[#0F172A]">
            {sourceMeta.label}
          </span>
          {detail.triggeredByName && (
            <span className="block text-[11px] text-slate-500 truncate">
              {detail.triggeredByName}
            </span>
          )}
        </div>

        <div>
          <span className="text-[11px] text-slate-500 block">Model &amp; Tham số</span>
          <code className="mt-1 inline-block text-xs font-mono font-bold text-indigo-700">
            {detail.modelName}
          </code>
          <span className="block text-[11px] text-slate-500 tabular-nums">
            temp={detail.temperature ?? "--"} · max={detail.maxTokens ?? "--"}
          </span>
        </div>

        <div>
          <span className="text-[11px] text-slate-500 block">Token &amp; Tốc độ</span>
          <span className="mt-1 inline-block font-bold text-amber-700 tabular-nums">
            {detail.totalTokens !== null
              ? `${detail.totalTokens.toLocaleString("vi-VN")} tok`
              : "--"}
          </span>
          <span className="block text-[11px] text-slate-500 tabular-nums">
            {(detail.durationMs / 1000).toFixed(1)}s · HTTP{" "}
            {detail.httpStatus ?? "--"}
          </span>
        </div>
      </div>

      {detail.isPayloadPurged && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-snug">
            Nội dung Prompt và phản hồi thô của bản ghi cũ này đã được dọn tự động để tiết kiệm dung lượng lưu trữ; các số liệu thống kê KPI vẫn được giữ nguyên.
          </p>
        </div>
      )}

      {detail.errorMessage && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="font-bold">Thông báo lỗi / lý do:</p>
            <p className="mt-0.5 break-words">{detail.errorMessage}</p>
          </div>
        </div>
      )}

      {/* Tabs nội dung */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("prompt")}
          className={cn(
            "px-3.5 py-2 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer",
            activeTab === "prompt"
              ? "border-[#0A62D6] text-[#0A62D6]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>Prompt đã gửi</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("response")}
          className={cn(
            "px-3.5 py-2 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer",
            activeTab === "response"
              ? "border-[#0A62D6] text-[#0A62D6]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <FileCode2 className="w-3.5 h-3.5" />
          <span>Phản hồi AI</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("images")}
          className={cn(
            "px-3.5 py-2 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer",
            activeTab === "images"
              ? "border-[#0A62D6] text-[#0A62D6]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Ảnh bài làm ({detail.proofImageUrls.length})</span>
        </button>
      </div>

      {/* Nội dung Tab Prompt */}
      {activeTab === "prompt" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>
              Template:{" "}
              <strong className="text-slate-700">
                {detail.templateName || "Mặc định hệ thống"}
              </strong>{" "}
              · Prompt tokens:{" "}
              <strong className="text-slate-700 tabular-nums">
                {detail.promptTokens?.toLocaleString("vi-VN") ?? "--"}
              </strong>
            </span>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  detail.promptSent,
                  "Đã sao chép toàn bộ Prompt đã gửi!"
                )
              }
              className="inline-flex items-center gap-1 font-bold text-[#0A62D6] hover:underline cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Sao chép Prompt</span>
            </button>
          </div>

          <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed whitespace-pre-wrap break-words max-h-[380px] overflow-y-auto teacher-scrollbar">
            {detail.promptSent}
          </pre>
        </div>
      )}

      {/* Nội dung Tab Response */}
      {activeTab === "response" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>
              Output tokens:{" "}
              <strong className="text-slate-700 tabular-nums">
                {detail.completionTokens?.toLocaleString("vi-VN") ?? "--"}
              </strong>{" "}
              {detail.aiScore !== null && `· Điểm AI: ${detail.aiScore}/10`}
            </span>
            <button
              type="button"
              onClick={() =>
                handleCopy(responseText, "Đã sao chép phản hồi của AI!")
              }
              className="inline-flex items-center gap-1 font-bold text-[#0A62D6] hover:underline cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Sao chép Response</span>
            </button>
          </div>

          <pre className="p-3.5 rounded-xl bg-slate-950 text-emerald-200 text-xs font-mono leading-relaxed whitespace-pre-wrap break-words max-h-[380px] overflow-y-auto teacher-scrollbar">
            {responseText}
          </pre>
        </div>
      )}

      {/* Nội dung Tab Ảnh đối chiếu */}
      {activeTab === "images" && (
        <div>
          {detail.proofImageUrls.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              Không có URL ảnh nào được ghi nhận cho lượt chấm này.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {detail.proofImageUrls.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="relative aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group cursor-zoom-in shadow-2xs"
                >
                  <Image
                    src={url}
                    alt={`Ảnh đối chiếu ${idx + 1}`}
                    fill
                    sizes="180px"
                    unoptimized
                    className="object-cover group-hover:scale-105 transition-transform"
                  />
                  <span className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center">
                    <ZoomIn className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}

          <ImageLightbox
            images={detail.proofImageUrls.map((src, idx) => ({
              src,
              alt: `Bài làm của ${detail.studentName} - Trang ${idx + 1}`,
            }))}
            initialIndex={lightboxIndex}
            onClose={() => setLightboxIndex(null)}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Modal soi chi tiết Prompt đã gửi, Response AI & Ảnh đối chiếu (Lazy-loaded qua SWR)
 */
export function AiLogDetailModal() {
  const {
    selectedLogId,
    setSelectedLogId,
    selectedLogDetail,
    isDetailLoading,
    isDetailError,
  } = useAiLogsContext();

  const isOpen = Boolean(selectedLogId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setSelectedLogId(null)}
      maxWidth="3xl"
    >
      <ModalHeader
        icon={<Bot className="w-5 h-5 text-[#0A62D6]" />}
        title={
          selectedLogDetail
            ? `Chi tiết lượt chấm AI · ${selectedLogDetail.studentName}`
            : "Chi tiết lượt gọi AI"
        }
        description={
          selectedLogDetail
            ? `${selectedLogDetail.missionTitle} (${selectedLogDetail.timestamp})`
            : "Đang tải Prompt và phản hồi chi tiết..."
        }
        onClose={() => setSelectedLogId(null)}
      />

      <ModalBody>
        {isDetailLoading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-6 h-6 text-[#0A62D6] animate-spin" />
            <span>Đang tải chi tiết Prompt &amp; Response...</span>
          </div>
        ) : isDetailError || !selectedLogDetail ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-bold text-rose-700">
              Không thể tải chi tiết bản ghi nhật ký này.
            </p>
            <p className="text-xs text-slate-500">
              Vui lòng thử đóng hộp thoại và mở lại.
            </p>
          </div>
        ) : (
          <AiLogDetailModalBody
            key={selectedLogDetail.id}
            detail={selectedLogDetail}
          />
        )}
      </ModalBody>

      <ModalFooter>
        {selectedLogDetail?.missionId && selectedLogDetail?.studentId && (
          <Link
            href={AppRoutes.TEACHER.STUDENT_GRADING(
              selectedLogDetail.missionId,
              selectedLogDetail.studentId
            )}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFE] text-[#0A62D6] text-xs font-bold transition-colors"
          >
            <span>Mở bài trong Studio</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}

        <button
          type="button"
          onClick={() => setSelectedLogId(null)}
          className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-slate-700 transition-colors cursor-pointer"
        >
          Đóng
        </button>
      </ModalFooter>
    </Modal>
  );
}
