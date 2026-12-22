"use client";

import { LogIn, Monitor, Smartphone } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ADMIN_DASHBOARD_CHART_COLORS } from "../constants";
import { useAdminDashboardContext } from "../contexts/AdminDashboardContext";

export function AdminAuthTrafficChart() {
  const { data } = useAdminDashboardContext();
  const series = data?.db.auth_activity_daily ?? [];
  const devices = data?.db.device_breakdown_30d ?? {
    mobile: 0,
    desktop: 0,
    other: 0,
  };
  const totalDevices = Math.max(1, devices.mobile + devices.desktop + devices.other);
  const mobilePct = Math.round((devices.mobile / totalDevices) * 100);
  const desktopPct = Math.round((devices.desktop / totalDevices) * 100);

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0A62D6] border border-blue-200/80 flex items-center justify-center shrink-0">
            <LogIn className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#0F172A] font-heading">
              Hoạt động đăng nhập (14 ngày)
            </h2>
            <p className="text-[11px] text-slate-500">
              Tách theo học sinh, giáo viên và lượt lỗi đăng nhập
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-600">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200">
            <Smartphone className="w-3 h-3 text-[#0A62D6]" />
            <span>{mobilePct}%</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200">
            <Monitor className="w-3 h-3 text-slate-600" />
            <span>{desktopPct}%</span>
          </span>
        </div>
      </div>

      <div className="w-full h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={series}
            margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#64748B" }}
              tickLine={false}
              axisLine={{ stroke: "#E2E8F0" }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#64748B" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #E2E8F0",
                fontSize: "12px",
              }}
              formatter={(value, name) => [
                `${Number(value ?? 0).toLocaleString("vi-VN")} lượt`,
                name === "student_logins"
                  ? "Học sinh"
                  : name === "teacher_logins"
                    ? "Giáo viên"
                    : "Lỗi đăng nhập",
              ]}
              labelFormatter={(label) => `Ngày ${String(label)}`}
            />
            <Legend
              wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              formatter={(val) =>
                val === "student_logins"
                  ? "Học sinh"
                  : val === "teacher_logins"
                    ? "Giáo viên"
                    : "Lỗi đăng nhập"
              }
            />
            <Area
              type="monotone"
              dataKey="student_logins"
              stroke={ADMIN_DASHBOARD_CHART_COLORS.primary}
              fill={ADMIN_DASHBOARD_CHART_COLORS.primary}
              fillOpacity={0.14}
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="teacher_logins"
              stroke={ADMIN_DASHBOARD_CHART_COLORS.violet}
              fill={ADMIN_DASHBOARD_CHART_COLORS.violet}
              fillOpacity={0.1}
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="failed_logins"
              stroke={ADMIN_DASHBOARD_CHART_COLORS.rose}
              fill={ADMIN_DASHBOARD_CHART_COLORS.rose}
              fillOpacity={0.12}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
