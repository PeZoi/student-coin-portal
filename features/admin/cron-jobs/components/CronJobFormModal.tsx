"use client";

import {
  Bell,
  Clock,
  Code2,
  KeyRound,
  Loader2,
  Play,
  Plus,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { TeacherSelect, TeacherSelectOption } from "@/components/ui/TeacherSelect";
import { CronJobOrgRequestMethodValue } from "@/lib/cron/cronJobOrgClient";
import { cn } from "@/lib/utils";
import {
  CRON_HTTP_METHODS,
  CRON_TIMEZONE_OPTIONS,
  INTERNAL_CRON_QUICK_PRESETS,
} from "../constants";
import { useAdminCronJobsContext } from "../contexts/AdminCronJobsContext";
import { useCronJobForm } from "../hooks/useCronJobForm";
import { CronJobFormState } from "../types";
import { CronJobScheduleSection } from "./CronJobScheduleSection";

const TIMEZONE_SELECT_OPTIONS: TeacherSelectOption[] = CRON_TIMEZONE_OPTIONS.map(
  (tz) => ({
    value: tz.value,
    label: tz.label,
  })
);

const HTTP_METHOD_SELECT_OPTIONS: TeacherSelectOption[] = CRON_HTTP_METHODS.map(
  (m) => ({
    value: String(m.value),
    label: m.label,
  })
);

export function CronJobFormModal() {
  const {
    isFormOpen,
    editingJobId,
    initialFormState,
    isLoadingDetail,
    isSaving,
    isTestingRun,
    testRunResult,
    setTestRunResult,
    handleCloseForm,
    handleSaveJob,
    handleTestRun,
  } = useAdminCronJobsContext();

  if (!isFormOpen) return null;

  return (
    <Modal
      isOpen={isFormOpen}
      onClose={handleCloseForm}
      maxWidth="4xl"
      disabled={isSaving}
    >
      <ModalHeader
        title={
          editingJobId
            ? `Chỉnh sửa Cronjob #${editingJobId}`
            : "Tạo Cronjob mới"
        }
        description="Cấu hình lịch chạy tự động đồng bộ trực tiếp lên cron-job.org"
        icon={<Clock className="w-5 h-5" />}
        onClose={handleCloseForm}
        disabled={isSaving}
      />

      {isLoadingDetail ? (
        <ModalBody>
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-[#0A62D6]" />
            <span className="text-xs font-semibold">
              Đang tải chi tiết cấu hình từ cron-job.org...
            </span>
          </div>
        </ModalBody>
      ) : (
        <CronJobFormBody
          key={editingJobId ?? "create"}
          editingJobId={editingJobId}
          initialFormState={initialFormState}
          isSaving={isSaving}
          isTestingRun={isTestingRun}
          testRunResult={testRunResult}
          onClearTestRun={() => setTestRunResult(null)}
          onCancel={handleCloseForm}
          onTestRun={handleTestRun}
          onSubmit={handleSaveJob}
        />
      )}
    </Modal>
  );
}

interface CronJobFormBodyProps {
  editingJobId: number | null;
  initialFormState: CronJobFormState;
  isSaving: boolean;
  isTestingRun: boolean;
  testRunResult: ReturnType<typeof useAdminCronJobsContext>["testRunResult"];
  onClearTestRun: () => void;
  onCancel: () => void;
  onTestRun: (state: CronJobFormState) => Promise<void>;
  onSubmit: (state: CronJobFormState) => Promise<boolean>;
}

function CronJobFormBody({
  editingJobId,
  initialFormState,
  isSaving,
  isTestingRun,
  testRunResult,
  onClearTestRun,
  onCancel,
  onTestRun,
  onSubmit,
}: CronJobFormBodyProps) {
  const {
    formState,
    setFormState,
    activeTab,
    setActiveTab,
    showCurlBox,
    setShowCurlBox,
    toggleCurlBox,
    curlInput,
    setCurlInput,
    scheduleKey,
    applyQuickPreset,
    handleImportCurl,
    handleAddHeader,
    handleRemoveHeader,
    handleUpdateHeader,
  } = useCronJobForm({ initialFormState, onClearTestRun });

  return (
    <>
      <ModalBody className="space-y-5">
        {/* Thanh chuyển 3 Tab: Cơ bản / Thông báo / Nâng cao */}
        <div className="flex items-center gap-1 border-b border-slate-200">
          {[
            { id: "common" as const, label: "Cơ bản & Lịch chạy", icon: Clock },
            { id: "notifications" as const, label: "Thông báo", icon: Bell },
            {
              id: "advanced" as const,
              label: "Nâng cao (Auth, Headers, Method)",
              icon: SlidersHorizontal,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 -mb-px transition-colors cursor-pointer",
                  isActive
                    ? "border-[#0A62D6] text-[#0A62D6]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mẫu tạo nhanh cho Cron nội bộ (khi Tạo mới) */}
        {!editingJobId && activeTab === "common" && (
          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A62D6]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Mẫu thiết lập nhanh cho hệ thống</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {INTERNAL_CRON_QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.description}
                  onClick={() => applyQuickPreset(preset.id)}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-blue-100/70 border border-blue-200 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Khung dán lệnh cURL */}
        {showCurlBox && (
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F172A]">
                Dán lệnh cURL để tự động điền URL, Method, Headers &amp; Body
              </span>
              <button
                type="button"
                onClick={() => setShowCurlBox(false)}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Đóng
              </button>
            </div>
            <textarea
              rows={3}
              value={curlInput}
              onChange={(e) => setCurlInput(e.target.value)}
              placeholder={`curl -X POST https://student-coin-portal.vercel.app/api/cron/cleanup-data -H "Authorization: Bearer ..."`}
              className="w-full p-2.5 rounded-xl bg-white border border-slate-200 font-mono text-xs focus:outline-none focus:border-[#0A62D6]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleImportCurl}
                className="h-8.5 px-3.5 rounded-xl bg-[#0A62D6] hover:bg-[#084EB0] text-white text-xs font-bold cursor-pointer"
              >
                Áp dụng từ cURL
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: CƠ BẢN */}
        {activeTab === "common" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tiêu đề Cronjob
                </label>
                <input
                  type="text"
                  value={formState.title}
                  onChange={(e) =>
                    setFormState({ ...formState, title: e.target.value })
                  }
                  placeholder="VD: Chốt bảng xếp hạng"
                  className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0A62D6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Đường dẫn URL <span className="text-rose-500">*</span>
                </label>
                <input
                  type="url"
                  value={formState.url}
                  onChange={(e) =>
                    setFormState({ ...formState, url: e.target.value })
                  }
                  placeholder="https://ten-mien.vercel.app/api/cron/..."
                  className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0A62D6]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 py-2">
              <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={formState.enabled}
                  onChange={(e) =>
                    setFormState({ ...formState, enabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0A62D6] cursor-pointer"
                />
                <span>Kích hoạt tác vụ (Enable job)</span>
              </label>

              <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={formState.saveResponses}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      saveResponses: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#0A62D6] cursor-pointer"
                />
                <span>Lưu nội dung phản hồi vào lịch sử</span>
              </label>
            </div>

            <CronJobScheduleSection
              key={scheduleKey}
              schedule={formState.schedule}
              onChange={(nextSchedule) =>
                setFormState({ ...formState, schedule: nextSchedule })
              }
            />
          </div>
        )}

        {/* TAB 2: THÔNG BÁO */}
        {activeTab === "notifications" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 p-4 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Gửi thông báo cho tôi khi...
              </h3>

              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <label className="inline-flex items-center gap-2.5 font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.onFailure}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          onFailure: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[#0A62D6] cursor-pointer"
                    />
                    <span>Việc thực thi Cronjob gặp lỗi</span>
                  </label>

                  {formState.onFailure && (
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Thông báo sau</span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={formState.onFailureCount}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            onFailureCount: Math.max(
                              1,
                              Number(e.target.value) || 1
                            ),
                          })
                        }
                        className="w-16 h-8 px-2 rounded-lg bg-white border border-slate-200 text-center font-bold tabular-nums"
                      />
                      <span className="text-slate-500">lần lỗi liên tiếp</span>
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.onSuccess}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        onSuccess: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#0A62D6] cursor-pointer"
                  />
                  <span>
                    Việc thực thi thành công trở lại sau khi từng bị lỗi trước đó
                  </span>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.onDisable}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        onDisable: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#0A62D6] cursor-pointer"
                  />
                  <span>
                    Cronjob bị hệ thống tự động tắt do lỗi quá nhiều lần liên tiếp
                  </span>
                </label>
              </div>

              <p className="text-[11px] text-slate-500">
                Thông báo sẽ được gửi qua email và các kênh thông báo đã cấu hình mặc định trên tài khoản cron-job.org.
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: NÂNG CAO */}
        {activeTab === "advanced" && (
          <div className="space-y-4">
            {/* HTTP Basic Auth */}
            <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
              <label className="inline-flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.authEnable}
                  onChange={(e) =>
                    setFormState({ ...formState, authEnable: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0A62D6] cursor-pointer"
                />
                <span>Yêu cầu xác thực HTTP (Basic Authentication)</span>
              </label>

              {formState.authEnable && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <input
                    type="text"
                    value={formState.authUser}
                    onChange={(e) =>
                      setFormState({ ...formState, authUser: e.target.value })
                    }
                    placeholder="Tên đăng nhập (Username)"
                    className="h-9.5 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                  />
                  <input
                    type="password"
                    value={formState.authPassword}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        authPassword: e.target.value,
                      })
                    }
                    placeholder="Mật khẩu (Password)"
                    className="h-9.5 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                  />
                </div>
              )}
            </div>

            {/* Custom Headers + Tùy chọn tự chèn CRON_SECRET */}
            <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  Headers gửi kèm Request
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-[11px] font-bold text-[#0A62D6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.useSystemCronSecret}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          useSystemCronSecret: e.target.checked,
                        })
                      }
                      className="w-3.5 h-3.5 accent-[#0A62D6] cursor-pointer"
                    />
                    <KeyRound className="w-3 h-3" />
                    <span>Tự động gắn khóa CRON_SECRET hệ thống</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddHeader}
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm Header</span>
                  </button>
                </div>
              </div>

              {formState.useSystemCronSecret && (
                <p className="text-[11px] text-slate-500">
                  Khi lưu hoặc chạy thử, máy chủ sẽ tự động chèn header{" "}
                  <code className="px-1 py-0.5 rounded bg-slate-100 font-mono">
                    Authorization: Bearer &lt;CRON_SECRET&gt;
                  </code>{" "}
                  mà không để lộ khóa bí mật ra trình duyệt.
                </p>
              )}

              {formState.headers.length > 0 && (
                <div className="space-y-2">
                  {formState.headers.map((header) => (
                    <div key={header.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={header.key}
                        onChange={(e) =>
                          handleUpdateHeader(header.id, "key", e.target.value)
                        }
                        placeholder="Key (VD: Authorization)"
                        className="w-1/3 h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                      />
                      <input
                        type="text"
                        value={header.value}
                        onChange={(e) =>
                          handleUpdateHeader(header.id, "value", e.target.value)
                        }
                        placeholder="Value"
                        className="flex-1 h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveHeader(header.id)}
                        className="w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Múi giờ, Method, Timeout, Body, Redirect */}
            <div className="rounded-2xl border border-slate-200 p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <TeacherSelect
                  label="Múi giờ (Time zone)"
                  size="sm"
                  searchable
                  searchPlaceholder="Tìm múi giờ..."
                  value={formState.schedule.timezone}
                  onChange={(val) =>
                    setFormState({
                      ...formState,
                      schedule: {
                        ...formState.schedule,
                        timezone: val,
                      },
                    })
                  }
                  options={TIMEZONE_SELECT_OPTIONS}
                />

                <TeacherSelect
                  label="Phương thức HTTP"
                  size="sm"
                  value={String(formState.requestMethod)}
                  onChange={(val) =>
                    setFormState({
                      ...formState,
                      requestMethod: Number(val) as CronJobOrgRequestMethodValue,
                    })
                  }
                  options={HTTP_METHOD_SELECT_OPTIONS}
                />

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Thời gian chờ tối đa (giây)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={formState.requestTimeout}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        requestTimeout: Math.max(
                          1,
                          Number(e.target.value) || 30
                        ),
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#0F172A] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nội dung gửi đi (Request body)
                </label>
                <textarea
                  rows={3}
                  value={formState.body}
                  onChange={(e) =>
                    setFormState({ ...formState, body: e.target.value })
                  }
                  placeholder='{"force": false}'
                  className="w-full p-3 rounded-xl bg-white border border-slate-200 font-mono text-xs focus:outline-none focus:border-[#0A62D6]"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.redirectSuccess}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      redirectSuccess: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#0A62D6] cursor-pointer"
                />
                <span>Coi mã chuyển hướng HTTP 3xx là thành công</span>
              </label>
            </div>
          </div>
        )}

        {/* Kết quả Chạy thử (Test Run) */}
        {testRunResult && (
          <div
            className={cn(
              "p-3.5 rounded-2xl border space-y-2 text-xs",
              testRunResult.ok
                ? "bg-emerald-50/70 border-emerald-200"
                : "bg-rose-50/70 border-rose-200"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-[#0F172A]">
                Kết quả Chạy thử: HTTP {testRunResult.httpStatus}{" "}
                {testRunResult.statusText}
              </div>
              <span className="font-semibold text-slate-600 tabular-nums">
                {testRunResult.durationMs}ms
              </span>
            </div>
            {testRunResult.errorMessage && (
              <p className="text-rose-700 font-medium">
                {testRunResult.errorMessage}
              </p>
            )}
            {testRunResult.responseBodyPreview && (
              <pre className="p-2.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] overflow-x-auto max-h-40">
                {testRunResult.responseBodyPreview}
              </pre>
            )}
          </div>
        )}
      </ModalBody>

      <ModalFooter className="justify-between flex-wrap gap-2">
        <button
          type="button"
          onClick={toggleCurlBox}
          className="inline-flex items-center gap-1.5 h-9.5 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Nhập từ cURL</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSaving || isTestingRun || !formState.url.trim()}
            onClick={() => onTestRun(formState)}
            className="inline-flex items-center gap-1.5 h-9.5 px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {isTestingRun ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>Chạy thử</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={onCancel}
            className="h-9.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            Đóng
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => onSubmit(formState)}
            className="inline-flex items-center gap-1.5 h-9.5 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#084EB0] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{editingJobId ? "Lưu thay đổi" : "Tạo Cronjob"}</span>
          </button>
        </div>
      </ModalFooter>
    </>
  );
}
