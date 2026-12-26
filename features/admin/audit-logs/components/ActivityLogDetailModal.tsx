"use client";

import { ArrowRight, Clock, FileDiff, Globe, MapPin, User } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import {
  ACTIVITY_SCOPE_BADGE_STYLES,
  ACTIVITY_SCOPE_LABELS,
  DEVICE_LABELS,
  ROLE_LABELS,
} from "../constants";
import { ActivityLogItem } from "../types";
import { renderDeviceIcon } from "./DeviceLocationCell";

interface ActivityLogDetailModalProps {
  item: ActivityLogItem | null;
  onClose: () => void;
}

const FIELD_LABELS: Record<string, string> = {
  full_name: "Họ và tên",
  username: "Tên đăng nhập",
  email: "Email",
  phone_zalo: "Số điện thoại Zalo",
  class_id: "Mã lớp học",
  class_name: "Tên lớp học",
  new_class_id: "Lớp mới",
  initial_coins: "Xu khởi tạo",
  current_coins: "Xu hiện tại",
  free_spins: "Lượt quay miễn phí",
  role: "Vai trò",
  is_active: "Trạng thái hoạt động",
  is_deleted: "Đã chuyển thùng rác",
  failed_login_attempts: "Số lần nhập sai",
  locked_until: "Khóa đến",
  status: "Trạng thái",
  refunded_coins: "Xu hoàn lại",
  reason: "Lý do",
  approved_count: "Số đơn đã duyệt",
  approved_ids: "Danh sách mã đơn",
  reset_progress: "Làm mới tiến độ & xu",
  student_count: "Số lượng học sinh",
  teacher_ids: "Danh sách giáo viên",
  class_ids: "Danh sách lớp",
  action: "Hành động",
  count: "Số lượng tác động",
  reportName: "Tên báo cáo",
  emails: "Danh sách email nhận",
  classIds: "Danh sách lớp tổng hợp",
  section: "Loại báo cáo",
  frequency: "Tần suất gửi",
  daysOfWeek: "Các thứ gửi trong tuần",
  daysOfMonth: "Các ngày gửi trong tháng",
  includeLastDayOfMonth: "Gửi ngày cuối tháng",
  sendHour: "Giờ gửi",
  enabled: "Trạng thái bật/tắt",
  scope: "Phạm vi dọn dẹp",
  totalAffected: "Số mục đã xóa",
  totalFailed: "Số mục lỗi",
  updated_sections: "Nhóm cài đặt đã lưu",
  monthLabel: "Kỳ bảng xếp hạng",
  closedClassesCount: "Số lớp đã chốt",
  totalAwardedCoins: "Tổng xu thưởng",
  totalRewardedStudents: "Số học sinh nhận thưởng",
  updated_count: "Số ô cập nhật",
  deleted_count: "Số ô đã ẩn",
  slots: "Danh sách ô vòng quay",
};

function formatObjectSummary(obj: Record<string, unknown>): string {
  // Định dạng dễ đọc cho snapshot ô vòng quay may mắn (tương thích ngược cả bản ghi cũ đã lưu)
  if (
    typeof obj.label === "string" &&
    typeof obj.probability_weight === "number"
  ) {
    const order =
      typeof obj.slot_order === "number" ? `#${obj.slot_order} ` : "";
    const status = obj.is_active === false ? " (ẩn)" : "";
    return `${order}${obj.label} — ${obj.probability_weight}%${status}`;
  }
  try {
    return JSON.stringify(obj);
  } catch {
    return String(obj);
  }
}

function formatSnapshotValue(value: unknown, fieldKey?: string): string {
  if (value === undefined || value === null) return "—";
  if (typeof value === "boolean") return value ? "Có / Bật" : "Không / Tắt";
  if (typeof value === "number") return value.toLocaleString("vi-VN");
  if (typeof value === "string") return value.trim() ? value : "—";
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const formattedItems = value.map((item) => {
      if (item !== null && typeof item === "object" && !Array.isArray(item)) {
        return formatObjectSummary(item as Record<string, unknown>);
      }
      return formatSnapshotValue(item);
    });
    const hasObjectItem = value.some(
      (item) => item !== null && typeof item === "object" && !Array.isArray(item)
    );
    return hasObjectItem || fieldKey === "slots"
      ? formattedItems.join("\n")
      : formattedItems.join(", ");
  }
  if (typeof value === "object") {
    return formatObjectSummary(value as Record<string, unknown>);
  }
  return String(value);
}

export function ActivityLogDetailModal({
  item,
  onClose,
}: ActivityLogDetailModalProps) {
  if (!item) return null;

  const oldEntries = item.oldValues ?? {};
  const newEntries = item.newValues ?? {};
  const diffKeys = Array.from(
    new Set([...Object.keys(oldEntries), ...Object.keys(newEntries)])
  );

  return (
    <Modal isOpen={Boolean(item)} onClose={onClose} maxWidth="2xl">
      <ModalHeader
        title={`Chi tiết thao tác: ${item.actionLabel}`}
        description={`Ghi nhận lúc ${item.timestamp} (${item.relativeTime})`}
        icon={<FileDiff className="w-5 h-5" />}
        onClose={onClose}
      />

      <ModalBody className="space-y-4">
        {/* Thông tin chung */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#0A62D6]" />
              <span>Người thực hiện &amp; Phạm vi</span>
            </div>
            <p className="text-sm font-bold text-[#0F172A]">
              {item.actorName}{" "}
              <span className="text-xs font-semibold text-slate-500">
                ({ROLE_LABELS[item.actorRole]})
              </span>
            </p>
            <div>
              <span
                className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border",
                  ACTIVITY_SCOPE_BADGE_STYLES[item.scope]
                )}
              >
                {ACTIVITY_SCOPE_LABELS[item.scope]}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 min-w-0">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#0A62D6]" />
              <span>Thiết bị, IP &amp; Vị trí</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-700">
              {renderDeviceIcon(item.deviceType)}
              <span>
                {item.deviceType ? DEVICE_LABELS[item.deviceType] : "Hệ thống"}
              </span>
              {item.ipAddress && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                    {item.ipAddress}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-[#64748B]">
              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{item.location}</span>
            </div>
            {item.userAgent && (
              <p
                className="text-[10px] font-mono text-slate-400 truncate"
                title={item.userAgent}
              >
                {item.userAgent}
              </p>
            )}
          </div>
        </div>

        {/* Mô tả chi tiết */}
        <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/70 space-y-1">
          <div className="text-[11px] font-bold text-[#0A62D6] uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>Nội dung thao tác</span>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#0F172A] leading-relaxed">
            {item.description}
          </p>
          {item.entityId && (
            <p className="text-[11px] text-slate-500 font-mono">
              Đối tượng: {item.entityType} · ID: {item.entityId}
            </p>
          )}
        </div>

        {/* Bảng so sánh Trước -> Sau */}
        <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Dữ liệu thay đổi (Trước → Sau)
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              {diffKeys.length} trường
            </span>
          </div>

          {diffKeys.length === 0 ? (
            <div className="py-8 px-4 text-center text-xs text-slate-500">
              Thao tác này không lưu snapshot giá trị chi tiết trước/sau.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[13px] font-bold text-slate-600">
                    <th className="py-3 px-4 w-[28%]">Trường dữ liệu</th>
                    <th className="py-3 px-4 w-[34%]">Giá trị trước</th>
                    <th className="py-3 px-2 w-[4%]" />
                    <th className="py-3 px-4 w-[34%]">Giá trị sau</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {diffKeys.map((key) => {
                    const hasOld = Object.prototype.hasOwnProperty.call(
                      oldEntries,
                      key
                    );
                    const hasNew = Object.prototype.hasOwnProperty.call(
                      newEntries,
                      key
                    );
                    const oldText = hasOld
                      ? formatSnapshotValue(oldEntries[key], key)
                      : "—";
                    const newText = hasNew
                      ? formatSnapshotValue(newEntries[key], key)
                      : "—";
                    const isChanged = hasOld && hasNew && oldText !== newText;

                    return (
                      <tr
                        key={key}
                        className={cn(
                          isChanged ? "bg-amber-50/40" : "bg-white"
                        )}
                      >
                        <td className="py-2.5 px-3.5 font-bold text-slate-700 align-top">
                          <div>{FIELD_LABELS[key] ?? key}</div>
                          {FIELD_LABELS[key] && (
                            <div className="text-[10px] font-mono font-normal text-slate-400">
                              {key}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-600 break-words align-top">
                          <span
                            className={cn(
                              "inline-block rounded-md px-2 py-0.5 whitespace-pre-line",
                              hasOld && isChanged
                                ? "bg-rose-50 text-rose-700 line-through"
                                : "bg-slate-100 text-slate-700"
                            )}
                          >
                            {oldText}
                          </span>
                        </td>
                        <td className="py-2.5 px-1 text-center text-slate-400 align-top">
                          <ArrowRight className="w-3.5 h-3.5 inline-block mt-0.5" />
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-800 font-semibold break-words align-top">
                          <span
                            className={cn(
                              "inline-block rounded-md px-2 py-0.5 whitespace-pre-line",
                              hasNew
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            )}
                          >
                            {newText}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </ModalBody>

      <ModalFooter>
        <button
          type="button"
          onClick={onClose}
          className="h-9.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
        >
          Đóng
        </button>
      </ModalFooter>
    </Modal>
  );
}
