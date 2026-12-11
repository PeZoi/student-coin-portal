import { FileCheck2, Gift, Settings2, Trophy } from "lucide-react";
import { TeacherNotificationCategory } from "../types";

export function renderTeacherNotificationCategoryIcon(
  category: TeacherNotificationCategory,
  className = "w-4 h-4"
) {
  switch (category) {
    case "submission":
      return <FileCheck2 className={className} />;
    case "reward":
      return <Gift className={className} />;
    case "leaderboard":
      return <Trophy className={className} />;
    default:
      return <Settings2 className={className} />;
  }
}
