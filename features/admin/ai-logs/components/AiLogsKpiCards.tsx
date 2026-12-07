"use client";

import { AlertTriangle, Bot, Coins, Gauge } from "lucide-react";
import { useAiLogsContext } from "../contexts/AiLogsContext";

function formatAvgSeconds(ms: number): string {
  if (!ms || ms <= 0) return "0s";
  return `${(ms / 1000).toFixed(1)}s`;
}

/**
 * 4 Thẻ KPI tổng quan cho trang Nhật ký AI Chấm bài
 */
export function AiLogsKpiCards() {
  const { kpiSummary } = useAiLogsContext();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Lượt gọi AI & Tỷ lệ thành công */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Lượt gọi AI
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {kpiSummary.totalCalls.toLocaleString("vi-VN")}
          </span>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            {kpiSummary.successRatePercent}% đạt
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
          Ảnh mờ: <strong>{kpiSummary.unreadableCalls}</strong> · Lỗi:{" "}
          <strong className="text-rose-600">{kpiSummary.failedCalls}</strong>
        </p>
      </div>

      {/* 2. Tổng Token tiêu thụ */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tổng Token tiêu thụ
          </span>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {kpiSummary.totalTokens.toLocaleString("vi-VN")}
          </span>
          <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 tabular-nums">
            TB {kpiSummary.avgTokensPerCall.toLocaleString("vi-VN")}/lượt
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
          Input:{" "}
          <strong className="text-slate-700">
            {kpiSummary.totalPromptTokens.toLocaleString("vi-VN")}
          </strong>{" "}
          · Output:{" "}
          <strong className="text-indigo-700">
            {kpiSummary.totalCompletionTokens.toLocaleString("vi-VN")}
          </strong>
        </p>
      </div>

      {/* 3. Tốc độ phản hồi TB */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tốc độ phản hồi TB
          </span>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
            <Gauge className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {formatAvgSeconds(kpiSummary.avgDurationMs)}
          </span>
          <span className="text-xs font-semibold text-slate-500">/ bài</span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
          Chậm nhất:{" "}
          <strong>{formatAvgSeconds(kpiSummary.maxDurationMs)}</strong>
        </p>
      </div>

      {/* 4. Tỷ lệ AI bắt nhầm */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tỷ lệ AI bắt nhầm
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {kpiSummary.dismissRatePercent}%
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
          Bỏ qua <strong>{kpiSummary.totalDismissedErrors}</strong> /{" "}
          {kpiSummary.totalDetectedErrors} lỗi AI chỉ ra
        </p>
      </div>
    </div>
  );
}
