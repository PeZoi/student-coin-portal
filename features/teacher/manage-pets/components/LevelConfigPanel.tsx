"use client";

import { memo } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Coins,
  Gift,
  Info,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import {
  cn,
  formatNumberInput,
  onlyNumberKeyDown,
  parseFormattedNumber,
} from "@/lib/utils";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { usePetLevelConfig } from "../hooks/usePetLevelConfig";
import { LevelStageConfig, PetLevelSystemConfig } from "../types";

interface LevelRuleCardProps {
  systemKey: "twoLevel" | "threeLevel";
  accentTheme: "blue" | "purple";
  petsCount: number;
  rule: PetLevelSystemConfig["twoLevel"];
  errorMessage?: string;
  canManage: boolean;
  onUpdateStage: <K extends keyof LevelStageConfig>(
    system: "twoLevel" | "threeLevel",
    stageIndex: number,
    field: K,
    value: LevelStageConfig[K]
  ) => void;
}

const LevelRuleCard = memo(function LevelRuleCard({
  systemKey,
  accentTheme,
  petsCount,
  rule,
  errorMessage,
  canManage,
  onUpdateStage,
}: LevelRuleCardProps) {
  const isBlue = accentTheme === "blue";
  const upgradeStages = rule.stages.slice(1);

  return (
    <section
      className={cn(
        "bg-white rounded-2xl border shadow-2xs overflow-hidden flex flex-col",
        isBlue ? "border-[#CFE1FB]" : "border-purple-200"
      )}
    >
      <div
        className={cn(
          "px-5 py-4 border-b flex items-center justify-between gap-3",
          isBlue
            ? "bg-[#F5F9FF] border-[#CFE1FB]"
            : "bg-purple-50/70 border-purple-200"
        )}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs",
              isBlue ? "bg-[#0A62D6] text-white" : "bg-purple-600 text-white"
            )}
          >
            {isBlue ? (
              <Coins className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <h3
              className={cn(
                "text-sm font-bold",
                isBlue ? "text-[#0A62D6]" : "text-purple-800"
              )}
            >
              {rule.label}
            </h3>
            <Tooltip
              content="Cấu hình mốc EXP tích lũy cần đạt để thú cưng tiến hóa"
              side="top"
              className="max-w-xs whitespace-normal text-left leading-relaxed"
            >
              <Info
                className="w-3.5 h-3.5 text-slate-400 hover:text-[#0A62D6] transition-colors cursor-help"
                aria-hidden="true"
              />
            </Tooltip>
          </div>
        </div>

        <span
          className={cn(
            "px-2.5 py-0.5 rounded-full text-xs font-bold border shrink-0 bg-white",
            isBlue
              ? "text-[#0A62D6] border-[#CFE1FB]"
              : "text-purple-700 border-purple-200"
          )}
        >
          {petsCount} thú cưng
        </span>
      </div>

      <div className="p-5 space-y-4 flex-1">
        {upgradeStages.map((stage, idx) => {
          const stageIndex = idx + 1;
          const fromLevel = stage.level - 1;
          const toLevel = stage.level;
          const isMax = stage.level === rule.stages.length;
          const expVal = stage.requiredExp;
          const coinsVal = stage.requiredCoins ?? 0;
          const ratio = coinsVal > 0 ? (expVal / coinsVal).toFixed(2) : "0";

          return (
            <div
              key={`${systemKey}-stage-${stage.level}`}
              className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border shadow-2xs",
                      isBlue
                        ? "bg-[#EAF2FF] text-[#0A62D6] border-[#CFE1FB]"
                        : "bg-purple-50 text-purple-700 border-purple-200"
                    )}
                  >
                    <span>Cấp {fromLevel}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    <span>Cấp {toLevel}</span>
                    {isMax && (
                      <span className="ml-0.5 text-[10px] font-extrabold uppercase">
                        (Max)
                      </span>
                    )}
                  </span>

                  <span className="text-xs text-slate-500 font-medium">
                    Tỷ lệ tham chiếu:{" "}
                    <strong className="text-slate-800 tabular-nums">
                      {ratio} EXP
                    </strong>{" "}
                    / 1 xu
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tổng EXP tích lũy cần đạt
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      disabled={!canManage}
                      onKeyDown={onlyNumberKeyDown}
                      value={formatNumberInput(stage.requiredExp)}
                      onChange={(e) =>
                        onUpdateStage(
                          systemKey,
                          stageIndex,
                          "requiredExp",
                          parseFormattedNumber(e.target.value)
                        )
                      }
                      className="w-full h-10 pl-3.5 pr-12 rounded-xl bg-white border border-slate-200 text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[#0A62D6] pointer-events-none">
                      EXP
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Số xu ước tính tương ứng
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      disabled={!canManage}
                      onKeyDown={onlyNumberKeyDown}
                      value={formatNumberInput(coinsVal)}
                      onChange={(e) =>
                        onUpdateStage(
                          systemKey,
                          stageIndex,
                          "requiredCoins",
                          parseFormattedNumber(e.target.value)
                        )
                      }
                      className="w-full h-10 pl-3.5 pr-10 rounded-xl bg-white border border-slate-200 text-sm font-bold text-amber-700 tabular-nums focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-amber-600 pointer-events-none">
                      xu
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {errorMessage && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs font-semibold text-rose-700">
            <AlertTriangle
              className="w-4 h-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>
    </section>
  );
});

export const LevelConfigPanel = memo(function LevelConfigPanel() {
  const { canManage, stats } = usePetManagementContext();
  const {
    draftLevelConfig,
    draftPetSetting,
    isLevelConfigDirty,
    isSavingConfig,
    levelConfigErrors,
    updateLevelStage,
    updateCoinToExpRatio,
    toggleStarterPetGacha,
    handleResetLevelConfig,
    handleSaveLevelConfig,
  } = usePetLevelConfig();

  const hasErrors = Boolean(
    levelConfigErrors.twoLevel ||
      levelConfigErrors.threeLevel ||
      levelConfigErrors.ratio
  );
  const sampleExpFrom100Coins = Math.floor(
    100 * draftPetSetting.coin_to_exp_ratio
  );

  return (
    <div className="space-y-5 pb-20">
      {/* Banner giải thích quy tắc dùng chung */}
      <div className="rounded-2xl bg-[#F5F9FF] border border-[#CFE1FB] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Info
            className="w-5 h-5 text-[#0A62D6] shrink-0"
            aria-hidden="true"
          />
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#0F172A]">
            <p className="font-bold">
              Cấu hình mốc Level tiến hóa &amp; Tỷ lệ thưởng EXP thụ động
            </p>
            <Tooltip
              content="Lưu tổng EXP tích lũy và giữ nguyên cấp độ cao nhất đã đạt (không bao giờ tụt cấp khi chỉnh mốc hoặc trừ xu)."
              side="bottom"
              className="max-w-sm whitespace-normal text-left leading-relaxed"
            >
              <Info
                className="w-4 h-4 text-[#0A62D6]/75 hover:text-[#0A62D6] transition-colors cursor-help"
                aria-hidden="true"
              />
            </Tooltip>
          </div>
        </div>

        {canManage && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!isLevelConfigDirty || isSavingConfig}
              onClick={handleResetLevelConfig}
              className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hoàn tác</span>
            </button>
            <button
              type="button"
              disabled={!isLevelConfigDirty || hasErrors || isSavingConfig}
              onClick={handleSaveLevelConfig}
              className="h-9 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isSavingConfig ? "Đang lưu..." : "Lưu cấu hình"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Card Cấu hình Tỷ lệ quy đổi Xu -> EXP thụ động & Quà Gacha khởi đầu */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-bold text-[#0F172A]">
              Quy đổi Xu → EXP thụ động (Bài tập &amp; Giơ tay phát biểu)
            </h3>
            <Tooltip
              content="Khi học sinh nhận xu từ làm bài tập hoặc giơ tay phát biểu, duy nhất thú cưng đang xuất trận sẽ được cộng thêm EXP theo tỷ lệ này."
              side="top"
              className="max-w-sm whitespace-normal text-left leading-relaxed"
            >
              <Info
                className="w-4 h-4 text-slate-400 hover:text-[#0A62D6] transition-colors cursor-help"
                aria-hidden="true"
              />
            </Tooltip>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2.5">
            <label
              htmlFor="coin-to-exp-ratio"
              className="block text-xs font-bold text-slate-700"
            >
              Tỷ lệ quy đổi (EXP nhận được cho mỗi 1 xu)
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <div className="relative w-full sm:flex-1 sm:max-w-[180px]">
                <input
                  id="coin-to-exp-ratio"
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  disabled={!canManage}
                  value={draftPetSetting.coin_to_exp_ratio}
                  onChange={(e) => {
                    const parsed = Number.parseFloat(e.target.value);
                    updateCoinToExpRatio(Number.isFinite(parsed) ? parsed : 0);
                  }}
                  className="w-full h-10 pl-3.5 pr-16 rounded-xl bg-white border border-slate-200 text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 disabled:bg-slate-100 disabled:text-slate-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[#0A62D6] pointer-events-none">
                  EXP / xu
                </span>
              </div>

              <div className="text-xs text-slate-600 font-medium">
                Ví dụ: Nhận <strong className="text-amber-700">100 xu</strong> →
                Pet nhận{" "}
                <strong className="text-[#0A62D6] tabular-nums">
                  +{sampleExpFrom100Coins} EXP
                </strong>
              </div>
            </div>
            {levelConfigErrors.ratio && (
              <p className="text-xs font-semibold text-rose-600">
                {levelConfigErrors.ratio}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center shrink-0">
                <Gift className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex items-center gap-1.5">
                <p className="text-xs sm:text-sm font-bold text-[#0F172A]">
                  Tặng Gacha Thú cưng khởi đầu
                </p>
                <Tooltip
                  content="Cho phép học sinh mới đăng ký mở hộp quà ngẫu nhiên nhận 1 thú cưng đồng hành đầu tiên."
                  side="top"
                  className="max-w-xs whitespace-normal text-left leading-relaxed"
                >
                  <Info
                    className="w-3.5 h-3.5 text-slate-400 hover:text-[#0A62D6] transition-colors cursor-help"
                    aria-hidden="true"
                  />
                </Tooltip>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={draftPetSetting.enable_starter_pet_gacha}
              disabled={!canManage}
              onClick={toggleStarterPetGacha}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer",
                draftPetSetting.enable_starter_pet_gacha
                  ? "bg-[#0A62D6]"
                  : "bg-slate-300"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200",
                  draftPetSetting.enable_starter_pet_gacha
                    ? "translate-x-5"
                    : "translate-x-0"
                )}
              />
            </button>
          </div>
        </div>
      </section>

      {/* 2 Cột cấu hình cho Thú cưng 2 Level & Thú cưng 3 Level */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <LevelRuleCard
          systemKey="twoLevel"
          accentTheme="blue"
          petsCount={stats.twoLevelPets}
          rule={draftLevelConfig.twoLevel}
          errorMessage={levelConfigErrors.twoLevel}
          canManage={canManage}
          onUpdateStage={updateLevelStage}
        />

        <LevelRuleCard
          systemKey="threeLevel"
          accentTheme="purple"
          petsCount={stats.threeLevelPets}
          rule={draftLevelConfig.threeLevel}
          errorMessage={levelConfigErrors.threeLevel}
          canManage={canManage}
          onUpdateStage={updateLevelStage}
        />
      </div>

      {/* Thanh hành động nổi khi sửa cấu hình Level chưa lưu */}
      {canManage && isLevelConfigDirty && (
        <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:bottom-4 left-1/2 -translate-x-1/2 lg:left-[calc(50%+8rem)] z-40 w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] max-w-2xl">
          <div className="rounded-2xl bg-[#0F172A] text-white px-3.5 sm:px-4 py-3 shadow-xl border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
              <p className="text-xs sm:text-sm font-semibold">
                Bạn có thay đổi ở Cấu hình Level chưa được lưu.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:flex items-center justify-end gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                disabled={isSavingConfig}
                onClick={handleResetLevelConfig}
                className="h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Hủy thay đổi
              </button>
              <button
                type="button"
                disabled={hasErrors || isSavingConfig}
                onClick={handleSaveLevelConfig}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#1974EB] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSavingConfig ? "Đang lưu..." : "Lưu cấu hình"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
