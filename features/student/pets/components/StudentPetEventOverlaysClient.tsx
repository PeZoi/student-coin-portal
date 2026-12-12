"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useSWRConfig } from "swr";
import { CACHE_KEYS } from "@/constants";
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
  const { mutate } = useSWRConfig();
  const [isGachaOpen, setIsGachaOpen] = useState(
    initialEvents.shouldShowStarterGacha
  );
  const [hasClaimedStarter, setHasClaimedStarter] = useState(false);
  const [pendingEvolutions, setPendingEvolutions] = useState<
    UnseenEvolutionItem[]
  >(initialEvents.unseenEvolutions);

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

  if (isGachaOpen) {
    return (
      <StarterPetGachaModal
        isOpen={isGachaOpen}
        onClaimed={handleStarterClaimed}
        onClose={handleCloseGacha}
      />
    );
  }

  if (pendingEvolutions.length > 0) {
    return (
      <PetEvolutionCelebrationModal
        evolutions={pendingEvolutions}
        onAcknowledged={handleEvolutionAcknowledged}
        onFinish={handleFinishEvolutions}
      />
    );
  }

  return null;
}
