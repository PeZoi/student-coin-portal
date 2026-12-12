import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Baloo_2, Nunito } from "next/font/google";
import { Toaster } from "sonner";
import { UserInitializer } from "@/features/shared/auth/components/UserInitializer";
import { PwaRegistrar } from "@/features/shared/pwa/components/PwaRegistrar";
import "./globals.css";

// Font tiêu đề hoạt hình 3D (Variable Font, hỗ trợ 100% tiếng Việt)
const baloo2 = Baloo_2({
  subsets: ["vietnamese"],
  variable: "--font-heading",
  display: "swap",
});

// Font nội dung thân thiện, bo tròn (Variable Font, hỗ trợ 100% tiếng Việt)
const nunito = Nunito({
  subsets: ["vietnamese"],
  variable: "--font-sans",
  display: "swap",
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
    statusBarStyle: "default",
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
