"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { normalizeText } from "@/lib/utils";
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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Micro-Hook 3: Quản lý state, nhập nhiều email, chọn nhiều lớp và validate của Form Cấu hình Báo cáo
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

      const invalidEmails = candidates.filter((em) => !EMAIL_REGEX.test(em));
      if (invalidEmails.length > 0) {
        setFormError(`Email không đúng định dạng: ${invalidEmails[0]}`);
        toast.error(`Email không đúng định dạng: ${invalidEmails[0]}`);
        return null;
      }

      const nextSet = new Set(formState.emails.map((e) => e.toLowerCase()));
      for (const em of candidates) {
        nextSet.add(em);
      }
      const nextEmails = Array.from(nextSet);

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
    if (!formState.reportName.trim()) {
      setFormError("Vui lòng nhập tên báo cáo (mục đích gửi).");
      toast.error("Vui lòng nhập tên báo cáo.");
      return null;
    }

    let finalEmails = formState.emails;
    if (emailInput.trim()) {
      const merged = addEmailsFromInput(emailInput);
      if (!merged) return null;
      finalEmails = merged;
    }

    if (finalEmails.length === 0) {
      setFormError("Vui lòng thêm ít nhất 1 địa chỉ email nhận báo cáo.");
      toast.error("Chưa có email nào nhận báo cáo.");
      return null;
    }

    if (formState.classIds.length === 0) {
      setFormError("Vui lòng chọn ít nhất 1 lớp học để tổng hợp báo cáo.");
      toast.error("Chưa chọn lớp học nào cho báo cáo này.");
      return null;
    }

    if (formState.frequency === "weekly" && formState.daysOfWeek.length === 0) {
      setFormError("Vui lòng chọn ít nhất 1 ngày trong tuần để gửi báo cáo.");
      toast.error("Chưa chọn ngày trong tuần nào.");
      return null;
    }

    if (
      formState.frequency === "monthly" &&
      formState.daysOfMonth.length === 0 &&
      !formState.includeLastDayOfMonth
    ) {
      setFormError("Vui lòng chọn ít nhất 1 ngày trong tháng để gửi báo cáo.");
      toast.error("Chưa chọn ngày trong tháng nào.");
      return null;
    }

    if (!formState.section) {
      setFormError(
        "Vui lòng chọn 1 trong 2 nội dung tổng hợp trong Email báo cáo."
      );
      toast.error("Vui lòng chọn nội dung báo cáo.");
      return null;
    }

    setFormError(null);
    return {
      ...formState,
      reportName: formState.reportName.trim(),
      emails: finalEmails,
      section: formState.section,
    };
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
