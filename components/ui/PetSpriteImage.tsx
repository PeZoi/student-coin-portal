"use client";

import { useState, type SyntheticEvent } from "react";
import Image, { type ImageProps } from "next/image";
import { getPetSpriteFallbackUrls, normalizeSpriteTier } from "@/constants";

export interface PetSpriteImageProps extends Omit<ImageProps, "src"> {
  spriteId: number;
  spriteTier?: number | null;
  onResolvedTier?: (spriteId: number, tier: number) => void;
}

/**
 * Component hiển thị ảnh sprite Pokémon qua GitHub raw CDN (PokeAPI/sprites):
 * - Nếu DB đã lưu `spriteTier` (0..5), tải THẲNG đúng URL đó (0 request 404).
 * - Nếu chưa có hoặc nguồn cũ bị lỗi, tự fallback tuần tự qua 6 tầng:
 *   scarlet-violet -> legends-za -> sword-shield -> bdsp -> showdown -> other/home
 * - Khi ảnh load thành công, gọi `onResolvedTier(spriteId, tier)` để form lưu đúng tier vào DB.
 */
export function PetSpriteImage({
  spriteId,
  spriteTier,
  onResolvedTier,
  alt,
  onError,
  onLoad,
  unoptimized = true,
  ...rest
}: PetSpriteImageProps) {
  const urls = getPetSpriteFallbackUrls(spriteId);
  const initialTier = normalizeSpriteTier(spriteTier);

  const [attemptState, setAttemptState] = useState<{
    spriteId: number;
    initialTier: number;
    tier: number;
  }>({ spriteId, initialTier, tier: initialTier });

  const tier =
    attemptState.spriteId === spriteId &&
    attemptState.initialTier === initialTier
      ? attemptState.tier
      : initialTier;
  const safeTier = Math.min(tier, urls.length - 1);
  const currentSrc = urls[safeTier];

  const handleError = (event: SyntheticEvent<HTMLImageElement, Event>) => {
    if (safeTier < urls.length - 1) {
      setAttemptState({ spriteId, initialTier, tier: safeTier + 1 });
      return;
    }
    onError?.(event);
  };

  const handleLoad = (event: SyntheticEvent<HTMLImageElement, Event>) => {
    onResolvedTier?.(spriteId, safeTier);
    onLoad?.(event);
  };

  return (
    <Image
      {...rest}
      src={currentSrc}
      alt={alt}
      unoptimized={unoptimized}
      onError={handleError}
      onLoad={handleLoad}
    />
  );
}
