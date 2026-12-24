"use client";

import { memo } from "react";

/**
 * Header của trang Danh sách học sinh (Góc giáo viên)
 * - Đã lược bỏ nút Làm mới trùng lặp (giữ duy nhất 1 nút đồng bộ trên Toolbar)
 */
export const StudentRosterHeader = memo(function StudentRosterHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading tracking-tight">
            Danh sách học sinh
          </h1>
        </div>
        <p className="hidden sm:block text-sm sm:text-[15px] text-[#475569] mt-1">
          Theo dõi thông tin học sinh, tiến độ rèn luyện, ví xu tích lũy và hỗ trợ mã PIN.
        </p>
      </div>
    </div>
  );
});
