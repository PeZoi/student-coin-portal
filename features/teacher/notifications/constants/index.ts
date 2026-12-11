import { AppRoutes } from "@/constants/routes";
import {
  TeacherNotificationCategory,
  TeacherNotificationItem,
} from "../types";

export const TEACHER_NOTIFICATION_CATEGORY_META: Record<
  TeacherNotificationCategory,
  {
    label: string;
    badgeClass: string;
    iconBoxClass: string;
  }
> = {
  submission: {
    label: "Bài nộp",
    badgeClass: "bg-blue-50 text-[#0A62D6] border-blue-200/80",
    iconBoxClass: "bg-blue-50 text-[#0A62D6] border-blue-200/80",
  },
  reward: {
    label: "Đổi quà",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
    iconBoxClass: "bg-amber-50 text-amber-600 border-amber-200/80",
  },
  system: {
    label: "Hệ thống",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    iconBoxClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export const INITIAL_TEACHER_NOTIFICATIONS_MOCK: TeacherNotificationItem[] = [
  {
    id: "tn-1",
    category: "submission",
    title: "Có 4 bài tập mới đang chờ duyệt",
    message:
      "Học sinh lớp 1A vừa nộp bài \"Viết đoạn văn tả ngôi trường của em\". Vui lòng kiểm tra và duyệt thưởng xu.",
    className: "Lớp 1A",
    targetUrl: AppRoutes.TEACHER.SUBMISSIONS,
    createdAtLabel: "5 phút trước",
    isRead: false,
  },
  {
    id: "tn-2",
    category: "reward",
    title: "Đơn đổi quà Heo Đất mới từ Nguyễn Minh Khang",
    message:
      "Yêu cầu quy đổi 10.000 xu nhận tiền mặt (50.000đ) đang chờ giáo viên xác nhận trao thưởng.",
    className: "Lớp 1A",
    targetUrl: AppRoutes.TEACHER.REWARDS,
    createdAtLabel: "18 phút trước",
    isRead: false,
  },
  {
    id: "tn-4",
    category: "submission",
    title: "Trợ lý AI gặp lỗi khi chấm 1 bài nộp",
    message:
      "Bài làm của Trần Gia Hân chưa thể chấm tự động do ảnh mờ. Hệ thống đã xếp hàng thử lại hoặc bạn có thể chấm tay.",
    className: "Lớp 2A",
    targetUrl: AppRoutes.TEACHER.SUBMISSIONS,
    createdAtLabel: "3 giờ trước",
    isRead: true,
  },
  {
    id: "tn-5",
    category: "system",
    title: "Hoàn tất dọn dẹp dữ liệu định kỳ",
    message:
      "Đã dọn sạch 12 ảnh bài làm quá hạn và 28 bản ghi nhật ký cũ theo quy định lưu trữ.",
    targetUrl: AppRoutes.TEACHER.AUDIT_LOGS,
    createdAtLabel: "Hôm qua",
    isRead: true,
  },
];
