"use client";

import { useCallback, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppRoutes } from "@/constants";

/**
 * Lưu lịch sử điều hướng nội bộ trong cổng học sinh trên bộ nhớ phiên JS hiện tại.
 * - Khi người dùng chuyển trang nội bộ trong /student/* (Link / router.push / router.back),
 *   stack giữ nguyên nên nút Quay lại quay đúng về trang trước đó.
 * - Khi người dùng vào thẳng từ trang lạ (Google, Zalo, dán URL, mở tab mới, F5)
 *   hoặc từ phân hệ khác (/login, /teacher/*), stack bắt đầu lại từ rỗng nên nút Quay lại
 *   sẽ đưa an toàn về Dashboard thay vì quay ngược ra trang lạ.
 */
const studentRouteStack: string[] = [];

function recordStudentRoute(pathname: string) {
  const length = studentRouteStack.length;

  if (length === 0) {
    studentRouteStack.push(pathname);
    return;
  }

  // Tránh ghi trùng khi re-render hoặc React StrictMode chạy effect 2 lần
  if (studentRouteStack[length - 1] === pathname) {
    return;
  }

  // Khi người dùng bấm nút Back (trình duyệt hoặc UI), pop phần tử hiện tại khỏi stack
  if (length >= 2 && studentRouteStack[length - 2] === pathname) {
    studentRouteStack.pop();
    return;
  }

  studentRouteStack.push(pathname);
}

function canGoBackInsideStudentPortal(currentPathname: string): boolean {
  const length = studentRouteStack.length;
  return length >= 2 && studentRouteStack[length - 1] === currentPathname;
}

/**
 * Theo dõi đường dẫn nội bộ cổng học sinh — chỉ gắn 1 lần trong app/student/layout.tsx
 */
export function useStudentRouteTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    recordStudentRoute(pathname);
  }, [pathname]);

  useEffect(() => {
    return () => {
      studentRouteStack.length = 0;
    };
  }, []);
}

/**
 * Hook điều hướng cho các nút "Quay lại" phía học sinh:
 * - Nếu có trang trước đó trong cùng phiên cổng học sinh -> router.back()
 * - Nếu vào thẳng từ trang lạ / tab mới / reload / ngoài cổng học sinh -> về Dashboard
 */
export function useStudentBackNavigation(
  fallbackHref: string = AppRoutes.STUDENT.DASHBOARD
) {
  const router = useRouter();
  const pathname = usePathname();

  const handleBack = useCallback(() => {
    if (pathname && canGoBackInsideStudentPortal(pathname)) {
      router.back();
      return;
    }

    router.replace(fallbackHref);
  }, [fallbackHref, pathname, router]);

  return { handleBack };
}
