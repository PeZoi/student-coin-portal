"use client";

import { useState } from "react";
import {
  Archive,
  Loader2,
  SearchCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useSystemSettingsContext } from "../contexts/SystemSettingsContext";
import { useDataCleanup } from "../hooks/useDataCleanup";
import { SettingsSectionRow } from "./SettingsSectionRow";
import { SettingsToggleRow } from "./SettingsToggleRow";

interface NumericSettingInputProps {
  id: string;
  label: string;
  unit: string;
  value: number;
  disabled?: boolean;
  onCommit: (nextValue: number) => void;
}

/**
 * Input số cho phép xóa trắng để nhập lại, không ép min/max và cảnh báo khi blur lúc trống
 */
function NumericSettingInput({
  id,
  label,
  unit,
  value,
  disabled = false,
  onCommit,
}: NumericSettingInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState<string>(String(value));
  const [hasEmptyError, setHasEmptyError] = useState(false);

  const displayValue = isFocused
    ? draft
    : hasEmptyError
      ? ""
      : String(value);

  const handleFocus = () => {
    setIsFocused(true);
    setDraft(hasEmptyError ? "" : String(value));
  };

  const handleChange = (raw: string) => {
    setDraft(raw);
    const trimmed = raw.trim();
    if (trimmed !== "" && Number.isFinite(Number(trimmed))) {
      setHasEmptyError(false);
      onCommit(Number(trimmed));
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const trimmed = draft.trim();
    if (trimmed === "" || !Number.isFinite(Number(trimmed))) {
      setHasEmptyError(true);
      toast.warning(`Vui lòng nhập giá trị cho "${label}".`);
      return;
    }
    setHasEmptyError(false);
  };

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-slate-700 mb-1.5"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          disabled={disabled}
          value={displayValue}
          onFocus={handleFocus}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={handleBlur}
          className={cn(
            "w-full h-10 pl-3.5 pr-14 rounded-xl bg-white border text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 transition-all",
            hasEmptyError && !disabled
              ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
              : "border-slate-200 focus:border-[#0A62D6] focus:ring-[#0A62D6]/15"
          )}
        />
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400 pointer-events-none">
          {unit}
        </span>
      </div>
      {hasEmptyError && !disabled && (
        <p className="mt-1 text-[11px] font-medium text-rose-600">
          Vui lòng không để trống trường này.
        </p>
      )}
    </div>
  );
}

/**
 * Panel Quy định nộp bài & Lưu trữ tự động (đọc trực tiếp từ Context)
 */
export function SubmissionArchiveSettingsCard() {
  const { formState, updateSection } = useSystemSettingsContext();
  const value = formState.submissionArchive;
  const onChange = (next: typeof value) =>
    updateSection("submissionArchive", next);

  const {
    previewReport,
    isChecking,
    isCleaning,
    isConfirmingRun,
    setIsConfirmingRun,
    handleDryRunCheck,
    handleRunCleanupNow,
  } = useDataCleanup();

  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
          <Archive className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Quy định nộp bài &amp; Lưu trữ
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Thiết lập thời hạn cho phép nộp bù bài tập và lịch tự động dọn dẹp dữ liệu cũ.
          </p>
        </div>
      </div>

      <div className="px-6 py-4 divide-y divide-slate-100">
        <SettingsSectionRow
          title="Quy định nộp bài tập"
          description="Sau thời gian cho phép nộp bù, bài tập sẽ tự chuyển vào mục Lưu trữ và đóng nhận bài."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <NumericSettingInput
              id="late-grace-days"
              label="Thời gian nộp bù sau hạn"
              unit="ngày"
              value={value.lateSubmissionGraceDays}
              onCommit={(nextValue) =>
                onChange({ ...value, lateSubmissionGraceDays: nextValue })
              }
            />
            <NumericSettingInput
              id="max-upload-size"
              label="Dung lượng ảnh tối đa"
              unit="MB"
              value={value.maxUploadFileSizeMb}
              onCommit={(nextValue) =>
                onChange({ ...value, maxUploadFileSizeMb: nextValue })
              }
            />
            <NumericSettingInput
              id="max-upload-images"
              label="Số ảnh tối đa mỗi lần nộp"
              unit="ảnh"
              value={value.maxUploadImages}
              onCommit={(nextValue) =>
                onChange({ ...value, maxUploadImages: nextValue })
              }
            />
          </div>
        </SettingsSectionRow>

        <SettingsSectionRow
          title="Tự động dọn dẹp dữ liệu cũ"
          description="Chỉ xóa tệp ảnh bài làm và nhật ký quá hạn; điểm số, nhận xét và số dư xu luôn được giữ nguyên."
        >
          <SettingsToggleRow
            label="Bật lịch tự động dọn dẹp dữ liệu"
            description="Giúp tối ưu dung lượng lưu trữ và giữ hệ thống vận hành mượt mà."
            checked={value.autoPurgeOldMedia}
            onChange={(checked) =>
              onChange({ ...value, autoPurgeOldMedia: checked })
            }
          />

          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-3.5 transition-opacity ${
              !value.autoPurgeOldMedia ? "opacity-50 pointer-events-none" : ""
            }`}
          >
            <NumericSettingInput
              id="media-retention-days"
              label="Lưu ảnh bài làm đã duyệt"
              unit="ngày"
              disabled={!value.autoPurgeOldMedia}
              value={value.mediaRetentionDays}
              onCommit={(nextValue) =>
                onChange({ ...value, mediaRetentionDays: nextValue })
              }
            />
            <NumericSettingInput
              id="read-notifications-days"
              label="Lưu thông báo"
              unit="ngày"
              disabled={!value.autoPurgeOldMedia}
              value={value.readNotificationsDays}
              onCommit={(nextValue) =>
                onChange({ ...value, readNotificationsDays: nextValue })
              }
            />
            <NumericSettingInput
              id="auth-logs-days"
              label="Lưu nhật ký đăng nhập"
              unit="ngày"
              disabled={!value.autoPurgeOldMedia}
              value={value.authLogsDays}
              onCommit={(nextValue) =>
                onChange({ ...value, authLogsDays: nextValue })
              }
            />
            <NumericSettingInput
              id="audit-logs-days"
              label="Lưu nhật ký hoạt động hệ thống"
              unit="ngày"
              disabled={!value.autoPurgeOldMedia}
              value={value.auditLogsDays}
              onCommit={(nextValue) =>
                onChange({ ...value, auditLogsDays: nextValue })
              }
            />
            <NumericSettingInput
              id="ai-logs-days"
              label="Lưu nhật ký logs AI"
              unit="ngày"
              disabled={!value.autoPurgeOldMedia}
              value={value.aiLogsDays}
              onCommit={(nextValue) =>
                onChange({ ...value, aiLogsDays: nextValue })
              }
            />
          </div>

          {/* Công cụ kiểm tra dữ liệu quá hạn & dọn dẹp chủ động */}
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="text-xs text-slate-600">
                Kiểm tra hoặc dọn dữ liệu quá hạn thủ công theo cấu hình đang lưu.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isChecking || isCleaning}
                  onClick={handleDryRunCheck}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isChecking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0A62D6]" />
                  ) : (
                    <SearchCheck className="w-3.5 h-3.5 text-[#0A62D6]" />
                  )}
                  <span>Kiểm tra quá hạn</span>
                </button>

                {isConfirmingRun ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isCleaning}
                      onClick={handleRunCleanupNow}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isCleaning ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>Xác nhận xóa thật</span>
                    </button>
                    <button
                      type="button"
                      disabled={isCleaning}
                      onClick={() => setIsConfirmingRun(false)}
                      className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isChecking || isCleaning}
                    onClick={() => setIsConfirmingRun(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Dọn dẹp ngay</span>
                  </button>
                )}
              </div>
            </div>

            {previewReport && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                  <span>
                    {previewReport.dryRun
                      ? "Kết quả kiểm tra dữ liệu quá hạn (chưa xóa)"
                      : "Kết quả vừa dọn dẹp dữ liệu"}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    {previewReport.durationMs}ms
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-slate-500 block">Ảnh bài làm R2</span>
                    <strong className="text-[#0F172A] tabular-nums">
                      {previewReport.dryRun
                        ? `${previewReport.sections.media?.eligibleCount ?? 0} bài (${previewReport.sections.media?.extra?.r2FilesCount ?? 0} ảnh)`
                        : `${previewReport.sections.media?.affectedCount ?? 0} bài (${previewReport.sections.media?.extra?.deletedR2Files ?? 0} ảnh)`}
                    </strong>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-slate-500 block">Thông báo quá hạn</span>
                    <strong className="text-[#0F172A] tabular-nums">
                      {previewReport.dryRun
                        ? previewReport.sections.notifications?.eligibleCount ?? 0
                        : previewReport.sections.notifications?.affectedCount ?? 0}
                    </strong>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-slate-500 block">Log đăng nhập</span>
                    <strong className="text-[#0F172A] tabular-nums">
                      {previewReport.dryRun
                        ? previewReport.sections.auth_logs?.eligibleCount ?? 0
                        : previewReport.sections.auth_logs?.affectedCount ?? 0}
                    </strong>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-slate-500 block">Log hoạt động &amp; Cron</span>
                    <strong className="text-[#0F172A] tabular-nums">
                      {previewReport.dryRun
                        ? previewReport.sections.audit_logs?.eligibleCount ?? 0
                        : previewReport.sections.audit_logs?.affectedCount ?? 0}
                    </strong>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/80">
                    <span className="text-slate-500 block">Nội dung log AI</span>
                    <strong className="text-[#0F172A] tabular-nums">
                      {previewReport.dryRun
                        ? previewReport.sections.ai_logs?.eligibleCount ?? 0
                        : previewReport.sections.ai_logs?.affectedCount ?? 0}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        </SettingsSectionRow>
      </div>
    </section>
  );
}
