"use client";

import { ArrowLeft } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { AppRoutes } from "@/constants";
import { cn } from "@/lib/utils";
import { useStudentBackNavigation } from "../hooks/useStudentBackNavigation";

interface StudentBackButtonProps {
  fallbackHref?: string;
  label?: string;
  className?: string;
}

/**
 * Nút Quay lại dùng chung cho toàn bộ trang con của cổng học sinh.
 * - Có trang trước đó nội bộ trong cổng học sinh -> quay lại trang trước đó.
 * - Vào thẳng từ trang lạ / URL trực tiếp / F5 -> quay về Dashboard.
 */
export function StudentBackButton({
  fallbackHref = AppRoutes.STUDENT.DASHBOARD,
  label = "Quay lại",
  className,
}: StudentBackButtonProps) {
  const { handleBack } = useStudentBackNavigation(fallbackHref);

  return (
    <Button3D
      type="button"
      onClick={handleBack}
      variant="yellow"
      size="sm"
      className={cn(
        "h-8 sm:h-9 gap-1 sm:gap-1.5 px-3 sm:px-3.5 text-xs sm:text-sm tracking-wide flex-shrink-0 inline-flex items-center justify-center",
        className
      )}
    >
      <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
      <span>{label}</span>
    </Button3D>
  );
}
