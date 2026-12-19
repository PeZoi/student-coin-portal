"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { normalizeText } from "@/lib/utils";
import {
  emailItemSchema,
  reportConfigUpsertSchema,
} from "../schemas/reportConfigSchema";
import {
  ReportClassOption,
  ReportContentSection,
  ReportRuleFormState,
  ReportRuleSubmitData,
} from "../types";

interface UseReportRuleFormParams {
  initialFormState: ReportRuleFormState;
  classes: ReportClassOption[];
}

export const MAX_REPORT_EMAILS = 50;

/**
 * Micro-Hook 3: Quản lý state, nhập nhiều email, chọn nhiều lớp (Set O(1)) và validate bằng Zod
 */
export function useReportRuleForm({
  initialFormState,
  classes,
}: UseReportRuleFormParams) {
  const [formState, setFormState] =
    useState<ReportRuleFormState>(initialFormState);
  const [emailInput, setEmailInput] = useState("");
  const [classSearchQuery, setClassSearchQuery] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const selectedClassIdSet = useMemo(
    () => new Set(formState.classIds),
    [formState.classIds]
  );

  const filteredClasses = useMemo(() => {
    const q = normalizeText(classSearchQuery);
    if (!q) return classes;
    return classes.filter((c) => normalizeText(c.class_name).includes(q));
  }, [classes, classSearchQuery]);

  const addEmailsFromInput = useCallback(
    (rawText?: string): string[] | null => {
      const source = (rawText ?? emailInput).trim();
      if (!source) return null;

      const candidates = source
        .split(/[\s,;]+/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);

      for (const em of candidates) {
        const parsed = emailItemSchema.safeParse(em);
        if (!parsed.success) {
          const msg = `Email không đúng định dạng: ${em}`;
          setFormError(msg);
          toast.error(msg);
          return null;
        }
      }

      const nextSet = new Set(formState.emails.map((e) => e.toLowerCase()));
      for (const em of candidates) {
        nextSet.add(em);
      }
      const nextEmails = Array.from(nextSet);

      if (nextEmails.length > MAX_REPORT_EMAILS) {
        const msg = `Tối đa ${MAX_REPORT_EMAILS} địa chỉ email cho mỗi cấu hình báo cáo.`;
        setFormError(msg);
        toast.error(msg);
        return null;
      }

      setFormError(null);
      setFormState((prev) => ({
        ...prev,
        emails: nextEmails,
      }));
      setEmailInput("");
      return nextEmails;
    },
    [emailInput, formState.emails]
  );

  const removeEmail = useCallback((emailToRemove: string) => {
    setFormState((prev) => ({
      ...prev,
      emails: prev.emails.filter((e) => e !== emailToRemove),
    }));
  }, []);

  const toggleClassId = useCallback((classId: string) => {
    setFormError(null);
    setFormState((prev) => {
      const exists = prev.classIds.includes(classId);
      return {
        ...prev,
        classIds: exists
          ? prev.classIds.filter((id) => id !== classId)
          : [...prev.classIds, classId],
      };
    });
  }, []);

  const selectAllClasses = useCallback(() => {
    setFormError(null);
    setFormState((prev) => ({
      ...prev,
      classIds: classes.map((c) => c.id),
    }));
  }, [classes]);

  const clearAllClasses = useCallback(() => {
    setFormState((prev) => ({
      ...prev,
      classIds: [],
    }));
  }, []);

  const selectSection = useCallback((sectionId: ReportContentSection) => {
    setFormError(null);
    setFormState((prev) => ({
      ...prev,
      section: sectionId,
    }));
  }, []);

  const setDaysOfWeek = useCallback((days: number[]) => {
    setFormError(null);
    setFormState((prev) => ({
      ...prev,
      daysOfWeek: days,
    }));
  }, []);

  const setMonthDayValues = useCallback((values: string[]) => {
    setFormError(null);
    const includeLastDayOfMonth = values.includes("last");
    const daysOfMonth = values
      .filter((v) => v !== "last")
      .map(Number)
      .filter((n) => !Number.isNaN(n))
      .sort((a, b) => a - b);

    setFormState((prev) => ({
      ...prev,
      daysOfMonth,
      includeLastDayOfMonth,
    }));
  }, []);

  const buildValidatedState = useCallback((): ReportRuleSubmitData | null => {
    let finalEmails = formState.emails;
    if (emailInput.trim()) {
      const merged = addEmailsFromInput(emailInput);
      if (!merged) return null;
      finalEmails = merged;
    }

    if (!formState.section) {
      const msg =
        "Vui lòng chọn 1 trong 2 nội dung tổng hợp trong Email báo cáo.";
      setFormError(msg);
      toast.error("Vui lòng chọn nội dung báo cáo.");
      return null;
    }

    const candidate = {
      ...formState,
      reportName: formState.reportName.trim(),
      emails: finalEmails,
      section: formState.section,
    };

    const parsed = reportConfigUpsertSchema.safeParse(candidate);
    if (!parsed.success) {
      const msg =
        parsed.error.issues[0]?.message ||
        "Dữ liệu cấu hình báo cáo không hợp lệ.";
      setFormError(msg);
      toast.error(msg);
      return null;
    }

    setFormError(null);
    return parsed.data;
  }, [addEmailsFromInput, emailInput, formState]);

  return {
    formState,
    setFormState,
    emailInput,
    setEmailInput,
    addEmailsFromInput,
    removeEmail,
    classSearchQuery,
    setClassSearchQuery,
    filteredClasses,
    selectedClassIdSet,
    formError,
    toggleClassId,
    selectAllClasses,
    clearAllClasses,
    selectSection,
    setDaysOfWeek,
    setMonthDayValues,
    buildValidatedState,
  };
}
