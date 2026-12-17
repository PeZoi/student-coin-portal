import { Suspense } from "react";
import { Metadata } from "next";
import { requireTeacher } from "@/lib/auth/guard";
import { getTeacherRewardRequestsServer } from "@/features/teacher/reward-management/services/rewardServerService";
import { resolveTeacherActiveClassIdFastServer } from "@/features/teacher/submission-management/services/submissionServerService";
import { TeacherRewardsView } from "@/features/teacher/reward-management";
import { RewardsSkeleton } from "@/features/teacher/reward-management/components/RewardsSkeleton";

export const metadata: Metadata = {
  title: "Đổi Quà | Góc Giáo Viên",
  description: "Duyệt yêu cầu đổi quà và quản lý danh mục quà tặng trong lớp học",
};

interface RewardsPageProps {
  searchParams?: Promise<{
    month?: string;
    year?: string;
    classId?: string;
  }>;
}

/**
 * Server Container nạp dữ liệu ban đầu trực tiếp trên máy chủ
 * - Tối ưu 0ms độ trễ mạng client (Quy tắc 9 AGENTS.md)
 * - Tự động nhận diện lớp học đang chọn qua ?classId= hoặc Cookie hoặc lớp phụ trách đầu tiên
 * - Tự động nhận diện tháng / năm hiện tại theo thời gian thực hoặc đọc từ searchParams
 * - Xác thực quyền giáo viên qua requireTeacher()
 */
async function RewardsDataContainer({ searchParams }: RewardsPageProps) {
  const [session, resolvedParams] = await Promise.all([
    requireTeacher(),
    searchParams ?? Promise.resolve({} as { month?: string; year?: string; classId?: string }),
  ]);

  const now = new Date();
  const currentYear: number | "all" =
    resolvedParams.year === "all"
      ? "all"
      : resolvedParams.year
      ? parseInt(resolvedParams.year, 10) || now.getFullYear()
      : now.getFullYear();
  const maxAllowedMonth =
    currentYear === "all" || currentYear === now.getFullYear()
      ? now.getMonth() + 1
      : 12;
  const currentMonth: number | "all" =
    resolvedParams.month === "all"
      ? "all"
      : resolvedParams.month
      ? Math.min(
          maxAllowedMonth,
          Math.max(1, parseInt(resolvedParams.month, 10) || maxAllowedMonth)
        )
      : maxAllowedMonth;

  // 1. Xác định lớp học đang chọn: Ưu tiên ?classId= từ URL -> Cookie -> lớp đầu tiên
  const activeClassId = await resolveTeacherActiveClassIdFastServer(
    session,
    resolvedParams.classId
  );

  // 2. Tải danh sách yêu cầu đổi quà của đúng lớp đó trên server
  const initialRequests = await getTeacherRewardRequestsServer(session, {
    month: currentMonth === "all" ? undefined : currentMonth,
    year: currentYear === "all" ? undefined : currentYear,
    classId: activeClassId,
  });

  return (
    <TeacherRewardsView
      initialRequests={initialRequests}
      initialMonth={currentMonth}
      initialYear={currentYear}
      initialClassId={activeClassId}
    />
  );
}

/**
 * Page Component siêu mỏng (Thin Page Pattern - Quy tắc 1 AGENTS.md)
 * - Sử dụng Streaming Suspense với pure Server Component Skeleton
 */
export default function RewardsPage(props: RewardsPageProps) {
  return (
    <Suspense fallback={<RewardsSkeleton />}>
      <RewardsDataContainer searchParams={props.searchParams} />
    </Suspense>
  );
}
