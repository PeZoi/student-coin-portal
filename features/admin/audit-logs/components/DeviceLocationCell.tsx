"use client";

import { Laptop, MapPin, MonitorCog, Smartphone, Tablet } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { DEVICE_LABELS } from "../constants";
import { LogDeviceType } from "../types";

interface DeviceLocationCellProps {
  deviceType: LogDeviceType | null;
  ipAddress: string | null;
  location: string;
  userAgent?: string | null;
  align?: "left" | "right";
}

export function renderDeviceIcon(deviceType: LogDeviceType | null) {
  if (deviceType === "mobile") {
    return <Smartphone className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
  }
  if (deviceType === "tablet") {
    return <Tablet className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
  }
  if (deviceType === "desktop") {
    return <Laptop className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
  }
  return <MonitorCog className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
}

/**
 * Ô hiển thị gọn gàng Thiết bị, Địa chỉ IP và Vị trí dùng chung cho các bảng Audit Logs
 */
export function DeviceLocationCell({
  deviceType,
  ipAddress,
  location,
  userAgent,
  align = "right",
}: DeviceLocationCellProps) {
  const hasIp = Boolean(ipAddress && ipAddress.trim() && ipAddress !== "-");
  const deviceLabel = deviceType ? DEVICE_LABELS[deviceType] : "Hệ thống";
  const tooltipText = userAgent
    ? `Thiết bị: ${deviceLabel} — ${userAgent}`
    : `Thiết bị: ${deviceLabel}`;

  return (
    <div
      className={`inline-flex flex-col ${align === "right" ? "items-end" : "items-start"}`}
    >
      <Tooltip
        content={tooltipText}
        side="top"
        className="max-w-xs whitespace-normal text-left leading-relaxed"
      >
        <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
          {renderDeviceIcon(deviceType)}
          {hasIp ? (
            <span className="font-mono tabular-nums">{ipAddress}</span>
          ) : (
            <span>{deviceLabel}</span>
          )}
        </div>
      </Tooltip>
      <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B] mt-0.5">
        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
        <span>{location}</span>
      </span>
    </div>
  );
}
