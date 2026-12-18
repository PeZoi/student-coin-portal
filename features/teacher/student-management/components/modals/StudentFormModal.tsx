"use client";

import { useState, useCallback, useMemo } from "react";
import { User, Phone, School, Coins, KeyRound } from "lucide-react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import {
  TeacherSelect,
  TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import { StudentItem, StudentFormValues } from "@/features/teacher/student-management/types";
import {
  createStudentSchema,
  updateStudentSchema,
} from "@/features/teacher/student-management/schemas/studentSchemas";
import {
  DEFAULT_CLASS_LABEL,
  DEFAULT_STUDENT_PIN,
} from "@/features/teacher/student-management/constants";
import { useManageStudentsContext } from "@/features/teacher/student-management/contexts/ManageStudentsContext";

export function StudentFormModal() {
  const {
    isStudentFormOpen: isOpen,
    handleCloseStudentForm: onClose,
    editingStudent: initialData,
    handleStudentFormSubmit: onSubmit,
    isSubmitting,
    formKey,
  } = useManageStudentsContext();

  if (!isOpen) return null;

  return (
    <StudentFormDialogContent
      key={initialData ? `edit-${initialData.id}` : `create-${formKey}`}
      initialData={initialData}
      onClose={onClose}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
    />
  );
}

interface StudentFormDialogContentProps {
  initialData?: StudentItem | null;
  onClose: () => void;
  onSubmit: (
    data: StudentFormValues
  ) => Promise<boolean | void> | boolean | void;
  isSubmitting: boolean;
}

function StudentFormDialogContent({
  initialData,
  onClose,
  onSubmit,
  isSubmitting,
}: StudentFormDialogContentProps) {
  const isEdit = Boolean(initialData);
  const { availableClasses } = useManageStudentsContext();

  const [fullName, setFullName] = useState(initialData?.full_name || "");
  const [phoneZalo, setPhoneZalo] = useState(initialData?.phone_zalo || "");
  const [pinNumber, setPinNumber] = useState(DEFAULT_STUDENT_PIN);
  const [classId, setClassId] = useState(
    initialData?.class_id ||
      (availableClasses.find((c) => c.is_active)?.id ?? "")
  );
  const [initialCoins, setInitialCoins] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState("");

  const classOptions: TeacherSelectOption[] = useMemo(
    () => [
      { label: DEFAULT_CLASS_LABEL, value: "" },
      ...availableClasses
        .filter((c) => c.is_active)
        .map((c) => ({
          label: c.class_name,
          value: c.id,
          badge:
            c.student_count !== undefined
              ? `${c.student_count} em`
              : undefined,
        })),
    ],
    [availableClasses]
  );

  const handleClose = useCallback(() => {
    if (!isSubmitting) {
      onClose();
    }
  }, [isSubmitting, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhone = phoneZalo.replace(/\s+/g, "").trim();

    if (isEdit) {
      const parsed = updateStudentSchema.safeParse({
        full_name: fullName.trim(),
        phone_zalo: cleanedPhone,
      });

      if (!parsed.success) {
        setErrorMessage(
          parsed.error.issues[0]?.message || "Thông tin học sinh không hợp lệ."
        );
        return;
      }

      setErrorMessage("");
      await onSubmit({
        full_name: parsed.data.full_name ?? fullName.trim(),
        phone_zalo: parsed.data.phone_zalo ?? cleanedPhone,
      });
      return;
    }

    const parsed = createStudentSchema.safeParse({
      full_name: fullName.trim(),
      phone_zalo: cleanedPhone,
      pin_number: pinNumber.trim() || DEFAULT_STUDENT_PIN,
      class_id: classId || null,
      initial_coins: Number(initialCoins) || 0,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message || "Thông tin học sinh không hợp lệ."
      );
      return;
    }

    setErrorMessage("");
    const isSuccess = await onSubmit({
      full_name: parsed.data.full_name,
      phone_zalo: parsed.data.phone_zalo,
      pin_number: parsed.data.pin_number,
      class_id: parsed.data.class_id ?? "",
      initial_coins: parsed.data.initial_coins,
    });

    if (isSuccess !== false) {
      setFullName("");
      setPhoneZalo("");
      setPinNumber(DEFAULT_STUDENT_PIN);
      setErrorMessage("");
    }
  };

  return (
    <Modal
      maxWidth={isEdit ? "md" : "lg"}
      onClose={handleClose}
      disabled={isSubmitting}
    >
      <ModalHeader
        icon={<User className="w-5 h-5 text-[#0A62D6]" />}
        title={isEdit ? "Chỉnh sửa hồ sơ học sinh" : "Thêm học sinh mới"}
        description={
          isEdit ? (
            <>
              Học sinh:{" "}
              <span className="font-bold text-[#0F172A]">
                {initialData?.full_name}
              </span>{" "}
              • Lớp:{" "}
              <span className="font-bold text-[#0A62D6]">
                {initialData?.class_name || DEFAULT_CLASS_LABEL}
              </span>
            </>
          ) : (
            "Tạo hồ sơ học sinh mới, cấp mã PIN và cấp lớp học ban đầu"
          )
        }
        onClose={handleClose}
        disabled={isSubmitting}
      />

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        <ModalBody>
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-600">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
              Họ và tên học sinh <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="Ví dụ: Nguyễn Minh An"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-300 text-sm text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
              />
            </div>
          </div>

          {isEdit ? (
            <div>
              <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                SĐT Zalo Phụ huynh <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={phoneZalo}
                  onChange={(e) => {
                    setPhoneZalo(e.target.value);
                    if (errorMessage) setErrorMessage("");
                  }}
                  placeholder="Ví dụ: 0912345678"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Dùng làm tên đăng nhập chính của học sinh
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                  SĐT Zalo Phụ huynh <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={phoneZalo}
                    onChange={(e) => {
                      setPhoneZalo(e.target.value);
                      if (errorMessage) setErrorMessage("");
                    }}
                    placeholder="Ví dụ: 0912345678"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Dùng làm tên đăng nhập chính của học sinh
                </p>
              </div>

              <div>
                <TeacherSelect
                  label="Lớp học"
                  required
                  icon={<School className="w-4 h-4 text-slate-400" />}
                  options={classOptions}
                  value={classId}
                  onChange={setClassId}
                  placeholder="Chọn lớp học..."
                  searchable={true}
                  searchPlaceholder="Tìm kiếm tên lớp..."
                  disabled={isSubmitting}
                />
              </div>
            </div>
          )}

          {!isEdit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                  Mã PIN đăng nhập (4 số){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    maxLength={4}
                    value={pinNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "");
                      setPinNumber(val);
                      if (errorMessage) setErrorMessage("");
                    }}
                    placeholder={`Mặc định: ${DEFAULT_STUDENT_PIN}`}
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono tracking-widest text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Bé dùng 4 số này để đăng nhập vào hệ thống
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                  Tặng xu khởi tạo (tùy chọn)
                </label>
                <div className="relative">
                  <Coins className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="number"
                    min={0}
                    value={initialCoins}
                    onChange={(e) =>
                      setInitialCoins(Math.max(0, Number(e.target.value)))
                    }
                    placeholder="0"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Xu chào mừng vào ví của bé
                </p>
              </div>
            </div>
          )}
        </ModalBody>

        <ModalFooter
          showCancel
          cancelLabel="Hủy"
          onCancel={handleClose}
          cancelDisabled={isSubmitting}
          showSubmit
          submitType="submit"
          submitLabel={isEdit ? "Lưu thay đổi" : "Tạo học sinh"}
          submittingLabel="Đang lưu..."
          isSubmitting={isSubmitting}
        />
      </form>
    </Modal>
  );
}
