import { create } from "zustand";
import { persist } from "zustand/middleware";
import { TeacherAssignedClassItem } from "@/features/teacher/class-management/types";
import { teacherClassService } from "@/features/teacher/class-management/services/classService";

interface TeacherWorkspaceState {
  classes: TeacherAssignedClassItem[];
  selectedClassId: string | null;
  isLoading: boolean;
  error: string | null;
  setSelectedClassId: (id: string) => void;
  fetchMyClasses: (preferredClassId?: string | null) => Promise<void>;
  getSelectedClass: () => TeacherAssignedClassItem | null;
  resetWorkspace: () => void;
}

export const TEACHER_WORKSPACE_COOKIE_NAME = "teacher_selected_class_id";

let inFlightClassesPromise: Promise<void> | null = null;
let latestPreferredClassId: string | null = null;

function syncWorkspaceClassCookie(classId: string | null) {
  if (typeof document === "undefined") return;
  if (classId) {
    document.cookie = `${TEACHER_WORKSPACE_COOKIE_NAME}=${classId}; path=/; max-age=31536000; SameSite=Lax`;
  } else {
    document.cookie = `${TEACHER_WORKSPACE_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  }
}

/**
 * Store quản lý không gian làm việc (Workspace / Lớp phụ trách) của Giáo viên & Quản trị viên
 * - Tự động ghi nhớ lớp học đang chọn vào localStorage (persist)
 * - Tự động đồng bộ cookie teacher_selected_class_id để Server Components đọc được trực tiếp
 * - Tự động đồng bộ danh sách lớp học theo phân quyền (/api/teacher/my-classes)
 */
export const useTeacherWorkspaceStore = create<TeacherWorkspaceState>()(
  persist(
    (set, get) => ({
      classes: [],
      selectedClassId: null,
      isLoading: false,
      error: null,

      setSelectedClassId: (id: string) => {
        set({ selectedClassId: id });
        syncWorkspaceClassCookie(id);
      },

      fetchMyClasses: async (preferredClassId?: string | null) => {
        if (preferredClassId) {
          latestPreferredClassId = preferredClassId;
        }
        if (inFlightClassesPromise) {
          return inFlightClassesPromise;
        }

        set({ isLoading: true, error: null });
        inFlightClassesPromise = (async () => {
          try {
            const list = await teacherClassService.getMyClasses();
            const preferredId = latestPreferredClassId;
            latestPreferredClassId = null;
            const currentId = get().selectedClassId;

            const isPreferredValid =
              Boolean(preferredId) && list.some((c) => c.id === preferredId);
            const isValidCurrent = list.some((c) => c.id === currentId);

            const nextSelectedId = isPreferredValid
              ? preferredId
              : isValidCurrent
              ? currentId
              : list.length > 0
              ? list[0].id
              : null;

            set({
              classes: list,
              selectedClassId: nextSelectedId,
              isLoading: false,
            });
            syncWorkspaceClassCookie(nextSelectedId);
          } catch (err: unknown) {
            const error = err instanceof Error ? err : new Error(String(err));
            set({ error: error.message, isLoading: false });
          } finally {
            inFlightClassesPromise = null;
          }
        })();

        return inFlightClassesPromise;
      },

      getSelectedClass: () => {
        const { classes, selectedClassId } = get();
        return classes.find((c) => c.id === selectedClassId) || null;
      },

      resetWorkspace: () => {
        set({ classes: [], selectedClassId: null, error: null, isLoading: false });
        syncWorkspaceClassCookie(null);
        useTeacherWorkspaceStore.persist?.clearStorage();
      },
    }),
    {
      name: "teacher-workspace-storage",
      partialize: (state) => ({ selectedClassId: state.selectedClassId }),
      onRehydrateStorage: () => (state) => {
        if (state?.selectedClassId) {
          syncWorkspaceClassCookie(state.selectedClassId);
        }
      },
    }
  )
);
