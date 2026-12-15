"use client";

import React from "react";
import { StudentOnboardingProvider } from "../contexts/StudentOnboardingContext";
import { OnboardingCoachmarkCard } from "./OnboardingCoachmarkCard";
import { OnboardingReplayMenuModal } from "./OnboardingReplayMenuModal";
import { OnboardingSpotlightOverlay } from "./OnboardingSpotlightOverlay";
import { OnboardingWelcomeModal } from "./OnboardingWelcomeModal";

export function StudentOnboardingController() {
  return (
    <StudentOnboardingProvider>
      <OnboardingWelcomeModal />
      <OnboardingReplayMenuModal />
      <OnboardingSpotlightOverlay />
      <OnboardingCoachmarkCard />
    </StudentOnboardingProvider>
  );
}
