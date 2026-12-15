import {
  COACHMARK_LAYOUT,
  ONBOARDING_BREAKPOINTS,
} from "../constants/tourConfig";
import { OnboardingPreferredSide } from "../constants/tourSteps";
import { SpotlightRect } from "../hooks/useOnboardingSpotlight";

export type ResolvedCoachmarkSide = "top" | "bottom" | "left" | "right" | "center";

export interface CoachmarkPlacement {
  side: ResolvedCoachmarkSide;
  top?: number;
  left?: number;
  width: number;
  /** Vị trí mũi tên dọc theo cạnh card (px tính từ trái hoặc trên) */
  arrowOffset: number;
  /** Tránh đè badge "Chạm vào đây!" nếu cùng nằm một phía */
  badgeSide: "top" | "bottom";
}

interface ComputeCoachmarkPlacementParams {
  targetRect: SpotlightRect | null;
  viewport: { width: number; height: number };
  cardWidth: number;
  cardHeight: number;
  preferredSide?: OnboardingPreferredSide;
  hasInteractiveBadge?: boolean;
}

export function computeCoachmarkPlacement({
  targetRect,
  viewport,
  cardWidth,
  cardHeight,
  preferredSide = "bottom",
  hasInteractiveBadge = false,
}: ComputeCoachmarkPlacementParams): CoachmarkPlacement {
  const isMobile =
    viewport.width < ONBOARDING_BREAKPOINTS.MOBILE_VIEWPORT_MAX_WIDTH;
  const margin = isMobile
    ? COACHMARK_LAYOUT.MOBILE_MARGIN
    : COACHMARK_LAYOUT.DESKTOP_MARGIN;
  const safeTop = isMobile ? COACHMARK_LAYOUT.MOBILE_SAFE_INSET : margin;
  const safeBottom = isMobile ? COACHMARK_LAYOUT.MOBILE_SAFE_INSET : margin;
  const baseGap = COACHMARK_LAYOUT.BASE_GAP;
  const badgeThreshold = COACHMARK_LAYOUT.INTERACTIVE_BADGE_THRESHOLD;
  const arrowPad = COACHMARK_LAYOUT.ARROW_EDGE_PADDING;

  if (!targetRect) {
    return {
      side: "center",
      width: cardWidth,
      arrowOffset: cardWidth / 2,
      badgeSide: "top",
    };
  }

  const targetCenterX = targetRect.left + targetRect.width / 2;
  const targetCenterY = targetRect.top + targetRect.height / 2;
  const targetBottom = targetRect.top + targetRect.height;

  const spaceBelow = viewport.height - safeBottom - targetBottom;
  const spaceAbove = targetRect.top - safeTop;
  const spaceRight = viewport.width - margin - (targetRect.left + targetRect.width);
  const spaceLeft = targetRect.left - margin;

  // Chọn phía ưu tiên sao cho sát phần tử nhất mà không vượt màn hình
  let side: ResolvedCoachmarkSide = "bottom";

  if (isMobile) {
    if (preferredSide === "top" && spaceAbove >= cardHeight + baseGap) {
      side = "top";
    } else if (preferredSide !== "top" && spaceBelow >= cardHeight + baseGap) {
      side = "bottom";
    } else if (spaceAbove >= cardHeight + baseGap) {
      side = "top";
    } else if (spaceBelow >= cardHeight + baseGap) {
      side = "bottom";
    } else {
      // Phần tử quá cao (vd: cả thẻ lớn): chọn phía nhiều khoảng trống hơn
      side = spaceBelow >= spaceAbove ? "bottom" : "top";
    }
  } else {
    const canRight = spaceRight >= cardWidth + baseGap;
    const canLeft = spaceLeft >= cardWidth + baseGap;
    const canBelow = spaceBelow >= cardHeight + baseGap;
    const canAbove = spaceAbove >= cardHeight + baseGap;

    if (preferredSide === "right" && canRight) side = "right";
    else if (preferredSide === "left" && canLeft) side = "left";
    else if (preferredSide === "top" && canAbove) side = "top";
    else if (preferredSide === "bottom" && canBelow) side = "bottom";
    else if (canBelow) side = "bottom";
    else if (canAbove) side = "top";
    else if (canRight) side = "right";
    else if (canLeft) side = "left";
    else side = spaceBelow >= spaceAbove ? "bottom" : "top";
  }

  // Đặt badge "Chạm vào đây!" ở phía đối diện để không bao giờ đè lên Coachmark
  let badgeSide: "top" | "bottom" = "top";
  let effectiveGap: number = baseGap;

  if (hasInteractiveBadge) {
    if (side === "top") {
      if (viewport.height - targetBottom > badgeThreshold) {
        badgeSide = "bottom";
      } else {
        badgeSide = "top";
        effectiveGap = COACHMARK_LAYOUT.INTERACTIVE_BADGE_GAP;
      }
    } else if (side === "bottom") {
      if (targetRect.top > badgeThreshold) {
        badgeSide = "top";
      } else {
        badgeSide = "bottom";
        effectiveGap = COACHMARK_LAYOUT.INTERACTIVE_BADGE_GAP;
      }
    } else {
      badgeSide = targetRect.top > badgeThreshold ? "top" : "bottom";
    }
  }

  let left = targetCenterX - cardWidth / 2;
  let top = targetBottom + effectiveGap;

  if (side === "bottom") {
    top = targetBottom + effectiveGap;
    left = targetCenterX - cardWidth / 2;
  } else if (side === "top") {
    top = targetRect.top - cardHeight - effectiveGap;
    left = targetCenterX - cardWidth / 2;
  } else if (side === "right") {
    left = targetRect.left + targetRect.width + effectiveGap;
    top = targetCenterY - cardHeight / 2;
  } else if (side === "left") {
    left = targetRect.left - cardWidth - effectiveGap;
    top = targetCenterY - cardHeight / 2;
  }

  const clampedLeft = Math.max(
    margin,
    Math.min(left, viewport.width - cardWidth - margin)
  );
  const clampedTop = Math.max(
    safeTop,
    Math.min(top, viewport.height - cardHeight - safeBottom)
  );

  const arrowOffset =
    side === "top" || side === "bottom"
      ? Math.max(arrowPad, Math.min(targetCenterX - clampedLeft, cardWidth - arrowPad))
      : Math.max(arrowPad, Math.min(targetCenterY - clampedTop, cardHeight - arrowPad));

  return {
    side,
    top: clampedTop,
    left: clampedLeft,
    width: cardWidth,
    arrowOffset,
    badgeSide,
  };
}
