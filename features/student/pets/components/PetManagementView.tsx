import { ArrowLeft, PawPrint } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { AppRoutes } from "@/constants";
import { DashboardBackgroundDecor } from "@/features/student/dashboard/components/DashboardBackgroundDecor";

export function PetManagementView() {
  return (
    <div className="relative w-full h-full flex-1 flex flex-col items-center justify-start px-3 sm:px-6 lg:px-8 pt-2 pb-6 min-h-0 overflow-hidden select-none">
      <DashboardBackgroundDecor />

      {/* Thanh đỉnh: Nút Quay lại đồng bộ với các trang khác */}
      <div className="relative z-30 w-full max-w-5xl flex items-center justify-between gap-2 mb-4 flex-shrink-0 pt-0.5 px-1 sm:px-2">
        <Button3D
          href={AppRoutes.STUDENT.DASHBOARD}
          variant="yellow"
          size="sm"
          className="h-8 sm:h-9 gap-1 sm:gap-1.5 px-3 sm:px-3.5 text-xs sm:text-sm tracking-wide flex-shrink-0 inline-flex items-center justify-center"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
          <span>Quay lại</span>
        </Button3D>
      </div>

      {/* Khu vực nội dung trống chờ phát triển */}
      <main className="relative z-10 w-full max-w-5xl flex-1 min-h-0 flex items-center justify-center">
        <div className="w-full max-w-md rounded-[28px] bg-[#1868CE]/80 backdrop-blur-md border-2 border-sky-200/50 shadow-[0_16px_40px_rgba(0,25,80,0.3)] p-8 text-center text-white font-heading">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-white/15 border border-sky-200/40 flex items-center justify-center text-amber-300">
            <PawPrint className="w-8 h-8" />
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-wide">
            Quản lý thú cưng
          </h1>
          <p className="text-sm text-sky-100/90 font-semibold mt-2">
            Tính năng đang được chuẩn bị và sẽ sớm ra mắt!
          </p>
        </div>
      </main>
    </div>
  );
}
