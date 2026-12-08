"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { normalizeText } from "@/lib/utils";
import {
  ReportClassOption,
  ReportContentSection,
  ReportRuleFormState,
} from "../types";

interface UseReportRuleFormParams {
  initialFormState: ReportRuleFormState;
  classes: ReportClassOption[];
}

/**
 * Micro-Hook 3: Quản lý state, chọn nhiều lớp và validate của Form Thêm / Sửa Email Báo cáo
 */
export function useReportRuleForm({
  initialFormState,
  classes,
}: UseReportRuleFormParams) {
  const [formState, setFormState] =
    useState<ReportRuleFormState>(initialFormState);
  const [classSearchQuery, setClassSearchQuery] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const filteredClasses = useMemo(() => {
    const q = normalizeText(classSearchQuery);
    if (!q) return classes;
    return classes.filter((c) => normalizeText(c.class_name).includes(q));
  }, [classes, classSearchQuery]);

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

  const toggleSection = useCallback((sectionId: ReportContentSection) => {
    setFormError(null);
    setFormState((prev) => {
      const exists = prev.sections.includes(sectionId);
      return {
        ...prev,
        sections: exists
          ? prev.sections.filter((s) => s !== sectionId)
          : [...prev.sections, sectionId],
      };
    });
  }, []);

  const validateForm = useCallback((): boolean => {
    const email = formState.email.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError("Vui lòng nhập địa chỉ email hợp lệ.");
      toast.error("Địa chỉ email không hợp lệ.");
      return false;
    }
    if (formState.classIds.length === 0) {
      setFormError("Vui lòng chọn ít nhất 1 lớp học để gửi báo cáo.");
      toast.error("Chưa chọn lớp học nào cho email này.");
      return false;
    }
    if (formState.sections.length === 0) {
      setFormError("Vui lòng chọn ít nhất 1 nội dung báo cáo.");
      toast.error("Chưa chọn nội dung báo cáo.");
      return false;
    }
    setFormError(null);
    return true;
  }, [formState.classIds.length, formState.email, formState.sections.length]);

  return {
    formState,
    setFormState,
    classSearchQuery,
    setClassSearchQuery,
    filteredClasses,
    formError,
    toggleClassId,
    selectAllClasses,
    clearAllClasses,
    toggleSection,
    validateForm,
  };
}
