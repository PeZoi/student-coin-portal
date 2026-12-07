import { Metadata } from "next";
import { Suspense } from "react";
import { UserRole } from "@/constants";
import { requireAuth } from "@/lib/auth/guard";
import {
  AI_LOGS_DEFAULT_PAGE,
  AI_LOGS_DEFAULT_PAGE_SIZE,
  AI_LOGS_DEFAULT_RANGE,
  AI_LOGS_DEFAULT_TAB,
} from "@/features/admin/ai-logs/constants";
import { getAdminAiLogsServer } from "@/features/admin/ai-logs/services/aiLogsServerService";
import { AdminAiLogsView } from "@/features/admin/ai-logs/components/AdminAiLogsView";
import { AiLogsPageSkeleton } from "@/features/admin/ai-logs/components/AiLogsSkeleton";

export const metadata: Metadata = {
  title: "Nhật ký AI Chấm bài | Góc Giáo Viên",
  description:
    "Theo dõi chi phí token, tốc độ phản hồi, nội dung Prompt thực tế đã gửi và tỷ lệ AI bắt nhầm.",
};

/**
 * Server Container tải trực tiếp trang đầu tiên của Nhật ký AI từ Supabase (0ms độ trễ client)
 */
async function AiLogsDataContainer() {
  await requireAuth([UserRole.ADMIN]);
  const initialData = await getAdminAiLogsServer({
    tab: AI_LOGS_DEFAULT_TAB,
    page: AI_LOGS_DEFAULT_PAGE,
    pageSize: AI_LOGS_DEFAULT_PAGE_SIZE,
    search: "",
    status: "all",
    submissionType: "all",
    triggerSource: "all",
    range: AI_LOGS_DEFAULT_RANGE,
    errorType: "all",
    severity: "all",
  });

  return <AdminAiLogsView initialData={initialData} />;
}

/**
 * Thin Page Pattern với Streaming Suspense & Pure Server Skeleton
 */
export default function AiLogsPage() {
  return (
    <Suspense fallback={<AiLogsPageSkeleton />}>
      <AiLogsDataContainer />
    </Suspense>
  );
}
