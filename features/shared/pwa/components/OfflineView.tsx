"use client";

import Image from "next/image";
import { RefreshCw, WifiOff } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";

export function OfflineView() {
  const handleRetry = () => {
    window.location.reload();
  };

  return (
    <div
      className="min-h-dvh w-full flex flex-col items-center justify-center px-4 py-8 pt-safe pb-safe text-white antialiased"
      style={{
        backgroundImage:
          "linear-gradient(180deg, #0C5FD6 0%, #1573EB 45%, #268DFF 100%)",
      }}
    >
      <div className="w-full max-w-md rounded-[28px] bg-white/95 border-4 border-sky-200/90 shadow-[0_24px_60px_rgba(0,25,80,0.35)] p-6 sm:p-8 text-center text-slate-800 space-y-5">
        <div className="flex justify-center">
          <div className="relative w-20 h-20 rounded-2xl bg-[#0C5FD6] p-2 shadow-md flex items-center justify-center">
            <Image
              src="/icons/icon-192x192.png"
              alt="Spark the Present"
              width={64}
              height={64}
              unoptimized
              style={{ height: "auto" }}
              className="w-16 rounded-xl object-contain"
            />
            <span className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-amber-400 border-2 border-white text-[#451A03] flex items-center justify-center shadow-sm">
              <WifiOff className="w-4 h-4" />
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="font-heading font-black text-xl sm:text-2xl text-[#0F172A]">
            Mất kết nối mạng rồi!
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">
            Thiết bị hiện chưa có Wi-Fi hoặc 4G/5G. Vui lòng kiểm tra lại kết nối
            Internet rồi nhấn nút bên dưới để tiếp tục nhé.
          </p>
        </div>

        <Button3D
          type="button"
          variant="blue"
          size="md"
          fullWidth
          onClick={handleRetry}
          className="gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Thử kết nối lại</span>
        </Button3D>
      </div>
    </div>
  );
}
