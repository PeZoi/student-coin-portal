import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import { UserInitializer } from "@/features/shared/auth/components/UserInitializer";
import { PwaRegistrar } from "@/features/shared/pwa/components/PwaRegistrar";
import "./globals.css";

// Font tiêu đề hoạt hình 3D (Variable Font self-hosted, hỗ trợ 100% tiếng Việt)
const baloo2 = localFont({
  src: "./fonts/Baloo2-Variable.woff2",
  variable: "--font-heading",
  display: "swap",
  weight: "400 800",
});

// Font nội dung thân thiện, bo tròn (Variable Font self-hosted, hỗ trợ 100% tiếng Việt)
const nunito = localFont({
  src: "./fonts/Nunito-Variable.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "200 1000",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0A66D3",
};

export const metadata: Metadata = {
  applicationName: "Spark the Present",
  title: "Spark the Present",
  description:
    "Cổng học tập, tích xu Heo Đất, chăm sóc thú cưng và đổi quà dành cho học sinh và giáo viên.",
  appleWebApp: {
    capable: true,
    title: "Spark the Present",
    statusBarStyle: "black-translucent",
    startupImage: [
      {
        url: "/splash/iphone-16-pro-max.png",
        media:
          "(device-width: 440px) and (device-height: 956px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/iphone-16-pro.png",
        media:
          "(device-width: 402px) and (device-height: 874px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/iphone-15-pro-max.png",
        media:
          "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/iphone-15-pro.png",
        media:
          "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/iphone-14-plus.png",
        media:
          "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/iphone-14.png",
        media:
          "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/iphone-13-mini.png",
        media:
          "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/iphone-11-pro-max.png",
        media:
          "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
      },
      {
        url: "/splash/iphone-11.png",
        media:
          "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
      },
      {
        url: "/splash/iphone-se.png",
        media:
          "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
      },
      {
        url: "/splash/ipad-pro-13.png",
        media:
          "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
      },
      {
        url: "/splash/ipad-pro-11.png",
        media:
          "(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
      },
      {
        url: "/splash/ipad-air.png",
        media:
          "(device-width: 820px) and (device-height: 1180px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
      },
      {
        url: "/splash/ipad-mini.png",
        media:
          "(device-width: 768px) and (device-height: 1024px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
      },
      // Fallback cho các dòng iPhone/iPad kích thước mới trong tương lai
      "/splash/iphone-16-pro-max.png",
    ],
  },
  icons: {
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${baloo2.variable} ${nunito.variable} min-h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col font-sans">
        <PwaRegistrar />
        <Suspense fallback={null}>
          <UserInitializer />
        </Suspense>
        {children}
        <Toaster
          richColors
          position="top-right"
          style={{ marginTop: "env(safe-area-inset-top)" }}
        />
      </body>
    </html>
  );
}
