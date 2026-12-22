import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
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
    "Cổng học tập, tích xu, chăm sóc thú cưng và đổi quà dành cho học sinh và giáo viên.",
  appleWebApp: {
    capable: true,
    title: "Spark the Present",
    statusBarStyle: "black-translucent",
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
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
