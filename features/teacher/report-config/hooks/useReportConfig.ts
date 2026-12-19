"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { DEFAULT_REPORT_RULE_FORM, PREVIEW_DRAFT_RULE_ID } from "../constants";
import { reportConfigService } from "../services/reportConfigService";
import {
  ReportClassOption,
  ReportEmailPreviewMeta,
  ReportRecipientRule,
  ReportRuleFormState,
  ReportRuleSubmitData,
} from "../types";
import { useReportConfigData } from "./useReportConfigData";
import { useReportConfigFilters } from "./useReportConfigFilters";

/**
 * Root Orchestrator Hook: Quản lý toàn bộ trạng thái trang Cấu hình Báo cáo
 */
export function useReportConfig(
  initialClasses: ReportClassOption[],
  initialRules?: ReportRecipientRule[],
  emailPreviewMeta?: ReportEmailPreviewMeta
) {
  const data = useReportConfigData(initialClasses, initialRules);
  const filters = useReportConfigFilters(data.rules);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [initialFormState, setInitialFormState] = useState<ReportRuleFormState>(
    DEFAULT_REPORT_RULE_FORM
  );

  const [testingRule, setTestingRule] = useState<ReportRecipientRule | null>(
    null
  );
  const [testingDraft, setTestingDraft] = useState<ReportRuleSubmitData | null>(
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

  const handleDuplicateRule = useCallback((rule: ReportRecipientRule) => {
    setEditingRuleId(null);
    setInitialFormState({
      reportName: `${rule.reportName} (Bản sao)`.slice(0, 150),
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
      enabled: true,
    });
    setIsFormOpen(true);
  }, []);

  const handleCloseForm = useCallback(() => {
    if (data.isSavingRule) return;
    setIsFormOpen(false);
  }, [data.isSavingRule]);

  const handleSaveForm = useCallback(
    async (nextForm: ReportRuleSubmitData) => {
      const ok = await data.handleCreateOrUpdateRule(editingRuleId, nextForm);
      if (ok) {
        setIsFormOpen(false);
      }
    },
    [data, editingRuleId]
  );

  const handleOpenTestRule = useCallback((rule: ReportRecipientRule) => {
    setTestingDraft(null);
    setTestingRule(rule);
  }, []);

  const handleOpenTestFromForm = useCallback(
    (form: ReportRuleSubmitData) => {
      setTestingDraft(form);
      setTestingRule({
        ...form,
        id: editingRuleId ?? PREVIEW_DRAFT_RULE_ID,
        lastSentAt: null,
      });
    },
    [editingRuleId]
  );

  const handleCloseTest = useCallback(() => {
    if (isSendingTest) return;
    setTestingRule(null);
    setTestingDraft(null);
  }, [isSendingTest]);

  const handleSendTestEmail = useCallback(
    async (overrideTestEmail?: string) => {
      if (!testingRule || isSendingTest) return;
      const isDraft = Boolean(testingDraft);
      const isSavedRuleTest =
        !isDraft &&
        !overrideTestEmail?.trim() &&
        testingRule.id !== PREVIEW_DRAFT_RULE_ID;

      setIsSendingTest(true);
      try {
        const { result, message } = await reportConfigService.sendTestEmail(
          testingRule.id,
          {
            draft: testingDraft ?? undefined,
            overrideTestEmail: overrideTestEmail?.trim() || undefined,
          }
        );

        if (result.skippedEmpty) {
          toast.info(result.reason || message);
        } else if (result.sent) {
          if (isSavedRuleTest && result.lastSentAt) {
            await data.handleSyncRuleAfterTest(
              testingRule.id,
              result.lastSentAt
            );
          }
          toast.success(message);
        } else {
          toast.info(message);
        }

        setTestingRule(null);
        setTestingDraft(null);
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        if (isSavedRuleTest) {
          await data.handleSyncRuleErrorAfterTest(
            testingRule.id,
            error.message || "Lỗi gửi email test"
          );
        }
        toast.error(error.message || "Không thể gửi email test.");
      } finally {
        setIsSendingTest(false);
      }
    },
    [data, isSendingTest, testingDraft, testingRule]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingRule) return;
    const ok = await data.handleDeleteRule(deletingRule.id);
    if (ok) {
      setDeletingRule(null);
    }
  }, [data, deletingRule]);

  return useMemo(
    () => ({
      ...data,
      ...filters,
      emailPreviewMeta,
      isFormOpen,
      editingRuleId,
      initialFormState,
      testingRule,
      isSendingTest,
      deletingRule,
      setDeletingRule,
      handleOpenCreate,
      handleOpenEdit,
      handleDuplicateRule,
      handleCloseForm,
      handleSaveForm,
      handleOpenTestRule,
      handleOpenTestFromForm,
      handleCloseTest,
      handleSendTestEmail,
      handleConfirmDelete,
    }),
    [
      data,
      filters,
      emailPreviewMeta,
      isFormOpen,
      editingRuleId,
      initialFormState,
      testingRule,
      isSendingTest,
      deletingRule,
      handleOpenCreate,
      handleOpenEdit,
      handleDuplicateRule,
      handleCloseForm,
      handleSaveForm,
      handleOpenTestRule,
      handleOpenTestFromForm,
      handleCloseTest,
      handleSendTestEmail,
      handleConfirmDelete,
    ]
  );
}
