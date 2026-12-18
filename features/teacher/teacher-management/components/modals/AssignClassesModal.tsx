"use client";

import { useState, useMemo, useCallback } from "react";
import { X, School, Search, Check, Users, Loader2 } from "lucide-react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import {
  TeacherStaffItem,
  AvailableClassItem,
} from "@/features/teacher/teacher-management/types";
import { normalizeText } from "@/lib/utils";
import { useManageTeachersContext } from "@/features/teacher/teacher-management/contexts/ManageTeachersContext";

export function AssignClassesModal() {
  const {
    isAssignModalOpen: isOpen,
    handleCloseAssignModal: onClose,
    assigningTeacher: teacherItem,
    availableClasses,
    handleAssignClassesSubmit: onSubmit,
    isSubmitting,
    isLoadingClasses,
  } = useManageTeachersContext();

  if (!isOpen || !teacherItem) return null;

  return (
    <AssignClassesDialogContent
      key={teacherItem.id}
      teacherItem={teacherItem}
      availableClasses={availableClasses}
      onSubmit={onSubmit}
      onClose={onClose}
      isSubmitting={isSubmitting}
      isLoadingClasses={isLoadingClasses}
    />
  );
}

interface AssignClassesDialogContentProps {
  teacherItem: TeacherStaffItem;
  availableClasses: AvailableClassItem[];
  onSubmit: (
    teacherId: string,
    assignedClassIds: string[]
  ) => Promise<boolean | void> | boolean | void;
  onClose: () => void;
  isSubmitting: boolean;
  isLoadingClasses: boolean;
}

function AssignClassesDialogContent({
  teacherItem,
  availableClasses,
  onSubmit,
  onClose,
  isSubmitting,
  isLoadingClasses,
}: AssignClassesDialogContentProps) {
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>(() => {
    if (
      teacherItem.assigned_class_ids &&
      teacherItem.assigned_class_ids.length > 0
    ) {
      return teacherItem.assigned_class_ids;
    }
    const assignedNameSet = new Set(teacherItem.assigned_classes);
    return availableClasses
      .filter((c) => assignedNameSet.has(c.class_name))
      .map((c) => c.id);
  });

  const [searchQuery, setSearchQuery] = useState("");
  const selectedSet = useMemo(() => new Set(selectedClassIds), [selectedClassIds]);

  const handleClose = useCallback(() => {
    if (!isSubmitting) {
      setSearchQuery("");
      onClose();
    }
  }, [isSubmitting, onClose]);

  // Map kết hợp lớp đang hoạt động + lớp đang gán cho GV (bao gồm cả lớp tạm ẩn để không hiện chữ "Lớp học")
  const classMetaMap = useMemo(() => {
    const map = new Map<string, { class_name: string; is_active: boolean }>();
    for (const cls of availableClasses) {
      map.set(cls.id, { class_name: cls.class_name, is_active: true });
    }
    for (const item of teacherItem.assigned_class_items ?? []) {
      if (!map.has(item.id)) {
        map.set(item.id, {
          class_name: item.class_name,
          is_active: item.is_active,
        });
      }
    }
    teacherItem.assigned_class_ids.forEach((id, idx) => {
      if (!map.has(id) && teacherItem.assigned_classes[idx]) {
        map.set(id, {
          class_name: teacherItem.assigned_classes[idx],
          is_active: false,
        });
      }
    });
    return map;
  }, [availableClasses, teacherItem]);

  const filteredClasses = useMemo(() => {
    const q = normalizeText(searchQuery);
    if (!q) return availableClasses;
    return availableClasses.filter((cls) =>
      normalizeText(cls.class_name).includes(q)
    );
  }, [availableClasses, searchQuery]);

  const handleToggleClass = (classId: string) => {
    if (isSubmitting) return;
    setSelectedClassIds((prev) =>
      prev.includes(classId)
        ? prev.filter((id) => id !== classId)
        : [...prev, classId]
    );
  };

  const handleRemoveClass = (classId: string) => {
    if (isSubmitting) return;
    setSelectedClassIds((prev) => prev.filter((id) => id !== classId));
  };

  const handleSave = async () => {
    if (isSubmitting) return;
    const isSuccess = await onSubmit(teacherItem.id, selectedClassIds);
    if (isSuccess !== false) {
      setSearchQuery("");
    }
  };

  return (
    <Modal maxWidth="lg" onClose={handleClose} disabled={isSubmitting}>
      <ModalHeader
        icon={<School className="w-5 h-5" />}
        title="Phân công lớp phụ trách"
        description={
          <>
            Giáo viên:{" "}
            <span className="font-semibold text-slate-800">
              {teacherItem.full_name}
            </span>{" "}
            <span className="font-mono text-slate-500">
              (@{teacherItem.username})
            </span>
          </>
        }
        onClose={handleClose}
        disabled={isSubmitting}
      />

      <ModalBody>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên lớp học..."
            disabled={isSubmitting}
            className="w-full h-10 pl-10 pr-9 rounded-xl bg-white border border-slate-300 text-sm text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20 disabled:bg-slate-50"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              disabled={isSubmitting}
              className="w-6 h-6 absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569] mb-2">
            <span>Đã chọn ({selectedClassIds.length} lớp học)</span>
            {selectedClassIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedClassIds([])}
                disabled={isSubmitting}
                className="text-[#0A62D6] hover:underline cursor-pointer disabled:opacity-50"
              >
                Bỏ chọn tất cả
              </button>
            )}
          </div>

          {selectedClassIds.length > 0 ? (
            <div className="flex items-center gap-2 flex-wrap">
              {selectedClassIds.map((classId) => {
                const meta = classMetaMap.get(classId);
                const className = meta ? meta.class_name : "Lớp học";
                const isInactive = meta ? !meta.is_active : false;

                return (
                  <span
                    key={classId}
                    className={`inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-full border text-xs font-semibold shadow-2xs transition-all ${
                      isInactive
                        ? "bg-slate-100 border-slate-300 text-slate-600"
                        : "bg-[#F0F6FE] border-[#CFE1FB] text-slate-800"
                    }`}
                  >
                    <School
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isInactive ? "text-slate-400" : "text-[#0A62D6]"
                      }`}
                    />
                    <span>{className}</span>
                    {isInactive && (
                      <span className="text-[10px] font-medium text-slate-500">
                        (Tạm ẩn)
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveClass(classId)}
                      disabled={isSubmitting}
                      className="w-4 h-4 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer ml-0.5 disabled:opacity-50"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">
              Chưa chọn lớp học nào. Vui lòng tick chọn từ danh sách bên dưới.
            </p>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            Danh sách lớp đang hoạt động{" "}
            {!isLoadingClasses ? `(${filteredClasses.length})` : ""}
          </label>

          {isLoadingClasses ? (
            <div className="py-8 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-[#0A62D6]" />
              <span className="text-xs">Đang tải danh sách lớp học...</span>
            </div>
          ) : filteredClasses.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              Không tìm thấy lớp học nào phù hợp với từ khóa.
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {filteredClasses.map((cls) => {
                const isSelected = selectedSet.has(cls.id);
                return (
                  <div
                    key={cls.id}
                    onClick={() => handleToggleClass(cls.id)}
                    className={`group p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? "border-[#0A62D6]/35 bg-[#F4F8FE] shadow-2xs hover:bg-[#EEF5FD]"
                        : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? "bg-[#0A62D6] text-white"
                            : "bg-slate-100 text-slate-500 group-hover:bg-slate-200/70"
                        }`}
                      >
                        <School className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold truncate transition-colors ${
                            isSelected ? "text-[#0A62D6]" : "text-[#0F172A]"
                          }`}
                        >
                          {cls.class_name}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1 tabular-nums">
                          <Users className="w-3 h-3 text-slate-400" />
                          <span>{cls.student_count} học sinh</span>
                        </p>
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all ${
                        isSelected
                          ? "bg-[#0A62D6] text-white shadow-2xs"
                          : "border-2 border-slate-300 bg-white group-hover:border-slate-400"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ModalBody>

      <ModalFooter
        showCancel
        cancelLabel="Hủy bỏ"
        onCancel={handleClose}
        cancelDisabled={isSubmitting}
        showSubmit
        submitLabel="Lưu phân công"
        submittingLabel="Đang lưu..."
        onSubmit={handleSave}
        isSubmitting={isSubmitting}
        submitDisabled={isLoadingClasses}
      />
    </Modal>
  );
}
