"use client";

import { useId } from "react";
import { useIsPwaOrTouch, useMediaQuery } from "@/hooks/useMediaQuery";

/**
 * Trang trí bầu trời nền cho cổng Học sinh:
 * - Mobile / Tablet cảm ứng / PWA: Dùng mây vector gradient siêu nhẹ (0 feTurbulence / 0 blur) để tải tức thì và không nóng máy.
 * - Desktop trình duyệt (>= 1024px, không phải PWA/touch): Khôi phục mây xốp thực tế (feTurbulence + feDisplacementMap + sương mù mềm)
 *   kèm cô lập layer GPU (`transform-gpu will-change-transform`) để rasterize 1 lần và trôi mượt mà.
 */
export function DashboardBackgroundDecor() {
  const uid = useId().replace(/:/g, "");
  const isPwaOrTouch = useIsPwaOrTouch();
  const isDesktopWidth = useMediaQuery("(min-width: 1024px)");
  const useRichClouds = Boolean(isDesktopWidth && !isPwaOrTouch);

  const cloudNoiseLeftId = `realCloudNoiseLeft-${uid}`;
  const cloudMistLeftId = `realCloudMistLeft-${uid}`;
  const cloudCoreLeftId = `cloudCoreLeft-${uid}`;
  const cloudBaseLeftId = `cloudBaseLeft-${uid}`;
  const starLeftId = `realStarLeft-${uid}`;

  const cloudNoiseRightId = `realCloudNoiseRight-${uid}`;
  const cloudMistRightId = `realCloudMistRight-${uid}`;
  const cloudCoreRightId = `cloudCoreRight-${uid}`;
  const cloudBaseRightId = `cloudBaseRight-${uid}`;
  const starRightId = `realStarRight-${uid}`;

  const mistSoftFilterId = `mistSoftFilter-${uid}`;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0">
      {/* Soft Ambient Radiance / Glow Spots (radial-gradient -> 0 GPU blur cost) */}
      <div
        className="absolute -top-16 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(125,211,252,0.32) 0%, rgba(125,211,252,0.09) 50%, transparent 72%)",
        }}
      />
      <div
        className="hidden sm:block absolute top-1/4 left-10 w-96 h-96 rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, rgba(147,197,253,0.24) 0%, transparent 70%)",
        }}
      />
      <div
        className="hidden sm:block absolute top-1/3 right-10 w-96 h-96 rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, rgba(103,232,249,0.24) 0%, transparent 70%)",
        }}
      />

      {/* ========================================================================= */}
      {/* 1. CLOUD 1 (TRÁI): Desktop Browser = mây xốp feTurbulence; Mobile/PWA = vector nhẹ */}
      {/* ========================================================================= */}
      <div className="absolute top-[36%] -left-16 sm:-left-12 lg:top-4 lg:-left-12 xl:left-0 w-72 sm:w-80 md:w-96 lg:w-[480px] h-40 sm:h-44 lg:h-64 pointer-events-none animate-float-slow transform-gpu will-change-transform">
        <svg viewBox="0 0 460 220" className="w-full h-full overflow-visible" fill="none">
          <defs>
            {useRichClouds && (
              <>
                <filter
                  id={cloudNoiseLeftId}
                  x="-40%"
                  y="-40%"
                  width="180%"
                  height="180%"
                >
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.016"
                    numOctaves="4"
                    result="cloudNoise"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="cloudNoise"
                    scale="26"
                    xChannelSelector="R"
                    yChannelSelector="G"
                    result="displaced"
                  />
                  <feGaussianBlur
                    in="displaced"
                    stdDeviation="5"
                    result="softCloud"
                  />
                </filter>

                <filter
                  id={cloudMistLeftId}
                  x="-30%"
                  y="-30%"
                  width="160%"
                  height="160%"
                >
                  <feGaussianBlur stdDeviation="14" />
                </filter>
              </>
            )}

            <radialGradient id={cloudCoreLeftId} cx="48%" cy="40%" r="60%">
              <stop
                offset="0%"
                stopColor="#FFFFFF"
                stopOpacity={useRichClouds ? "0.98" : "0.96"}
              />
              <stop
                offset={useRichClouds ? "45%" : "52%"}
                stopColor={useRichClouds ? "#F8FBFF" : "#F2F8FF"}
                stopOpacity={useRichClouds ? "0.94" : "0.88"}
              />
              <stop
                offset={useRichClouds ? "75%" : "82%"}
                stopColor={useRichClouds ? "#E2F0FD" : "#DCEEFF"}
                stopOpacity={useRichClouds ? "0.65" : "0.45"}
              />
              <stop offset="100%" stopColor="#BFE0FF" stopOpacity="0" />
            </radialGradient>

            <linearGradient id={cloudBaseLeftId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity={useRichClouds ? "0" : "0.05"} />
              <stop offset={useRichClouds ? "55%" : "60%"} stopColor="#D4EAFF" stopOpacity={useRichClouds ? "0.35" : "0.32"} />
              <stop offset="100%" stopColor="#A5D0FC" stopOpacity={useRichClouds ? "0.7" : "0.58"} />
            </linearGradient>

            <linearGradient id={starLeftId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF9A6" />
              <stop offset="45%" stopColor="#FFC820" />
              <stop offset="100%" stopColor="#FF8500" />
            </linearGradient>
          </defs>

          <g
            filter={useRichClouds ? `url(#${cloudMistLeftId})` : undefined}
            opacity={useRichClouds ? "0.65" : "0.5"}
          >
            <ellipse cx="230" cy="120" rx="175" ry="55" fill="#E0EFFF" />
            <circle cx="160" cy="95" r="75" fill={useRichClouds ? "#FFFFFF" : "#EEF6FF"} />
            <circle cx="250" cy="85" r="80" fill={useRichClouds ? "#FFFFFF" : "#EEF6FF"} />
            <circle cx="320" cy="115" r="65" fill="#E8F4FF" />
          </g>

          <g filter={useRichClouds ? `url(#${cloudNoiseLeftId})` : undefined}>
            <ellipse cx="230" cy="130" rx="160" ry="46" fill={`url(#${cloudBaseLeftId})`} />
            <ellipse cx="230" cy="115" rx="155" ry="44" fill={`url(#${cloudCoreLeftId})`} />
            <circle cx="120" cy="118" r="48" fill={`url(#${cloudCoreLeftId})`} />
            <circle cx="175" cy="92" r="60" fill={`url(#${cloudCoreLeftId})`} />
            <circle cx="245" cy="78" r="68" fill={`url(#${cloudCoreLeftId})`} />
            <circle cx="315" cy="98" r="56" fill={`url(#${cloudCoreLeftId})`} />
            <circle cx="365" cy="122" r="42" fill={`url(#${cloudCoreLeftId})`} />

            <ellipse
              cx="240"
              cy="88"
              rx={useRichClouds ? "110" : "108"}
              ry={useRichClouds ? "40" : "38"}
              fill="#FFFFFF"
              opacity={useRichClouds ? "0.88" : "0.72"}
            />
            <circle
              cx="195"
              cy="82"
              r={useRichClouds ? "42" : "40"}
              fill="#FFFFFF"
              opacity={useRichClouds ? "0.92" : "0.78"}
            />
            <circle
              cx="260"
              cy="76"
              r={useRichClouds ? "46" : "44"}
              fill="#FFFFFF"
              opacity={useRichClouds ? "0.92" : "0.78"}
            />
          </g>
        </svg>

        {/* 3D Golden Star nhô lên từ đám mây */}
        <div className="absolute top-2 right-12 sm:right-16 w-9 h-9 sm:w-11 sm:h-11 animate-soft-twinkle">
          <svg viewBox="0 0 40 40" className="w-full h-full drop-shadow-[0_4px_10px_rgba(255,160,0,0.48)]">
            <path
              d="M 20 2 Q 20 20 38 20 Q 20 20 20 38 Q 20 20 2 20 Q 20 20 20 2 Z"
              fill={`url(#${starLeftId})`}
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <circle cx="20" cy="20" r="2.5" fill="#FFFFFF" />
          </svg>
        </div>

        <div className="absolute top-5 right-4 text-yellow-200 text-sm font-black animate-pulse">✦</div>
        <div className="absolute bottom-4 left-10 text-sky-200 text-xs font-black">✦</div>
      </div>

      {/* ========================================================================= */}
      {/* 2. CLOUD 2 (PHẢI): Desktop Browser = mây xốp feTurbulence; Mobile/PWA = vector nhẹ */}
      {/* ========================================================================= */}
      <div className="absolute top-[76%] -right-16 sm:-right-12 lg:top-4 lg:-right-12 xl:right-0 w-72 sm:w-88 md:w-96 lg:w-[500px] h-42 sm:h-46 lg:h-68 pointer-events-none animate-float-reverse transform-gpu will-change-transform">
        <svg viewBox="0 0 480 230" className="w-full h-full overflow-visible" fill="none">
          <defs>
            {useRichClouds && (
              <>
                <filter
                  id={cloudNoiseRightId}
                  x="-40%"
                  y="-40%"
                  width="180%"
                  height="180%"
                >
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.015"
                    numOctaves="4"
                    result="cloudNoise"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="cloudNoise"
                    scale="28"
                    xChannelSelector="R"
                    yChannelSelector="G"
                    result="displaced"
                  />
                  <feGaussianBlur
                    in="displaced"
                    stdDeviation="5"
                    result="softCloud"
                  />
                </filter>

                <filter
                  id={cloudMistRightId}
                  x="-30%"
                  y="-30%"
                  width="160%"
                  height="160%"
                >
                  <feGaussianBlur stdDeviation="15" />
                </filter>
              </>
            )}

            <radialGradient id={cloudCoreRightId} cx="50%" cy="38%" r="62%">
              <stop
                offset="0%"
                stopColor="#FFFFFF"
                stopOpacity={useRichClouds ? "0.98" : "0.96"}
              />
              <stop
                offset={useRichClouds ? "48%" : "52%"}
                stopColor={useRichClouds ? "#F8FBFF" : "#F2F8FF"}
                stopOpacity={useRichClouds ? "0.94" : "0.88"}
              />
              <stop
                offset={useRichClouds ? "78%" : "82%"}
                stopColor={useRichClouds ? "#E2F0FD" : "#DCEEFF"}
                stopOpacity={useRichClouds ? "0.65" : "0.45"}
              />
              <stop offset="100%" stopColor="#BFE0FF" stopOpacity="0" />
            </radialGradient>

            <linearGradient id={cloudBaseRightId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity={useRichClouds ? "0" : "0.05"} />
              <stop offset={useRichClouds ? "55%" : "60%"} stopColor="#D4EAFF" stopOpacity={useRichClouds ? "0.35" : "0.32"} />
              <stop offset="100%" stopColor="#A5D0FC" stopOpacity={useRichClouds ? "0.7" : "0.58"} />
            </linearGradient>

            <linearGradient id={starRightId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF9A6" />
              <stop offset="45%" stopColor="#FFC820" />
              <stop offset="100%" stopColor="#FF8500" />
            </linearGradient>
          </defs>

          <g
            filter={useRichClouds ? `url(#${cloudMistRightId})` : undefined}
            opacity={useRichClouds ? "0.65" : "0.5"}
          >
            <ellipse cx="240" cy="125" rx="185" ry="58" fill="#E0EFFF" />
            <circle cx="150" cy="100" r="75" fill={useRichClouds ? "#FFFFFF" : "#EEF6FF"} />
            <circle cx="240" cy="88" r="82" fill={useRichClouds ? "#FFFFFF" : "#EEF6FF"} />
            <circle cx="330" cy="108" r="72" fill="#E8F4FF" />
          </g>

          <g filter={useRichClouds ? `url(#${cloudNoiseRightId})` : undefined}>
            <ellipse cx="240" cy="135" rx="170" ry="48" fill={`url(#${cloudBaseRightId})`} />
            <ellipse cx="240" cy="120" rx="165" ry="46" fill={`url(#${cloudCoreRightId})`} />
            <circle cx="115" cy="124" r="48" fill={`url(#${cloudCoreRightId})`} />
            <circle cx="170" cy="96" r="64" fill={`url(#${cloudCoreRightId})`} />
            <circle cx="248" cy="80" r="72" fill={`url(#${cloudCoreRightId})`} />
            <circle cx="325" cy="102" r="60" fill={`url(#${cloudCoreRightId})`} />
            <circle cx="380" cy="126" r="44" fill={`url(#${cloudCoreRightId})`} />

            <ellipse
              cx="250"
              cy="92"
              rx={useRichClouds ? "118" : "116"}
              ry={useRichClouds ? "42" : "40"}
              fill="#FFFFFF"
              opacity={useRichClouds ? "0.88" : "0.72"}
            />
            <circle
              cx="205"
              cy="86"
              r={useRichClouds ? "45" : "42"}
              fill="#FFFFFF"
              opacity={useRichClouds ? "0.92" : "0.78"}
            />
            <circle
              cx="270"
              cy="80"
              r={useRichClouds ? "48" : "46"}
              fill="#FFFFFF"
              opacity={useRichClouds ? "0.92" : "0.78"}
            />
          </g>
        </svg>

        {/* Hero 3D Golden Star Burst */}
        <div className="absolute top-1 left-12 sm:left-16 w-10 h-10 sm:w-12 sm:h-12 animate-soft-twinkle">
          <svg viewBox="0 0 44 44" className="w-full h-full drop-shadow-[0_6px_14px_rgba(255,160,0,0.52)]">
            <path
              d="M 22 2 Q 22 22 42 22 Q 22 22 22 42 Q 22 22 2 22 Q 22 22 22 2 Z"
              fill={`url(#${starRightId})`}
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <circle cx="22" cy="22" r="3" fill="#FFFFFF" />
            <circle cx="22" cy="22" r="1.5" fill="#FFE082" />
          </svg>
        </div>

        <div className="absolute top-10 right-10 sm:right-14 w-7 h-7 sm:w-8 sm:h-8 animate-pulse">
          <svg viewBox="0 0 36 36" className="w-full h-full drop-shadow-[0_3px_8px_rgba(255,160,0,0.4)]">
            <path
              d="M 18 2 Q 18 18 34 18 Q 18 18 18 34 Q 18 18 2 18 Q 18 18 18 2 Z"
              fill={`url(#${starRightId})`}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        <div className="absolute top-16 right-16 w-3 h-2 bg-gradient-to-br from-cyan-300 to-sky-500 rounded-sm rotate-24 shadow-sm opacity-75" />
        <div className="absolute top-2 right-20 text-yellow-200 text-base font-black animate-pulse">✦</div>
      </div>

      {/* ========================================================================= */}
      {/* 3. BACKGROUND DISTANT SOFT MIST (Desktop Browser = GaussianBlur sương mù thật; còn lại = gradient nhẹ) */}
      {/* ========================================================================= */}
      {useRichClouds ? (
        <div className="hidden lg:block absolute bottom-8 left-[18%] w-64 h-32 opacity-45 animate-float-slow pointer-events-none transform-gpu will-change-transform">
          <svg viewBox="0 0 240 120" className="w-full h-full" fill="none">
            <defs>
              <filter
                id={mistSoftFilterId}
                x="-20%"
                y="-20%"
                width="140%"
                height="140%"
              >
                <feGaussianBlur stdDeviation="16" />
              </filter>
            </defs>
            <g filter={`url(#${mistSoftFilterId})`}>
              <ellipse cx="120" cy="70" rx="90" ry="30" fill="#D6ECFF" />
              <circle cx="80" cy="55" r="35" fill="#FFFFFF" />
              <circle cx="125" cy="45" r="42" fill="#FFFFFF" />
              <circle cx="165" cy="58" r="32" fill="#FFFFFF" />
            </g>
          </svg>
        </div>
      ) : (
        <div
          className="hidden lg:block absolute bottom-8 left-[18%] w-72 h-36 opacity-45 animate-float-slow pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(255,255,255,0.85) 0%, rgba(214,236,255,0.4) 55%, transparent 78%)",
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* 4. FLOATING FESTIVE CONFETTI PARTICLES ACROSS THE SKY */}
      {/* ========================================================================= */}
      <div className="hidden sm:flex absolute top-[48%] left-2 sm:left-4 flex-col items-center gap-4 opacity-75">
        <div className="text-yellow-100 text-sm font-black animate-pulse">✦</div>
        <div className="w-2.5 h-3.5 bg-gradient-to-br from-orange-400 to-amber-500 rounded-sm rotate-12 shadow-sm" />
        <div className="w-2 h-2 bg-sky-200 rounded-full shadow-sm" />
      </div>

      <div className="hidden sm:flex absolute top-[45%] right-2 sm:right-4 flex-col items-center gap-3 opacity-75">
        <div className="w-3 h-2 bg-gradient-to-br from-rose-400 to-pink-500 rounded-sm -rotate-45 shadow-sm" />
        <div className="text-amber-200 text-base font-black animate-pulse">✦</div>
        <div className="w-2 h-3 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-sm rotate-30 shadow-sm" />
      </div>
    </div>
  );
}
