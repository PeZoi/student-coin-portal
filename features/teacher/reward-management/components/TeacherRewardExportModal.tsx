"use client";

import { useState, useMemo } from "react";
import {
  FileSpreadsheet,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  Layers,
  Loader2,
  RotateCcw,
  Info,
  Check,
} from "lucide-react";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { ExchangeRequestStatus } from "@/constants/rewards";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";
import { useTeacherRewardsContext } from "../contexts/TeacherRewardsContext";
import {
  ExchangeExportStatus,
  TeacherExchangeRequestItem,
} from "../types";
import {
  buildDefaultRewardExportBaseName,
  sanitizeRewardExcelFileName,
} from "../utils/rewardHelpers";

interface StatusOptionItem {
  value: ExchangeExportStatus;
  title: string;
  description: string;
  icon: typeof CheckCircle2;
  activeClass: string;
  iconClass: string;
  badgeClass: string;
  checkBgClass: string;
}

const STATUS_EXPORT_OPTIONS: readonly StatusOptionItem[] = [
  {
    value: ExchangeRequestStatus.COMPLETED,
    title: "Đơn đã duyệt",
    description: "Phù hợp để in danh sách trao quà & ký nhận",
    icon: CheckCircle2,
    activeClass: "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/15",
    iconClass: "bg-emerald-100 text-emerald-700",
    badgeClass: "bg-emerald-100 text-emerald-800",
    checkBgClass: "bg-emerald-600 border-emerald-600 text-white",
  },
  {
    value: ExchangeRequestStatus.PENDING,
    title: "Đơn chờ duyệt",
    description: "Tổng hợp các yêu cầu học sinh đang chờ cô xử lý",
    icon: Clock,
    activeClass: "border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/15",
    iconClass: "bg-amber-100 text-amber-700",
    badgeClass: "bg-amber-100 text-amber-800",
    checkBgClass: "bg-amber-600 border-amber-600 text-white",
  },
  {
    value: ExchangeRequestStatus.REJECTED,
    title: "Đơn đã từ chối",
    description: "Kèm đầy đủ lý do từ chối để đối soát hoàn xu",
    icon: XCircle,
    activeClass: "border-rose-500 bg-rose-50/70 ring-2 ring-rose-500/15",
    iconClass: "bg-rose-100 text-rose-700",
    badgeClass: "bg-rose-100 text-rose-800",
    checkBgClass: "bg-rose-600 border-rose-600 text-white",
  },
];

/**
 * Modal cấu hình Xuất Excel danh sách Đổi quà Heo Đất
 * - Cho phép chọn nhiều trạng thái cùng lúc (multi-select)
 * - Khi chọn đủ toàn bộ các nhóm có dữ liệu -> tự động kích hoạt chế độ "Tất cả đang lọc"
 * - Tự tính trước số đơn, tổng tiền & tổng xu sẽ xuất + cho phép đổi tên file trực tiếp (.xlsx)
 */
export function TeacherRewardExportModal() {
  const {
    isExportModalOpen: isOpen,
    handleCloseExportModal: onClose,
    exportSource,
    sortedRequests,
    selectedRequests,
    statusFilter,
    activeClassId,
    selectedMonth,
    selectedYear,
    isExportingExcel,
    handleConfirmExportExcel,
  } = useTeacherRewardsContext();

  const sourceList: TeacherExchangeRequestItem[] =
    exportSource === "selected" ? selectedRequests : sortedRequests;

  const { scopeStats, availableStatuses } = useMemo(() => {
    const map: Record<
      "all" | ExchangeExportStatus,
      { count: number; vnd: number; coins: number }
    > = {
      all: { count: 0, vnd: 0, coins: 0 },
      completed: { count: 0, vnd: 0, coins: 0 },
      pending: { count: 0, vnd: 0, coins: 0 },
      rejected: { count: 0, vnd: 0, coins: 0 },
    };

    for (const r of sourceList) {
      const vnd = r.amount_vnd || 0;
      const coins = r.coins_to_exchange || 0;
      map.all.count += 1;
      map.all.vnd += vnd;
      map.all.coins += coins;

      if (
        r.status === ExchangeRequestStatus.COMPLETED ||
        r.status === ExchangeRequestStatus.PENDING ||
        r.status === ExchangeRequestStatus.REJECTED
      ) {
        map[r.status].count += 1;
        map[r.status].vnd += vnd;
        map[r.status].coins += coins;
      }
    }

    const available = STATUS_EXPORT_OPTIONS.map((o) => o.value).filter(
      (s) => map[s].count > 0
    );

    return { scopeStats: map, availableStatuses: available };
  }, [sourceList]);

  const activeClassName = useMemo(() => {
    if (!activeClassId || activeClassId === "all") return undefined;
    return useTeacherWorkspaceStore
      .getState()
      .classes.find((c) => c.id === activeClassId)?.class_name;
  }, [activeClassId]);

  // Khởi tạo danh sách trạng thái thông minh theo bộ lọc hiện tại trên bảng
  const [selectedStatuses, setSelectedStatuses] = useState<
    ExchangeExportStatus[]
  >(() => {
    if (
      statusFilter !== "all" &&
      scopeStats[statusFilter].count > 0
    ) {
      return [statusFilter];
    }
    return availableStatuses;
  });

  const [nowSnapshot] = useState(() => new Date());

  // Tự động coi là "Tất cả" khi mọi nhóm trạng thái có dữ liệu đều đã được chọn
  const isAllSelected =
    availableStatuses.length > 0 &&
    availableStatuses.every((s) => selectedStatuses.includes(s));

  const defaultFileNameForSelection = useMemo(
    () =>
      buildDefaultRewardExportBaseName({
        className: activeClassName,
        month: selectedMonth,
        year: selectedYear,
        statuses: selectedStatuses,
        isAllSelected,
        now: nowSnapshot,
      }),
    [
      activeClassName,
      selectedMonth,
      selectedYear,
      selectedStatuses,
      isAllSelected,
      nowSnapshot,
    ]
  );

  const [customFileName, setCustomFileName] = useState<string>(
    defaultFileNameForSelection
  );
  const [hasEditedFileName, setHasEditedFileName] = useState(false);

  // Tính live tổng số đơn, VNĐ và xu khớp với các trạng thái đang chọn
  const activeStats = useMemo(() => {
    let count = 0;
    let vnd = 0;
    let coins = 0;
    for (const s of selectedStatuses) {
      count += scopeStats[s].count;
      vnd += scopeStats[s].vnd;
      coins += scopeStats[s].coins;
    }
    return { count, vnd, coins };
  }, [selectedStatuses, scopeStats]);

  if (!isOpen) return null;

  const previewFinalFileName = sanitizeRewardExcelFileName(
    customFileName,
    defaultFileNameForSelection
  );

  const periodDescription =
    selectedMonth === "all"
      ? selectedYear === "all"
        ? "Tất cả các kỳ"
        : `Cả năm ${selectedYear}`
      : selectedYear === "all"
        ? `Tháng ${selectedMonth} (mọi năm)`
        : `Tháng ${selectedMonth}/${selectedYear}`;

  const syncDefaultFileName = (
    nextStatuses: ExchangeExportStatus[],
    nextIsAll: boolean
  ) => {
    if (hasEditedFileName) return;
    setCustomFileName(
      buildDefaultRewardExportBaseName({
        className: activeClassName,
        month: selectedMonth,
        year: selectedYear,
        statuses: nextStatuses,
        isAllSelected: nextIsAll,
        now: nowSnapshot,
      })
    );
  };

  const handleSelectAll = () => {
    if (availableStatuses.length === 0) return;
    setSelectedStatuses(availableStatuses);
    syncDefaultFileName(availableStatuses, true);
  };

  const handleToggleStatus = (status: ExchangeExportStatus) => {
    if (scopeStats[status].count === 0) return;

    const exists = selectedStatuses.includes(status);
    const nextStatuses = exists
      ? selectedStatuses.filter((s) => s !== status)
      : [...selectedStatuses, status];

    const nextIsAll =
      availableStatuses.length > 0 &&
      availableStatuses.every((s) => nextStatuses.includes(s));

    setSelectedStatuses(nextStatuses);
    syncDefaultFileName(nextStatuses, nextIsAll);
  };

  const handleResetDefaultFileName = () => {
    setHasEditedFileName(false);
    setCustomFileName(defaultFileNameForSelection);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeStats.count === 0 || isExportingExcel) return;
    await handleConfirmExportExcel({
      statuses: selectedStatuses,
      isAllSelected,
      source: exportSource,
      customFileName,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="xl">
      <form onSubmit={handleSubmit}>
        <ModalHeader
          icon={
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          }
          title="Xuất Danh Sách Đổi Quà (.xlsx)"
          description={
            <span>
              Nguồn:{" "}
              <strong>
                {exportSource === "selected"
                  ? `${sourceList.length} đơn đang chọn`
                  : `${sourceList.length} đơn đang lọc trong bảng`}
              </strong>{" "}
              • {activeClassName ?? "Tất cả lớp"} • {periodDescription}
            </span>
          }
          onClose={onClose}
        />

        <ModalBody className="p-5 space-y-4">
          {/* 1. Chọn nhóm đơn muốn xuất (hỗ trợ chọn nhiều, chọn full tự bật Tất cả) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                1. Chọn nhóm đơn muốn xuất Excel
              </span>
              <span className="text-[11px] text-slate-500">
                Có thể chọn nhiều loại cùng lúc
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Thẻ Tất cả đang lọc (tự sáng khi chọn full tất cả các nhóm có dữ liệu) */}
              <button
                type="button"
                disabled={scopeStats.all.count === 0}
                onClick={handleSelectAll}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
                  isAllSelected
                    ? "border-[#0A62D6] bg-blue-50/70 ring-2 ring-[#0A62D6]/15"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                )}
              >
                <div className="w-8 h-8 rounded-lg bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0 mt-0.5">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#0F172A] truncate">
                      Tất cả đang lọc
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={cn(
                          "text-[11px] font-bold px-2 py-0.5 rounded-full",
                          scopeStats.all.count === 0
                            ? "bg-slate-100 text-slate-500"
                            : "bg-blue-100 text-[#0A62D6]"
                        )}
                      >
                        {scopeStats.all.count} đơn
                      </span>
                      <span
                        className={cn(
                          "w-4 h-4 rounded-sm border flex items-center justify-center transition-colors",
                          isAllSelected
                            ? "bg-[#0A62D6] border-[#0A62D6] text-white"
                            : "bg-white border-slate-300"
                        )}
                      >
                        {isAllSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    Xuất toàn bộ các nhóm đơn đang có trong bảng
                  </p>
                </div>
              </button>

              {/* 3 thẻ trạng thái con (multi-select) */}
              {STATUS_EXPORT_OPTIONS.map((option) => {
                const Icon = option.icon;
                const count = scopeStats[option.value].count;
                const isSelected = selectedStatuses.includes(option.value);
                const isDisabled = count === 0;

                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleToggleStatus(option.value)}
                    className={cn(
                      "p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
                      isSelected
                        ? option.activeClass
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    )}
                  >
                    <div
                      className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                        option.iconClass
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#0F172A] truncate">
                          {option.title}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={cn(
                              "text-[11px] font-bold px-2 py-0.5 rounded-full",
                              isDisabled
                                ? "bg-slate-100 text-slate-500"
                                : option.badgeClass
                            )}
                          >
                            {count} đơn
                          </span>
                          <span
                            className={cn(
                              "w-4 h-4 rounded-sm border flex items-center justify-center transition-colors",
                              isSelected
                                ? option.checkBgClass
                                : "bg-white border-slate-300"
                            )}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {option.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Tóm tắt số liệu sẽ xuất */}
          <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 flex items-start gap-2.5 text-xs text-blue-950">
            <Info className="w-4 h-4 text-[#0A62D6] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              {activeStats.count > 0 ? (
                <>
                  <p>
                    Sẽ xuất{" "}
                    <strong className="text-[#0A62D6]">
                      {activeStats.count} yêu cầu
                    </strong>{" "}
                    {isAllSelected
                      ? "(Tất cả đang lọc)"
                      : `(${selectedStatuses.length} nhóm đã chọn)`}{" "}
                    • Tổng giá trị:{" "}
                    <strong>
                      {activeStats.vnd.toLocaleString("vi-VN")} đ
                    </strong>{" "}
                    ({activeStats.coins.toLocaleString("vi-VN")} xu).
                  </p>
                  <p className="text-[11px] text-blue-800/80">
                    File Excel tự động hiển thị cột Trạng thái và Lý do từ chối (nếu có) để tiện đối soát.
                  </p>
                </>
              ) : (
                <p className="text-amber-800 font-semibold">
                  Vui lòng chọn ít nhất 1 nhóm đơn có dữ liệu để xuất Excel.
                </p>
              )}
            </div>
          </div>

          {/* 3. Đổi tên file Excel */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="reward-export-filename"
                className="text-xs font-bold text-slate-700"
              >
                2. Tên file tải về
              </label>
              {hasEditedFileName && (
                <button
                  type="button"
                  onClick={handleResetDefaultFileName}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0A62D6] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Tên mặc định</span>
                </button>
              )}
            </div>

            <div className="flex items-stretch rounded-xl border border-slate-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#0A62D6]/20 focus-within:border-[#0A62D6] transition-all">
              <input
                id="reward-export-filename"
                type="text"
                value={customFileName}
                onChange={(e) => {
                  setHasEditedFileName(true);
                  setCustomFileName(e.target.value);
                }}
                placeholder={defaultFileNameForSelection}
                className="flex-1 min-w-0 px-3.5 py-2 text-xs font-medium text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
              />
              <span className="px-3 py-2 bg-slate-100 border-l border-slate-200 text-xs font-bold text-slate-600 flex items-center select-none shrink-0">
                .xlsx
              </span>
            </div>

            <p className="text-[11px] text-slate-500 truncate">
              File lưu về: <strong className="text-slate-700">{previewFinalFileName}</strong>
            </p>
          </div>
        </ModalBody>

        <ModalFooter className="flex items-center justify-end gap-2.5 p-4 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isExportingExcel}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all border border-slate-200 cursor-pointer shadow-2xs disabled:opacity-50"
          >
            Hủy bỏ
          </button>

          <button
            type="submit"
            disabled={activeStats.count === 0 || isExportingExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-98 disabled:opacity-50 disabled:pointer-events-none"
          >
            {isExportingExcel ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang tạo file...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Tải xuống Excel ({activeStats.count})</span>
              </>
            )}
          </button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
