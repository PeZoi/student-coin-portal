import Image from "next/image";
import { DashboardBackgroundDecor } from "@/features/student/dashboard/components/DashboardBackgroundDecor";

interface AppSplashLoaderProps {
  message?: string;
  subtitle?: string;
}

/**
 * Màn hình chờ thương hiệu hiển thị tức thì khi mở PWA hoặc chuyển trang chính
 * - Thuần Server Component (0ms JS hydration) giúp xóa bỏ màn hình trắng lúc khởi động
 * - Dùng chung nền bầu trời & mây trang trí của Student Dashboard
 */
export function AppSplashLoader({
  message = "Chờ xíu nha, đang mở Spark the Present...",
  subtitle = "Bé chuẩn bị tích thật nhiều xu và chăm sóc thú cưng nhé!",
}: AppSplashLoaderProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-white select-none bg-[#1672EA] overflow-hidden"
      style={{
        backgroundImage: `
          radial-gradient(ellipse 130% 70% at 50% 105%, rgba(225, 248, 255, 0.92) 0%, rgba(140, 218, 255, 0.55) 30%, rgba(55, 165, 252, 0.2) 60%, transparent 80%),
          linear-gradient(180deg, #0C5FD6 0%, #1573EB 32%, #268DFF 68%, #4DB0FF 100%)
        `,
      }}
    >
      <DashboardBackgroundDecor />

      <div className="relative z-10 flex flex-col items-center gap-5 animate-in fade-in duration-200">
        {/* Logo thương hiệu */}
        <div className="relative flex items-center justify-center">
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-white/15 border border-white/25 shadow-[0_12px_32px_rgba(0,30,90,0.28)] flex items-center justify-center p-4 animate-[floatSlow_3s_ease-in-out_infinite]">
            <Image
              src="/logo.webp"
              alt="Spark the Present"
              width={104}
              height={104}
              priority
              unoptimized
              style={{ height: "auto" }}
              className="w-24 sm:w-28 object-contain drop-shadow-md"
            />
          </div>
        </div>

        {/* Vòng xoay + chữ thông báo */}
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#0A4CA8]/70 border border-sky-200/30 shadow-sm">
            <span className="w-4 h-4 rounded-full border-2 border-amber-300 border-t-transparent animate-spin" />
            <span className="font-heading font-bold text-sm sm:text-base tracking-wide text-white">
              {message}
            </span>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-sky-100/90 max-w-xs leading-relaxed">
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}
