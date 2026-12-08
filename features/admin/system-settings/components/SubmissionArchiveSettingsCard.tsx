"use client";

import { useState } from "react";
import { Archive } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useSystemSettingsContext } from "../contexts/SystemSettingsContext";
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
          description="Chỉ xóa tệp ảnh bài làm đã chấm và nhật ký quá hạn; điểm số, nhận xét và số dư xu luôn được giữ nguyên."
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
              label="Lưu thông báo đã đọc"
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
        </SettingsSectionRow>
      </div>
    </section>
  );
}
