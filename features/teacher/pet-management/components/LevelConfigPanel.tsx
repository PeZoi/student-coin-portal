"use client";

import {
  AlertTriangle,
  ArrowRight,
  Coins,
  Info,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import {
  cn,
  formatNumberInput,
  onlyNumberKeyDown,
  parseFormattedNumber,
} from "@/lib/utils";
import { LevelConfigErrors } from "../hooks/usePetManagement";
import { LevelStageConfig, PetLevelSystemConfig } from "../types";

interface LevelConfigPanelProps {
  config: PetLevelSystemConfig;
  isAdmin: boolean;
  isDirty: boolean;
  errors: LevelConfigErrors;
  twoLevelPetsCount: number;
  threeLevelPetsCount: number;
  avgFoodExp: number;
  onUpdateStage: <K extends keyof LevelStageConfig>(
    system: "twoLevel" | "threeLevel",
    stageIndex: number,
    field: K,
    value: LevelStageConfig[K]
  ) => void;
  onReset: () => void;
  onSave: () => void;
}

interface LevelRuleCardProps {
  systemKey: "twoLevel" | "threeLevel";
  accentTheme: "blue" | "purple";
  petsCount: number;
  rule: PetLevelSystemConfig["twoLevel"];
  errorMessage?: string;
  isAdmin: boolean;
  onUpdateStage: LevelConfigPanelProps["onUpdateStage"];
}

function LevelRuleCard({
  systemKey,
  accentTheme,
  petsCount,
  rule,
  errorMessage,
  isAdmin,
  onUpdateStage,
}: LevelRuleCardProps) {
  const isBlue = accentTheme === "blue";
  // Các mốc nâng cấp (bỏ qua Lv.1 vì Lv.1 là mốc sơ sinh = 0 EXP, 0 xu)
  const upgradeStages = rule.stages.slice(1);

  return (
    <section
      className={cn(
        "bg-white rounded-2xl border shadow-2xs overflow-hidden flex flex-col",
        isBlue ? "border-[#CFE1FB]" : "border-purple-200"
      )}
    >
      {/* Card Header gọn gàng */}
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
          <div>
            <h3
              className={cn(
                "text-sm font-bold",
                isBlue ? "text-[#0A62D6]" : "text-purple-800"
              )}
            >
              {rule.label}
            </h3>
            <p className="text-xs text-[#64748B]">
              Cấu hình số xu cần thiết để đạt mốc EXP lên cấp
            </p>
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

      {/* Danh sách các mốc nâng cấp */}
      <div className="p-5 space-y-4 flex-1">
        {upgradeStages.map((stage, idx) => {
          const stageIndex = idx + 1; // stageIndex thực tế trong mảng rule.stages
          const fromLevel = stage.level - 1;
          const toLevel = stage.level;
          const isMax = stage.level === rule.stages.length;
          const expVal = stage.requiredExp;
          const coinsVal =
            stage.requiredCoins ??
            (stage.requiredExp > 0
              ? Math.round((stage.requiredExp / 100) * 60)
              : 0);

          const ratio =
            coinsVal > 0 ? (expVal / coinsVal).toFixed(2) : "0";

          return (
            <div
              key={`${systemKey}-stage-${stage.level}`}
              className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50"
            >
              {/* Tiêu đề mốc cấp & Tỷ lệ */}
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
                    Tỷ lệ:{" "}
                    <strong className="text-slate-800 tabular-nums">
                      {ratio} EXP
                    </strong>{" "}
                    / 1 xu
                  </span>
                </div>

                {stage.bonusCoinsOnReach > 0 && (
                  <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md tabular-nums">
                    +{stage.bonusCoinsOnReach} xu thưởng khi đạt cấp
                  </span>
                )}
              </div>

              {/* 2 Ô nhập chính: Lượng EXP & Số xu cần thiết */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Lượng EXP cần để lên cấp
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      disabled={!isAdmin}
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
                    Số xu cần để lên EXP này
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      disabled={!isAdmin}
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
}

export function LevelConfigPanel({
  config,
  isAdmin,
  isDirty,
  errors,
  twoLevelPetsCount,
  threeLevelPetsCount,
  onUpdateStage,
  onReset,
  onSave,
}: LevelConfigPanelProps) {
  const hasErrors = Boolean(errors.twoLevel || errors.threeLevel);

  return (
    <div className="space-y-5 pb-20">
      {/* Banner giải thích quy tắc dùng chung */}
      <div className="rounded-2xl bg-[#F5F9FF] border border-[#CFE1FB] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Info
            className="w-5 h-5 text-[#0A62D6] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-xs sm:text-sm text-[#0F172A] leading-relaxed">
            <p className="font-bold">
              Cấu hình tỷ lệ Xu để tăng EXP chung cho toàn bộ Thú cưng
            </p>
            <p className="text-xs text-[#475569] mt-0.5">
              Thiết lập trực tiếp lượng EXP yêu cầu và số xu tương ứng cần bỏ ra để thú cưng tiến hóa sang cấp độ tiếp theo.
            </p>
          </div>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!isDirty}
              onClick={onReset}
              className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hoàn tác</span>
            </button>
            <button
              type="button"
              disabled={!isDirty || hasErrors}
              onClick={onSave}
              className="h-9 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lưu cấu hình</span>
            </button>
          </div>
        )}
      </div>

      {/* 2 Cột cấu hình gọn gàng cho Thú cưng 2 Level & Thú cưng 3 Level */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <LevelRuleCard
          systemKey="twoLevel"
          accentTheme="blue"
          petsCount={twoLevelPetsCount}
          rule={config.twoLevel}
          errorMessage={errors.twoLevel}
          isAdmin={isAdmin}
          onUpdateStage={onUpdateStage}
        />

        <LevelRuleCard
          systemKey="threeLevel"
          accentTheme="purple"
          petsCount={threeLevelPetsCount}
          rule={config.threeLevel}
          errorMessage={errors.threeLevel}
          isAdmin={isAdmin}
          onUpdateStage={onUpdateStage}
        />
      </div>

      {/* Thanh hành động nổi khi Admin sửa cấu hình Level chưa lưu */}
      {isAdmin && isDirty && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 lg:left-[calc(50%+8rem)] z-30 w-[calc(100%-2rem)] max-w-2xl">
          <div className="rounded-2xl bg-[#0F172A] text-white px-4 py-3 shadow-xl border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
              <p className="text-xs sm:text-sm font-semibold">
                Bạn có thay đổi ở Cấu hình Level chưa được lưu.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onReset}
                className="h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Hủy thay đổi
              </button>
              <button
                type="button"
                disabled={hasErrors}
                onClick={onSave}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#1974EB] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lưu cấu hình</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
