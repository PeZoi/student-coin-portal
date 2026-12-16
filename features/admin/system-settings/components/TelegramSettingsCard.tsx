"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Send,
  Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSystemSettingsContext } from "../contexts/SystemSettingsContext";
import { SettingsSectionRow } from "./SettingsSectionRow";
import { SettingsToggleRow } from "./SettingsToggleRow";

/**
 * Panel Cấu hình phạm vi & chống spam thông báo Telegram
 * - Bot Token, Chat ID / Channel ID & Topic ID được quản lý an toàn trong `.env`
 */
export function TelegramSettingsCard() {
  const {
    formState,
    telegramEnvStatus,
    isTestingTelegram,
    updateSection,
    handleTestTelegramConnection,
  } = useSystemSettingsContext();

  const value = formState.telegram;
  const onChange = (next: typeof value) => updateSection("telegram", next);
  const isActive = value.enabled && telegramEnvStatus.isConfigured;

  return (
    <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 border border-sky-200/80 flex items-center justify-center shrink-0">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-[#0F172A]">
                Thông báo &amp; Cảnh báo Telegram
              </h2>
              <span
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border",
                  isActive
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-500 border-slate-200"
                )}
              >
                <span
                  className={cn(
                    "w-1.5 h-1.5 rounded-full",
                    isActive ? "bg-emerald-500" : "bg-slate-400"
                  )}
                />
                <span>{isActive ? "Đang hoạt động" : "Đang tắt"}</span>
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Bật/tắt từng loại cảnh báo đẩy sang Telegram (Bot Token &amp; Chat/Channel ID đọc trực tiếp từ biến môi trường <code>.env</code>).
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isTestingTelegram || !telegramEnvStatus.isConfigured}
          onClick={handleTestTelegramConnection}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#EAF2FF] hover:bg-blue-100 text-[#0A62D6] border border-blue-200/80 text-xs font-bold transition-colors cursor-pointer active:scale-98 self-start sm:self-auto shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isTestingTelegram ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>{isTestingTelegram ? "Đang gửi thử..." : "Gửi tin nhắn thử"}</span>
        </button>
      </div>

      <div className="px-6 py-4 divide-y divide-slate-100">
        {/* 1. Trạng thái kết nối .env & Công tắc tổng */}
        <SettingsSectionRow
          title="Kết nối từ biến môi trường (.env)"
          description="Bot Token và Chat ID / Channel ID được đặt trực tiếp trong .env để bảo mật tối đa và vẫn gửi được cảnh báo kể cả khi CSDL gặp sự cố."
        >

          <SettingsToggleRow
            label="Kích hoạt gửi thông báo qua Telegram"
            description="Tắt công tắc này nếu bạn muốn tạm dừng toàn bộ cảnh báo Telegram ngay lập tức mà không cần sửa .env."
            checked={value.enabled}
            onChange={(next) => onChange({ ...value, enabled: next })}
          />
        </SettingsSectionRow>

        {/* 2. Phạm vi sự kiện cảnh báo */}
        <SettingsSectionRow
          title="Sự kiện gửi cảnh báo"
          description="Bật/tắt độc lập từng nhóm sự kiện để theo dõi sát lỗi máy chủ & Cronjob mà không bị làm phiền."
        >
          <SettingsToggleRow
            label="Lỗi hệ thống API (HTTP 5xx & Crash server)"
            description="Tự động báo ngay khi bất kỳ API nào trả lỗi 500/502/503/504 hoặc server phát sinh ngoại lệ, kèm Endpoint, nguyên nhân gốc và vị trí file/dòng code."
            checked={value.notifyApi500}
            onChange={(next) => onChange({ ...value, notifyApi500: next })}
          />

          <SettingsToggleRow
            label="Sự cố Cronjob (Thất bại / Lỗi một phần)"
            description="Cảnh báo ngay khi 1 trong 5 Cronjob (Dọn dữ liệu, Dọn log AI, Chấm lại AI, Chốt BXH, Gửi email báo cáo) gặp lỗi."
            checked={value.notifyCronErrors}
            onChange={(next) => onChange({ ...value, notifyCronErrors: next })}
          />

          <SettingsToggleRow
            label="Hoàn tất Cronjob (Có xử lý dữ liệu)"
            description="Gửi báo cáo ngắn khi Cronjob chạy thành công và có bản ghi được xử lý (tự bỏ qua các lượt kiểm tra rỗng)."
            checked={value.notifyCronSuccess}
            onChange={(next) => onChange({ ...value, notifyCronSuccess: next })}
          />

          <SettingsToggleRow
            label="Trợ lý AI chấm bài lỗi hết lượt tự động"
            description="Cảnh báo khi bài nộp của học sinh bị AI chấm lỗi liên tiếp hết lượt retry để giáo viên kịp thời chấm tay."
            checked={value.notifyAiGradingFailed}
            onChange={(next) =>
              onChange({ ...value, notifyAiGradingFailed: next })
            }
          />

          <SettingsToggleRow
            label="Sự kiện vận hành: Đổi quà mới & Chốt BXH tháng"
            description="Nhận thông báo khi học sinh gửi yêu cầu đổi quà Heo Đất mới hoặc khi hệ thống hoàn tất chốt sổ Bảng xếp hạng tháng."
            checked={value.notifyBusinessEvents}
            onChange={(next) =>
              onChange({ ...value, notifyBusinessEvents: next })
            }
          />
        </SettingsSectionRow>

        {/* 3. Chống spam & Tùy chọn gửi tin */}
        <SettingsSectionRow
          title="Chống spam & Môi trường gửi"
          description="Giới hạn tần suất gửi lỗi trùng lặp trên cùng endpoint và tách biệt môi trường phát triển cục bộ."
        >
          <div className="max-w-xs">
            <label
              htmlFor="telegram-error-cooldown"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Thời gian gom lỗi API 500 trùng lặp
            </label>
            <div className="relative">
              <Timer className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="telegram-error-cooldown"
                type="number"
                min={10}
                max={3600}
                step={10}
                value={value.errorCooldownSeconds}
                onChange={(e) =>
                  onChange({
                    ...value,
                    errorCooldownSeconds: Math.min(
                      3600,
                      Math.max(10, Number(e.target.value) || 60)
                    ),
                  })
                }
                className="w-full h-10 pl-9 pr-14 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400 pointer-events-none">
                giây
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Cùng 1 lỗi trên cùng endpoint chỉ gửi 1 tin trong khoảng thời gian này (từ 10 đến 3.600 giây).
            </p>
          </div>

          <SettingsToggleRow
            label="Gửi tin nhắn im lặng (Silent Notification)"
            description="Tin nhắn vẫn đến Telegram bình thường nhưng không phát âm thanh/rung trên điện thoại."
            checked={value.disableNotification}
            onChange={(next) =>
              onChange({ ...value, disableNotification: next })
            }
          />

          <SettingsToggleRow
            label="Bỏ qua cảnh báo lỗi API 500 ở môi trường Local Dev"
            description="Khuyên bật để tránh gửi nhầm lỗi lúc lập trình trên máy cá nhân lên kênh vận hành (nút Gửi tin nhắn thử vẫn luôn chạy được)."
            checked={value.ignoreDevApiErrors}
            onChange={(next) =>
              onChange({ ...value, ignoreDevApiErrors: next })
            }
          />
        </SettingsSectionRow>
      </div>
    </section>
  );
}
