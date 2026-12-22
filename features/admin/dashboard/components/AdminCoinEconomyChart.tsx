"use client";

import { Coins } from "lucide-react";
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

export function AdminCoinEconomyChart() {
  const { data } = useAdminDashboardContext();
  const series = data?.db.coin_economy_daily ?? [];

  const totalIssued = series.reduce((s, d) => s + d.issued, 0);
  const totalSpent = series.reduce((s, d) => s + d.spent, 0);

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/80 flex items-center justify-center shrink-0">
            <Coins className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#0F172A] font-heading">
              Kinh tế xu (30 ngày gần nhất)
            </h2>
            <p className="text-[11px] text-slate-500">
              Đối chiếu xu phát hành và xu tiêu thụ để phát hiện bất thường
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            +{totalIssued.toLocaleString("vi-VN")} phát
          </span>
          <span className="font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
            -{totalSpent.toLocaleString("vi-VN")} tiêu
          </span>
        </div>
      </div>

      <div className="w-full h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={series}
            margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
          >
            <defs>
              <linearGradient id="coinIssuedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor={ADMIN_DASHBOARD_CHART_COLORS.emerald}
                  stopOpacity={0.28}
                />
                <stop
                  offset="95%"
                  stopColor={ADMIN_DASHBOARD_CHART_COLORS.emerald}
                  stopOpacity={0}
                />
              </linearGradient>
              <linearGradient id="coinSpentGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor={ADMIN_DASHBOARD_CHART_COLORS.rose}
                  stopOpacity={0.22}
                />
                <stop
                  offset="95%"
                  stopColor={ADMIN_DASHBOARD_CHART_COLORS.rose}
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#64748B" }}
              tickLine={false}
              axisLine={{ stroke: "#E2E8F0" }}
              interval="preserveStartEnd"
              minTickGap={24}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#64748B" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) =>
                v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
              }
            />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #E2E8F0",
                fontSize: "12px",
              }}
              formatter={(value, name) => [
                `${Number(value ?? 0).toLocaleString("vi-VN")} xu`,
                name === "issued" ? "Xu phát hành" : "Xu tiêu thụ",
              ]}
              labelFormatter={(label) => `Ngày ${String(label)}`}
            />
            <Legend
              wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              formatter={(val) =>
                val === "issued" ? "Xu phát hành" : "Xu tiêu thụ"
              }
            />
            <Area
              type="monotone"
              dataKey="issued"
              stroke={ADMIN_DASHBOARD_CHART_COLORS.emerald}
              strokeWidth={2}
              fill="url(#coinIssuedGrad)"
            />
            <Area
              type="monotone"
              dataKey="spent"
              stroke={ADMIN_DASHBOARD_CHART_COLORS.rose}
              strokeWidth={2}
              fill="url(#coinSpentGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
