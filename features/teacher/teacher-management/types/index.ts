export type StaffRole = "teacher" | "super_teacher" | "admin";

export type ManageableStaffRole = "teacher" | "super_teacher";

export interface TeacherAssignedClassMeta {
  id: string;
  class_name: string;
  is_active: boolean;
}

export interface TeacherStaffItem {
  id: string;
  username: string;
  full_name: string;
  email: string | null;
  phone_zalo: string | null;
  role: ManageableStaffRole;
  is_active: boolean;
  is_deleted?: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
  lock_remaining_text?: string | null;
  assigned_classes: string[];
  assigned_class_ids: string[];
  assigned_class_items?: TeacherAssignedClassMeta[];
  last_login_at: string | null;
  last_login_at_iso?: string | null;
  created_at: string;
  created_at_iso?: string | null;
}

/**
 * Dữ liệu lớp học dùng trong Modal Phân công lớp (cũng dùng chung với manage-students)
 */
export interface AvailableClassItem {
  id: string;
  class_name: string;
  student_count: number;
  is_active?: boolean;
}

export type TeacherStatusFilter =
  | "all"
  | "active"
  | "inactive"
  | "locked"
  | "deleted";

export type TeacherRoleFilter = "all" | "teacher" | "super_teacher";

export type TeacherAssignmentFilter = "all" | "assigned" | "unassigned";

export type TeacherBatchAction =
  | "activate"
  | "deactivate"
  | "delete_soft"
  | "restore"
  | "delete_permanent"
  | "unlock_login";

export type TeacherSortField =
  | "full_name"
  | "assigned_classes"
  | "last_login_at"
  | "created_at";

export type SortDirection = "asc" | "desc" | "none";

export interface TeacherFormValues {
  full_name: string;
  username: string;
  password?: string;
  phone_zalo: string;
  email: string;
  role?: ManageableStaffRole;
}
