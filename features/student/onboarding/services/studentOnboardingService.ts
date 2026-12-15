import { AppRoutes } from "@/constants";
import { ApiResponse } from "@/types/api";
import { ONBOARDING_UI_COPY } from "../constants/tourCopy";

interface CompleteOnboardingData {
  has_completed_onboarding: boolean;
}

export const studentOnboardingService = {
  async completeOnboarding(): Promise<CompleteOnboardingData> {
    const res = await fetch(AppRoutes.API.STUDENT.ONBOARDING_COMPLETE, {
      method: "POST",
    });
    const json = (await res.json()) as ApiResponse<CompleteOnboardingData>;
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.error || ONBOARDING_UI_COPY.errors.completeFailed);
    }
    return json.data;
  },
};
