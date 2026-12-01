export function PetShopSkeleton() {
  return (
    <div className="relative w-full flex-1 flex flex-col items-center justify-start px-3 sm:px-6 lg:px-8 pt-2 pb-14 sm:pt-3 sm:pb-20 min-h-full animate-pulse">
      <div className="w-full max-w-6xl flex items-center justify-between gap-2 mb-4 pt-0.5">
        <div className="h-9 w-24 rounded-full bg-white/25" />
        <div className="flex items-center gap-2">
          <div className="h-9 w-20 rounded-full bg-white/25" />
          <div className="h-9 w-28 rounded-full bg-white/25" />
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 mb-4">
        <div className="w-11 h-11 rounded-2xl bg-amber-300/60" />
        <div className="h-8 w-56 rounded-full bg-white/30" />
        <div className="h-4 w-72 rounded-full bg-white/20" />
        <div className="mt-2 h-11 w-64 rounded-2xl bg-white/20" />
      </div>

      <div className="w-full max-w-6xl rounded-[24px] sm:rounded-[30px] p-3 sm:p-4 lg:p-5 bg-[#1868CE]/60 border-2 sm:border-4 border-sky-200/35">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-60 rounded-[22px] sm:rounded-[26px] bg-white/85"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
