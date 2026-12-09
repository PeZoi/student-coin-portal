"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { DEFAULT_REPORT_RULE_FORM } from "../constants";
import {
  ReportClassOption,
  ReportRecipientRule,
  ReportRuleFormState,
  ReportRuleSubmitData,
} from "../types";
import { useReportConfigData } from "./useReportConfigData";
import { useReportConfigFilters } from "./useReportConfigFilters";

/**
 * Root Orchestrator Hook: Quản lý toàn bộ trạng thái trang Cấu hình Báo cáo
 */
export function useReportConfig(initialClasses: ReportClassOption[]) {
  const data = useReportConfigData(initialClasses);
  const filters = useReportConfigFilters(data.rules);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [initialFormState, setInitialFormState] = useState<ReportRuleFormState>(
    DEFAULT_REPORT_RULE_FORM
  );

  const [testingRule, setTestingRule] = useState<ReportRecipientRule | null>(
    null
  );
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [deletingRule, setDeletingRule] = useState<ReportRecipientRule | null>(
    null
  );

  const handleOpenCreate = useCallback(() => {
    setEditingRuleId(null);
    setInitialFormState({
      ...DEFAULT_REPORT_RULE_FORM,
      classIds: initialClasses.slice(0, 1).map((c) => c.id),
    });
    setIsFormOpen(true);
  }, [initialClasses]);

  const handleOpenEdit = useCallback((rule: ReportRecipientRule) => {
    setEditingRuleId(rule.id);
    setInitialFormState({
      reportName: rule.reportName,
      emails: [...rule.emails],
      classIds: [...rule.classIds],
      frequency: rule.frequency,
      daysOfWeek: [...rule.daysOfWeek],
      daysOfMonth: [...rule.daysOfMonth],
      includeLastDayOfMonth: rule.includeLastDayOfMonth,
      sendHour: rule.sendHour,
      sendMinute: rule.sendMinute,
      timezone: rule.timezone,
      section: rule.section,
      enabled: rule.enabled,
    });
    setIsFormOpen(true);
  }, []);

  const handleCloseForm = useCallback(() => {
    setIsFormOpen(false);
  }, []);

  const handleSaveForm = useCallback(
    (nextForm: ReportRuleSubmitData) => {
      data.handleCreateOrUpdateRule(editingRuleId, nextForm);
      setIsFormOpen(false);
    },
    [data, editingRuleId]
  );

  const handleOpenTestRule = useCallback((rule: ReportRecipientRule) => {
    setTestingRule(rule);
  }, []);

  const handleOpenTestFromForm = useCallback(
    (form: ReportRuleSubmitData) => {
      setTestingRule({
        ...form,
        id: editingRuleId ?? "preview-draft",
        lastSentAt: null,
      });
    },
    [editingRuleId]
  );

  const handleCloseTest = useCallback(() => {
    if (isSendingTest) return;
    setTestingRule(null);
  }, [isSendingTest]);

  const handleSendTestEmail = useCallback(async () => {
    if (!testingRule || isSendingTest) return;
    setIsSendingTest(true);
    await new Promise((resolve) => setTimeout(resolve, 650));
    if (testingRule.id !== "preview-draft") {
      data.handleMarkTestSent(testingRule.id);
    }
    setIsSendingTest(false);
    toast.success(
      `Đã chạy kiểm tra mẫu "${testingRule.reportName}" tới ${testingRule.emails.length} email (chế độ xem trước).`
    );
    setTestingRule(null);
  }, [data, isSendingTest, testingRule]);

  const handleConfirmDelete = useCallback(() => {
    if (!deletingRule) return;
    data.handleDeleteRule(deletingRule.id);
    setDeletingRule(null);
  }, [data, deletingRule]);

  return {
    ...data,
    ...filters,
    isFormOpen,
    editingRuleId,
    initialFormState,
    testingRule,
    isSendingTest,
    deletingRule,
    setDeletingRule,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseForm,
    handleSaveForm,
    handleOpenTestRule,
    handleOpenTestFromForm,
    handleCloseTest,
    handleSendTestEmail,
    handleConfirmDelete,
  };
}
