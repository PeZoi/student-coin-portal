"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { describeReportSchedule } from "../constants";
import { reportConfigService } from "../services/reportConfigService";
import {
  ReportClassOption,
  ReportConfigKpiSummary,
  ReportRecipientRule,
  ReportRuleSubmitData,
} from "../types";

/**
 * Micro-Hook 1: Quản lý danh sách cấu hình báo cáo (SWR), thống kê KPI & CRUD API
 */
export function useReportConfigData(
  initialClasses: ReportClassOption[],
  initialRules?: ReportRecipientRule[]
) {
  const { data: rules = initialRules ?? [], mutate } = useSWR<
    ReportRecipientRule[]
  >(CACHE_KEYS.REPORT_CONFIG.LIST, () => reportConfigService.getConfigs(), {
    fallbackData: initialRules,
    revalidateOnMount: initialRules ? false : true,
    revalidateIfStale: !initialRules,
    revalidateOnFocus: false,
  });

  const [isSavingRule, setIsSavingRule] = useState(false);
  const [togglingRuleId, setTogglingRuleId] = useState<string | null>(null);
  const [isDeletingRule, setIsDeletingRule] = useState(false);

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

  const handleToggleRuleEnabled = useCallback(
    async (ruleId: string) => {
      if (togglingRuleId) return;
      const target = rules.find((r) => r.id === ruleId);
      if (!target) return;

      const nextEnabled = !target.enabled;
      setTogglingRuleId(ruleId);
      try {
        const updated = await reportConfigService.toggleEnabled(
          ruleId,
          nextEnabled
        );
        await mutate(
          (prev) =>
            (prev ?? initialRules ?? []).map((r) =>
              r.id === ruleId ? updated : r
            ),
          { revalidate: false }
        );
        toast.success(
          updated.enabled
            ? `Đã bật lịch gửi báo cáo "${updated.reportName}".`
            : `Đã tạm tắt lịch gửi báo cáo "${updated.reportName}".`
        );
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể thay đổi trạng thái báo cáo.");
      } finally {
        setTogglingRuleId(null);
      }
    },
    [initialRules, mutate, rules, togglingRuleId]
  );

  const handleCreateOrUpdateRule = useCallback(
    async (
      editingId: string | null,
      form: ReportRuleSubmitData
    ): Promise<boolean> => {
      if (isSavingRule) return false;
      setIsSavingRule(true);
      try {
        if (editingId) {
          const updated = await reportConfigService.updateConfig(
            editingId,
            form
          );
          await mutate(
            (prev) =>
              (prev ?? initialRules ?? []).map((r) =>
                r.id === editingId ? updated : r
              ),
            { revalidate: false }
          );
          toast.success(`Đã cập nhật cấu hình "${updated.reportName}".`);
          return true;
        }

        const created = await reportConfigService.createConfig(form);
        await mutate(
          (prev) => [created, ...(prev ?? initialRules ?? [])],
          { revalidate: false }
        );
        toast.success(`Đã thêm cấu hình báo cáo "${created.reportName}".`);
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể lưu cấu hình báo cáo.");
        return false;
      } finally {
        setIsSavingRule(false);
      }
    },
    [initialRules, isSavingRule, mutate]
  );

  const handleDeleteRule = useCallback(
    async (ruleId: string): Promise<boolean> => {
      if (isDeletingRule) return false;
      const target = rules.find((r) => r.id === ruleId);
      setIsDeletingRule(true);
      try {
        await reportConfigService.deleteConfig(ruleId);
        await mutate(
          (prev) => (prev ?? initialRules ?? []).filter((r) => r.id !== ruleId),
          { revalidate: false }
        );
        if (target) {
          toast.success(`Đã xóa báo cáo "${target.reportName}".`);
        } else {
          toast.success("Đã xóa cấu hình báo cáo.");
        }
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể xóa cấu hình báo cáo.");
        return false;
      } finally {
        setIsDeletingRule(false);
      }
    },
    [initialRules, isDeletingRule, mutate, rules]
  );

  const handleSyncRuleAfterTest = useCallback(
    async (ruleId: string, lastSentAt: string) => {
      await mutate(
        (prev) =>
          (prev ?? initialRules ?? []).map((r) =>
            r.id === ruleId ? { ...r, lastSentAt, lastError: null } : r
          ),
        { revalidate: false }
      );
    },
    [initialRules, mutate]
  );

  return {
    classes: initialClasses,
    classMap,
    rules,
    kpiSummary,
    isSavingRule,
    togglingRuleId,
    isDeletingRule,
    handleToggleRuleEnabled,
    handleCreateOrUpdateRule,
    handleDeleteRule,
    handleSyncRuleAfterTest,
  };
}
