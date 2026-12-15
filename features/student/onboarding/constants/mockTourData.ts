import {
  MissionSubmissionType,
  StudentMissionStatus,
} from "@/constants/missions";
import { MissionItem } from "@/features/student/missions/types";
import { ONBOARDING_UI_COPY } from "./tourCopy";

export const DEMO_TOUR_MISSION_ID = "__tour_demo_mission__";

/**
 * Bài tập mẫu an toàn dùng duy nhất trong lúc chạy Hướng Dẫn Tân Thủ
 * khi lớp của học sinh chưa có bài tập chờ nộp nào.
 */
export const DEMO_TOUR_MISSION: MissionItem = {
  id: DEMO_TOUR_MISSION_ID,
  title: ONBOARDING_UI_COPY.demoMission.title,
  description: ONBOARDING_UI_COPY.demoMission.description,
  submissionType: MissionSubmissionType.SUBJECTIVE_WRITING,
  minRewardCoins: 50,
  maxRewardCoins: 100,
  rewardCoins: 100,
  studentStatus: StudentMissionStatus.ASSIGNED,
  status: "pending",
  assignedAt: "2026-12-01T08:00:00.000Z",
  dueAt: "2099-12-31T23:59:00.000Z",
  submittedAt: null,
  completedAt: null,
  isActive: true,
  allowLateSubmission: true,
  enableAiGrading: true,
  isLate: false,
  isOverdue: false,
  isArchived: false,
  canSubmit: true,
  canResubmit: false,
  latestSubmission: null,
  isCompleted: false,
};
