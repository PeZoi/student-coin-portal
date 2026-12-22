export function DashboardBackgroundDecor() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0">
      {/* Soft Ambient Radiance / Glow Spots (pure radial-gradient -> 0 GPU blur cost) */}
      <div
        className="absolute -top-16 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(125,211,252,0.30) 0%, rgba(125,211,252,0.08) 50%, transparent 72%)",
        }}
      />
      <div
        className="hidden sm:block absolute top-1/4 left-10 w-96 h-96 rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, rgba(147,197,253,0.22) 0%, transparent 70%)",
        }}
      />
      <div
        className="hidden sm:block absolute top-1/3 right-10 w-96 h-96 rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at center, rgba(103,232,249,0.22) 0%, transparent 70%)",
        }}
      />

      {/* ========================================================================= */}
      {/* 1. CLOUD 1 (TRÁI): Vector gradient mềm nhẹ (đã bỏ feTurbulence gây lag GPU) */}
      {/* ========================================================================= */}
      <div className="absolute top-[36%] -left-16 sm:-left-12 lg:top-4 lg:-left-12 xl:left-0 w-72 sm:w-80 md:w-96 lg:w-[480px] h-40 sm:h-44 lg:h-64 pointer-events-none animate-float-slow will-change-transform">
        <svg viewBox="0 0 460 220" className="w-full h-full overflow-visible" fill="none">
          <defs>
            <radialGradient id="cloudSoftLeft" cx="48%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
              <stop offset="52%" stopColor="#F2F8FF" stopOpacity="0.88" />
              <stop offset="82%" stopColor="#DCEEFF" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#BFE0FF" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="cloudBaseLeft" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.05" />
              <stop offset="60%" stopColor="#D4EAFF" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#A5D0FC" stopOpacity="0.58" />
            </linearGradient>

            <linearGradient id="realStarLeft" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF9A6" />
              <stop offset="45%" stopColor="#FFC820" />
              <stop offset="100%" stopColor="#FF8500" />
            </linearGradient>
          </defs>

          <g opacity="0.5">
            <ellipse cx="230" cy="122" rx="185" ry="58" fill="#E0EFFF" />
            <circle cx="160" cy="96" r="78" fill="#EEF6FF" />
            <circle cx="250" cy="86" r="84" fill="#EEF6FF" />
            <circle cx="320" cy="116" r="68" fill="#E8F4FF" />
          </g>

          <g>
            <ellipse cx="230" cy="130" rx="160" ry="44" fill="url(#cloudBaseLeft)" />
            <ellipse cx="230" cy="115" rx="155" ry="44" fill="url(#cloudSoftLeft)" />
            <circle cx="120" cy="118" r="48" fill="url(#cloudSoftLeft)" />
            <circle cx="175" cy="92" r="60" fill="url(#cloudSoftLeft)" />
            <circle cx="245" cy="78" r="68" fill="url(#cloudSoftLeft)" />
            <circle cx="315" cy="98" r="56" fill="url(#cloudSoftLeft)" />
            <circle cx="365" cy="122" r="42" fill="url(#cloudSoftLeft)" />

            <ellipse cx="240" cy="88" rx="108" ry="38" fill="#FFFFFF" opacity="0.72" />
            <circle cx="195" cy="82" r="40" fill="#FFFFFF" opacity="0.78" />
            <circle cx="260" cy="76" r="44" fill="#FFFFFF" opacity="0.78" />
          </g>
        </svg>

        {/* 3D Golden Star nhô lên từ đám mây */}
        <div className="absolute top-2 right-12 sm:right-16 w-9 h-9 sm:w-11 sm:h-11 animate-soft-twinkle">
          <svg viewBox="0 0 40 40" className="w-full h-full drop-shadow-[0_4px_10px_rgba(255,160,0,0.45)]">
            <path
              d="M 20 2 Q 20 20 38 20 Q 20 20 20 38 Q 20 20 2 20 Q 20 20 20 2 Z"
              fill="url(#realStarLeft)"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <circle cx="20" cy="20" r="2.5" fill="#FFFFFF" />
          </svg>
        </div>

        {/* Đốm kim tuyến lấp lánh */}
        <div className="absolute top-5 right-4 text-yellow-200 text-sm font-black animate-pulse">✦</div>
        <div className="absolute bottom-4 left-10 text-sky-200 text-xs font-black">✦</div>
      </div>

      {/* ========================================================================= */}
      {/* 2. CLOUD 2 (PHẢI): Vector gradient mềm nhẹ (đã bỏ feTurbulence gây lag GPU) */}
      {/* ========================================================================= */}
      <div className="absolute top-[76%] -right-16 sm:-right-12 lg:top-4 lg:-right-12 xl:right-0 w-72 sm:w-88 md:w-96 lg:w-[500px] h-42 sm:h-46 lg:h-68 pointer-events-none animate-float-reverse will-change-transform">
        <svg viewBox="0 0 480 230" className="w-full h-full overflow-visible" fill="none">
          <defs>
            <radialGradient id="cloudSoftRight" cx="50%" cy="38%" r="62%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
              <stop offset="52%" stopColor="#F2F8FF" stopOpacity="0.88" />
              <stop offset="82%" stopColor="#DCEEFF" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#BFE0FF" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="cloudBaseRight" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.05" />
              <stop offset="60%" stopColor="#D4EAFF" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#A5D0FC" stopOpacity="0.58" />
            </linearGradient>

            <linearGradient id="realStarRight" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF9A6" />
              <stop offset="45%" stopColor="#FFC820" />
              <stop offset="100%" stopColor="#FF8500" />
            </linearGradient>
          </defs>

          <g opacity="0.5">
            <ellipse cx="240" cy="126" rx="192" ry="60" fill="#E0EFFF" />
            <circle cx="150" cy="100" r="78" fill="#EEF6FF" />
            <circle cx="240" cy="88" r="85" fill="#EEF6FF" />
            <circle cx="330" cy="110" r="74" fill="#E8F4FF" />
          </g>

          <g>
            <ellipse cx="240" cy="135" rx="170" ry="46" fill="url(#cloudBaseRight)" />
            <ellipse cx="240" cy="120" rx="165" ry="46" fill="url(#cloudSoftRight)" />
            <circle cx="115" cy="124" r="48" fill="url(#cloudSoftRight)" />
            <circle cx="170" cy="96" r="64" fill="url(#cloudSoftRight)" />
            <circle cx="248" cy="80" r="72" fill="url(#cloudSoftRight)" />
            <circle cx="325" cy="102" r="60" fill="url(#cloudSoftRight)" />
            <circle cx="380" cy="126" r="44" fill="url(#cloudSoftRight)" />

            <ellipse cx="250" cy="92" rx="116" ry="40" fill="#FFFFFF" opacity="0.72" />
            <circle cx="205" cy="86" r="42" fill="#FFFFFF" opacity="0.78" />
            <circle cx="270" cy="80" r="46" fill="#FFFFFF" opacity="0.78" />
          </g>
        </svg>

        {/* Hero 3D Golden Star Burst */}
        <div className="absolute top-1 left-12 sm:left-16 w-10 h-10 sm:w-12 sm:h-12 animate-soft-twinkle">
          <svg viewBox="0 0 44 44" className="w-full h-full drop-shadow-[0_6px_14px_rgba(255,160,0,0.48)]">
            <path
              d="M 22 2 Q 22 22 42 22 Q 22 22 22 42 Q 22 22 2 22 Q 22 22 22 2 Z"
              fill="url(#realStarRight)"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <circle cx="22" cy="22" r="3" fill="#FFFFFF" />
            <circle cx="22" cy="22" r="1.5" fill="#FFE082" />
          </svg>
        </div>

        {/* Secondary medium golden star */}
        <div className="absolute top-10 right-10 sm:right-14 w-7 h-7 sm:w-8 sm:h-8 animate-pulse">
          <svg viewBox="0 0 36 36" className="w-full h-full drop-shadow-[0_3px_8px_rgba(255,160,0,0.38)]">
            <path
              d="M 18 2 Q 18 18 34 18 Q 18 18 18 34 Q 18 18 2 18 Q 18 18 18 2 Z"
              fill="url(#realStarRight)"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        <div className="absolute top-16 right-16 w-3 h-2 bg-gradient-to-br from-cyan-300 to-sky-500 rounded-sm rotate-24 shadow-sm opacity-75" />
        <div className="absolute top-2 right-20 text-yellow-200 text-base font-black animate-pulse">✦</div>
      </div>

      {/* ========================================================================= */}
      {/* 3. BACKGROUND DISTANT SOFT MIST (chỉ hiện trên Desktop, bỏ filter blur) */}
      {/* ========================================================================= */}
      <div
        className="hidden lg:block absolute bottom-8 left-[18%] w-72 h-36 opacity-45 animate-float-slow pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255,255,255,0.85) 0%, rgba(214,236,255,0.4) 55%, transparent 78%)",
        }}
      />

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
