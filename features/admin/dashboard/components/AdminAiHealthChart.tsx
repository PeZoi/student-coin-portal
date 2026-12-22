"use client";

import { Bot } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ADMIN_DASHBOARD_CHART_COLORS } from "../constants";
import { useAdminDashboardContext } from "../contexts/AdminDashboardContext";

export function AdminAiHealthChart() {
  const { data } = useAdminDashboardContext();
  const series = data?.db.ai_health_daily ?? [];

  const totalTokens = series.reduce((s, d) => s + d.total_tokens, 0);
  const totalFailed = series.reduce((s, d) => s + d.failed, 0);

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 border border-violet-200/80 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#0F172A] font-heading">
              AI chấm bài (14 ngày gần nhất)
            </h2>
            <p className="text-[11px] text-slate-500">
              Tổng {totalTokens.toLocaleString("vi-VN")} tokens · {totalFailed} lượt lỗi
            </p>
          </div>
        </div>
      </div>

      <div className="w-full h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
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
                name === "completed" ? "Thành công" : "Thất bại",
              ]}
              labelFormatter={(label) => `Ngày ${String(label)}`}
            />
            <Legend
              wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              formatter={(val) =>
                val === "completed" ? "Thành công" : "Thất bại"
              }
            />
            <Bar
              dataKey="completed"
              stackId="ai"
              fill={ADMIN_DASHBOARD_CHART_COLORS.emerald}
              radius={[0, 0, 0, 0]}
            />
            <Bar
              dataKey="failed"
              stackId="ai"
              fill={ADMIN_DASHBOARD_CHART_COLORS.rose}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
