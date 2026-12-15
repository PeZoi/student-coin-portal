"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSWRConfig } from "swr";
import { AppRoutes, CACHE_KEYS } from "@/constants";
import { useStudentOnboardingStore } from "@/features/student/onboarding/stores/useStudentOnboardingStore";
import { invalidateSwrKeys } from "@/lib/cache/swrCache";
import { StudentPetOverlayEvents, UnseenEvolutionItem } from "../types";
import { PetEvolutionCelebrationModal } from "./PetEvolutionCelebrationModal";
import { StarterPetGachaModal } from "./StarterPetGachaModal";

interface StudentPetEventOverlaysClientProps {
  initialEvents: StudentPetOverlayEvents;
}

export function StudentPetEventOverlaysClient({
  initialEvents,
}: StudentPetEventOverlaysClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { mutate } = useSWRConfig();

  const storeHasCompletedOnboarding = useStudentOnboardingStore(
    (s) => s.hasCompletedOnboarding
  );
  const pendingStarterGachaAfterOnboarding = useStudentOnboardingStore(
    (s) => s.pendingStarterGachaAfterOnboarding
  );
  const syncServerOnboardingStatus = useStudentOnboardingStore(
    (s) => s.syncServerOnboardingStatus
  );
  const clearPendingStarterGacha = useStudentOnboardingStore(
    (s) => s.clearPendingStarterGacha
  );

  const hasCompletedOnboarding =
    storeHasCompletedOnboarding ?? initialEvents.hasCompletedOnboarding;

  const [isGachaOpen, setIsGachaOpen] = useState(
    initialEvents.hasCompletedOnboarding && initialEvents.shouldShowStarterGacha
  );
  const [hasClaimedStarter, setHasClaimedStarter] = useState(false);
  const [pendingEvolutions, setPendingEvolutions] = useState<
    UnseenEvolutionItem[]
  >(initialEvents.unseenEvolutions);

  // Đồng bộ trạng thái onboarding từ Server vào store dùng chung
  useEffect(() => {
    syncServerOnboardingStatus({
      hasCompletedOnboarding: initialEvents.hasCompletedOnboarding,
      shouldShowStarterGacha: initialEvents.shouldShowStarterGacha,
    });
  }, [
    initialEvents.hasCompletedOnboarding,
    initialEvents.shouldShowStarterGacha,
    syncServerOnboardingStatus,
  ]);

  // Chờ điều hướng về đúng Trang chủ (/student) xong mới bật popup Gacha nhận Thú cưng tân thủ
  useEffect(() => {
    if (
      !pendingStarterGachaAfterOnboarding ||
      pathname !== AppRoutes.STUDENT.DASHBOARD
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      clearPendingStarterGacha();
      setIsGachaOpen(true);
    }, 220);

    return () => window.clearTimeout(timer);
  }, [pendingStarterGachaAfterOnboarding, pathname, clearPendingStarterGacha]);

  const handleStarterClaimed = () => {
    // Chỉ làm mới SWR cache; trì hoãn router.refresh() đến lúc học sinh tự bấm tắt modal
    // để Server Component không trả về null và tự đóng modal ngay sau khi nhận quà.
    setHasClaimedStarter(true);
    void invalidateSwrKeys(mutate, [
      CACHE_KEYS.PETS.STUDENT_BAG,
      CACHE_KEYS.PETS.STUDENT_SHOP,
      CACHE_KEYS.PETS.TEACHER_STATS,
    ]);
  };

  const handleCloseGacha = () => {
    setIsGachaOpen(false);
    if (hasClaimedStarter) {
      router.refresh();
    }
  };

  const handleEvolutionAcknowledged = (studentPetId: string) => {
    setPendingEvolutions((prev) =>
      prev.filter((item) => item.studentPetId !== studentPetId)
    );
    void invalidateSwrKeys(mutate, [
      CACHE_KEYS.PETS.STUDENT_BAG,
      CACHE_KEYS.PETS.STUDENT_SHOP,
    ]);
    router.refresh();
  };

  const handleFinishEvolutions = () => {
    setPendingEvolutions([]);
  };

  return (
    <>
      {hasCompletedOnboarding && isGachaOpen && (
        <StarterPetGachaModal
          isOpen={isGachaOpen}
          onClaimed={handleStarterClaimed}
          onClose={handleCloseGacha}
        />
      )}

      {hasCompletedOnboarding && !isGachaOpen && pendingEvolutions.length > 0 && (
        <PetEvolutionCelebrationModal
          evolutions={pendingEvolutions}
          onAcknowledged={handleEvolutionAcknowledged}
          onFinish={handleFinishEvolutions}
        />
      )}
    </>
  );
}
