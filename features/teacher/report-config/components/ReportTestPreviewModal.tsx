"use client";

import { CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { DEFAULT_REPORT_EMAIL_SETTINGS } from "@/features/admin/system-settings/constants";
import { formatDate } from "@/lib/date";
import {
  describeReportSchedule,
  REPORT_CONTENT_SECTIONS,
} from "../constants";
import { useReportConfigContext } from "../contexts/ReportConfigContext";

export function ReportTestPreviewModal() {
  const {
    testingRule,
    classMap,
    emailPreviewMeta,
    isSendingTest,
    handleCloseTest,
    handleSendTestEmail,
  } = useReportConfigContext();

  if (!testingRule) return null;

  const selectedClasses = testingRule.classIds
    .map((id) => classMap.get(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const totalStudents = selectedClasses.reduce(
    (sum, c) => sum + c.student_count,
    0
  );

  const brandName =
    emailPreviewMeta?.brandName?.trim() ||
    DEFAULT_REPORT_EMAIL_SETTINGS.brandName;
  const subjectTemplate =
    emailPreviewMeta?.subjectTemplates?.[testingRule.section] ||
    DEFAULT_REPORT_EMAIL_SETTINGS.templates[testingRule.section].subjectTemplate;
  const previewSubject = subjectTemplate
    .replace(/\{\{\s*brandName\s*\}\}/g, brandName)
    .replace(/\{\{\s*reportName\s*\}\}/g, `[TEST] ${testingRule.reportName}`)
    .replace(/\{\{\s*date\s*\}\}/g, formatDate(new Date(), "dd/MM/yyyy"))
    .replace(/\{\{\s*classCount\s*\}\}/g, String(selectedClasses.length));

  return (
    <Modal
      isOpen={Boolean(testingRule)}
      onClose={handleCloseTest}
      maxWidth="2xl"
      disabled={isSendingTest}
    >
      <ModalHeader
        title="Xem trước & Test gửi Email báo cáo"
        description={`${testingRule.reportName} · ${testingRule.emails.length} email nhận`}
        icon={<Mail className="w-5 h-5" />}
        onClose={handleCloseTest}
        disabled={isSendingTest}
      />

      <ModalBody className="space-y-4">
        {/* Bản xem trước Email HTML */}
        <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
          <div className="px-4 py-3 bg-white border-b border-slate-200 space-y-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-400">Tới ({testingRule.emails.length}):</span>
              {testingRule.emails.map((em) => (
                <span
                  key={em}
                  className="px-2 py-0.5 rounded-md bg-blue-50 text-[#0A62D6] border border-blue-200/70 text-[11px] font-semibold"
                >
                  {em}
                </span>
              ))}
            </div>
            <div>
              <span className="text-slate-400">Tiêu đề:</span>{" "}
              <strong className="text-[#0F172A]">{previewSubject}</strong>
            </div>
            <div>
              <span className="text-slate-400">Lịch dự kiến:</span>{" "}
              <span className="font-semibold text-[#0A62D6]">
                {describeReportSchedule(testingRule)}
              </span>
            </div>
          </div>

          <div className="p-4 space-y-3 text-xs text-slate-700">
            <p>
              Hệ thống sẽ tổng hợp <strong>dữ liệu thật hiện tại</strong> của{" "}
              <strong>{selectedClasses.length} lớp</strong> ({totalStudents} học
              sinh), tạo Email HTML kèm tệp Excel (nếu đang bật trong Cài đặt
              mẫu báo cáo) và gửi thử tới danh sách email trên qua Gmail SMTP.
            </p>

            <div className="flex flex-wrap gap-1.5">
              {selectedClasses.map((cls) => (
                <span
                  key={cls.id}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#0F172A]"
                >
                  {cls.class_name} ({cls.student_count} HS)
                </span>
              ))}
            </div>

            <div className="space-y-2 pt-1">
              {(() => {
                const meta = REPORT_CONTENT_SECTIONS.find(
                  (s) => s.id === testingRule.section
                );
                if (!meta) return null;
                return (
                  <div className="p-3 rounded-xl bg-white border border-slate-200/80 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-[#0F172A]">
                        {meta.label}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {meta.description}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </ModalBody>

      <ModalFooter>
        <button
          type="button"
          disabled={isSendingTest}
          onClick={handleCloseTest}
          className="h-9.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
        >
          Đóng
        </button>
        <button
          type="button"
          disabled={isSendingTest}
          onClick={handleSendTestEmail}
          className="inline-flex items-center gap-1.5 h-9.5 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#084EB0] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
        >
          {isSendingTest ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>{isSendingTest ? "Đang gửi email thật..." : "Gửi email test ngay"}</span>
        </button>
      </ModalFooter>
    </Modal>
  );
}
