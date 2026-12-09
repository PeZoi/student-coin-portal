"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  buildInitialMockReportRules,
  describeReportSchedule,
} from "../constants";
import {
  ReportClassOption,
  ReportConfigKpiSummary,
  ReportRecipientRule,
  ReportRuleSubmitData,
} from "../types";

/**
 * Micro-Hook 1: Quản lý danh sách cấu hình báo cáo, thống kê KPI & thao tác Test gửi thử
 */
export function useReportConfigData(initialClasses: ReportClassOption[]) {
  const [rules, setRules] = useState<ReportRecipientRule[]>(() =>
    buildInitialMockReportRules(initialClasses)
  );
  const [isTestingAll, setIsTestingAll] = useState(false);

  const classMap = useMemo(
    () => new Map(initialClasses.map((c) => [c.id, c])),
    [initialClasses]
  );

  const kpiSummary = useMemo<ReportConfigKpiSummary>(() => {
    const enabledRulesList = rules.filter((r) => r.enabled);
    const coveredSet = new Set<string>();
    const emailSet = new Set<string>();

    for (const r of rules) {
      for (const em of r.emails) {
        emailSet.add(em.toLowerCase());
      }
    }
    for (const r of enabledRulesList) {
      for (const cid of r.classIds) {
        coveredSet.add(cid);
      }
    }

    const firstEnabled = enabledRulesList[0];

    return {
      totalRules: rules.length,
      enabledRules: enabledRulesList.length,
      disabledRules: rules.length - enabledRulesList.length,
      uniqueEmailsCount: emailSet.size,
      coveredClassesCount: coveredSet.size,
      totalClassesCount: initialClasses.length,
      nextScheduleLabel: firstEnabled
        ? describeReportSchedule(firstEnabled)
        : "Chưa có lịch đang bật",
    };
  }, [initialClasses.length, rules]);

  const handleToggleRuleEnabled = useCallback((ruleId: string) => {
    setRules((prev) =>
      prev.map((r) => {
        if (r.id !== ruleId) return r;
        const nextEnabled = !r.enabled;
        toast.success(
          nextEnabled
            ? `Đã bật lịch gửi báo cáo "${r.reportName}".`
            : `Đã tạm tắt lịch gửi báo cáo "${r.reportName}".`
        );
        return { ...r, enabled: nextEnabled };
      })
    );
  }, []);

  const handleCreateOrUpdateRule = useCallback(
    (editingId: string | null, form: ReportRuleSubmitData) => {
      if (editingId) {
        setRules((prev) =>
          prev.map((r) => (r.id === editingId ? { ...r, ...form } : r))
        );
        toast.success(`Đã cập nhật cấu hình "${form.reportName}".`);
        return;
      }

      const newRule: ReportRecipientRule = {
        ...form,
        id: `rule-${Date.now()}`,
        lastSentAt: null,
      };
      setRules((prev) => [newRule, ...prev]);
      toast.success(`Đã thêm cấu hình báo cáo "${form.reportName}".`);
    },
    []
  );

  const handleDeleteRule = useCallback((ruleId: string) => {
    setRules((prev) => {
      const target = prev.find((r) => r.id === ruleId);
      if (target) {
        toast.success(`Đã xóa báo cáo "${target.reportName}".`);
      }
      return prev.filter((r) => r.id !== ruleId);
    });
  }, []);

  const handleMarkTestSent = useCallback((ruleId: string) => {
    const nowIso = new Date().toISOString();
    setRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, lastSentAt: nowIso } : r))
    );
  }, []);

  const handleRunTestAllEnabled = useCallback(async () => {
    if (isTestingAll) return;
    const activeCount = rules.filter((r) => r.enabled).length;
    if (activeCount === 0) {
      toast.warning("Hiện chưa có cấu hình báo cáo nào đang bật để chạy test.");
      return;
    }

    setIsTestingAll(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    const nowIso = new Date().toISOString();
    setRules((prev) =>
      prev.map((r) => (r.enabled ? { ...r, lastSentAt: nowIso } : r))
    );
    setIsTestingAll(false);
    toast.success(
      `Đã chạy kiểm tra mẫu báo cáo cho ${activeCount} cấu hình đang bật (chế độ xem trước).`
    );
  }, [isTestingAll, rules]);

  return {
    classes: initialClasses,
    classMap,
    rules,
    kpiSummary,
    isTestingAll,
    handleToggleRuleEnabled,
    handleCreateOrUpdateRule,
    handleDeleteRule,
    handleMarkTestSent,
    handleRunTestAllEnabled,
  };
}
