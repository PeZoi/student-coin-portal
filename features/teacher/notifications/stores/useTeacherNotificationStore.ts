import { create } from "zustand";
import { INITIAL_TEACHER_NOTIFICATIONS_MOCK } from "../constants";
import { TeacherNotificationItem } from "../types";

interface TeacherNotificationStoreState {
  notifications: TeacherNotificationItem[];
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
}

export const useTeacherNotificationStore =
  create<TeacherNotificationStoreState>((set) => ({
    notifications: INITIAL_TEACHER_NOTIFICATIONS_MOCK,
    markAsRead: (id) =>
      set((state) => ({
        notifications: state.notifications.map((item) =>
          item.id === id ? { ...item, isRead: true } : item
        ),
      })),
    markAllAsRead: () =>
      set((state) => ({
        notifications: state.notifications.map((item) => ({
          ...item,
          isRead: true,
        })),
      })),
  }));
