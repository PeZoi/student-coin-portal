"use client";

import Image from "next/image";
import { Coins, Info, RotateCcw, Search, X } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import { formatDate } from "@/lib/date";
import {
  cn,
  formatNumberInput,
  onlyNumberKeyDown,
  parseFormattedNumber,
} from "@/lib/utils";
import { useInitStudentCoinsModal } from "../../hooks/useInitStudentCoinsModal";

/**
 * Modal Khởi tạo / cập nhật nhanh số dư xu cho từng học sinh trong lớp đang chọn
 * - Không gọi thêm API khi mở (dùng trực tiếp dữ liệu Roster đã có trong bộ nhớ -> 0ms)
 * - Ưu tiên học sinh có số dư 0 xu lên đầu để dễ rà soát
 * - Bấm TAB để nhảy trực tiếp xuống ô nhập của học sinh tiếp theo
 */
export function InitStudentCoinsModal() {
  const {
    currentClassName,
    searchQuery,
    setSearchQuery,
    coinInputs,
    filteredStudents,
    totalStudents,
    zeroBalanceCount,
    changedCount,
    isSaving,
    handleCoinChange,
    handleCoinBlur,
    handleResetAll,
    handleSave,
    handleClose,
  } = useInitStudentCoinsModal();

  return (
    <Modal
      isOpen
      onClose={handleClose}
      disabled={isSaving}
      maxWidth="3xl"
      closeOnBackdrop={!isSaving && changedCount === 0}
    >
      <ModalHeader
        icon={<Coins className="w-5 h-5" />}
        title="Khởi tạo xu học sinh"
        description={
          <span>
            Lớp <strong className="text-slate-800">{currentClassName}</strong> •{" "}
            {totalStudents} học sinh
            {zeroBalanceCount > 0 && (
              <>
                {" "}
                •{" "}
                <strong className="text-amber-700">
                  {zeroBalanceCount} em đang 0 xu
                </strong>{" "}
                (đã xếp lên đầu)
              </>
            )}
          </span>
        }
        onClose={handleClose}
        disabled={isSaving}
      />

      <ModalBody className="space-y-3.5 p-4 sm:p-5">
        {/* Thanh tìm kiếm + Gợi ý phím TAB */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh theo họ tên hoặc SĐT phụ huynh..."
              disabled={isSaving}
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
            />
            {searchQuery && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setSearchQuery("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="w-6 h-6 absolute right-2 top-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {changedCount > 0 && (
            <button
              type="button"
              tabIndex={-1}
              onClick={handleResetAll}
              disabled={isSaving}
              className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>
          )}
        </div>

        {/* Ghi chú mẹo TAB */}
        <div className="rounded-xl bg-blue-50/80 border border-blue-200/80 px-3.5 py-2 flex items-center gap-2 text-xs text-blue-900">
          <Info className="w-4 h-4 text-[#0A62D6] shrink-0" />
          <span>
            Mẹo: Nhấn phím{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-white border border-blue-200 font-mono text-[11px] font-bold text-[#0A62D6] shadow-2xs">
              TAB
            </kbd>{" "}
            để chuyển nhanh xuống ô nhập xu của học sinh tiếp theo.
          </span>
        </div>

        {/* Bảng 3 cột: Thông tin học sinh | Ngày vào lớp | Xu khởi tạo */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
          <Table containerClassName="max-h-[52dvh] overflow-y-auto overscroll-contain teacher-scrollbar">
            <TableHeader className="sticky top-0 z-10 shadow-2xs">
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-2.5 sm:px-4">Thông tin học sinh</TableHead>
                <TableHead
                  align="center"
                  className="w-36 hidden sm:table-cell whitespace-nowrap"
                >
                  Ngày vào lớp
                </TableHead>
                <TableHead align="right" className="w-32 sm:w-56 px-2.5 sm:px-4 whitespace-nowrap">
                  Xu khởi tạo
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="py-10 px-4 text-center text-sm text-slate-500"
                    >
                      Không tìm thấy học sinh phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((st, index) => {
                    const rawVal =
                      coinInputs[st.id] ?? formatNumberInput(st.current_coins);
                    const parsedVal =
                      rawVal.trim() === ""
                        ? st.current_coins
                        : parseFormattedNumber(rawVal);
                    const delta = parsedVal - st.current_coins;
                    const isModified = delta !== 0;
                    const isZeroBalance = st.current_coins === 0;
                    const joinedText = st.joined_at_iso
                      ? formatDate(st.joined_at_iso, "dd/MM/yyyy")
                      : "—";

                    return (
                      <tr
                        key={st.id}
                        className={cn(
                          "transition-colors",
                          isModified
                            ? "bg-blue-50/45"
                            : isZeroBalance
                              ? "bg-amber-50/35"
                              : "hover:bg-slate-50/80"
                        )}
                      >
                        {/* Cột 1: Thông tin học sinh */}
                        <td className="py-2.5 px-2.5 sm:px-4">
                          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                            <div className="relative w-7 h-7 sm:w-9 sm:h-9 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                              <Image
                                src={st.avatar_url}
                                alt={st.full_name}
                                fill
                                sizes="36px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <StudentDisplayName
                                  name={st.full_name}
                                  className="text-xs sm:text-sm font-bold text-[#0F172A] truncate"
                                />
                                {isZeroBalance && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                                    0 xu
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-2">
                                <span>{st.phone_zalo || "Chưa có SĐT"}</span>
                                <span className="sm:hidden text-slate-300">
                                  •
                                </span>
                                <span className="sm:hidden">{joinedText}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Cột 2: Ngày vào lớp */}
                        <td className="py-2.5 px-3 text-center text-xs font-medium text-slate-600 tabular-nums hidden sm:table-cell">
                          {joinedText}
                        </td>

                        {/* Cột 3: Input nhập xu khởi tạo */}
                        <td className="py-2.5 px-2.5 sm:px-4">
                          <div className="flex flex-col items-end gap-1">
                            <div className="relative w-full max-w-[160px]">
                              <input
                                type="text"
                                inputMode="numeric"
                                autoFocus={index === 0}
                                value={rawVal}
                                disabled={isSaving}
                                onFocus={(e) => e.currentTarget.select()}
                                onKeyDown={onlyNumberKeyDown}
                                onChange={(e) =>
                                  handleCoinChange(st.id, e.target.value)
                                }
                                onBlur={() =>
                                  handleCoinBlur(st.id, st.current_coins)
                                }
                                aria-label={`Xu khởi tạo cho ${st.full_name}`}
                                className={cn(
                                  "w-full h-9 pl-3 pr-8 rounded-xl border text-right text-sm font-bold tabular-nums transition-all focus:outline-none focus:ring-2",
                                  isModified
                                    ? "border-[#0A62D6] bg-white text-[#0A62D6] focus:ring-[#0A62D6]/25"
                                    : "border-slate-300 bg-white text-[#0F172A] focus:border-[#0A62D6] focus:ring-[#0A62D6]/20"
                                )}
                              />
                              <span className="text-[11px] font-bold text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                                xu
                              </span>
                            </div>

                            {isModified && (
                              <span
                                className={cn(
                                  "text-[10px] font-extrabold tabular-nums",
                                  delta > 0
                                    ? "text-emerald-600"
                                    : "text-rose-600"
                                )}
                              >
                                {delta > 0 ? "+" : ""}
                                {delta.toLocaleString("vi-VN")} xu (cũ:{" "}
                                {st.current_coins.toLocaleString("vi-VN")})
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
            </TableBody>
          </Table>
        </div>
      </ModalBody>

      <ModalFooter
        leftNode={
          <span className="text-xs font-semibold text-slate-600">
            {changedCount > 0 ? (
              <>
                Đã thay đổi{" "}
                <strong className="text-[#0A62D6]">{changedCount}</strong> học
                sinh
              </>
            ) : (
              "Chưa có thay đổi nào"
            )}
          </span>
        }
        cancelLabel="Đóng"
        onCancel={handleClose}
        cancelDisabled={isSaving}
        submitLabel="Lưu khởi tạo"
        submittingLabel="Đang lưu..."
        onSubmit={() => void handleSave()}
        isSubmitting={isSaving}
        submitDisabled={changedCount === 0}
      />
    </Modal>
  );
}
