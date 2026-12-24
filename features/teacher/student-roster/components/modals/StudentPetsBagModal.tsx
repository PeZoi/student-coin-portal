"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import useSWR from "swr";
import {
  ArrowLeft,
  BookOpen,
  History,
  Loader2,
  Mic,
  PackageOpen,
  PawPrint,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Utensils,
  Zap,
} from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal";
import { PetSpriteImage } from "@/components/ui/PetSpriteImage";
import {
  CACHE_KEYS,
  getItemSpriteUrl,
  PetExpSourceEnum,
} from "@/constants";
import { cn } from "@/lib/utils";
import {
  LevelThresholdDto,
  PetBagTab,
  StudentOwnedPetDto,
} from "@/features/student/pets/types";
import { useStudentRosterContext } from "../../contexts/StudentRosterContext";
import { studentRosterService } from "../../services/studentRosterService";
import { useRosterPetExpLogsInfinite } from "../../hooks/useRosterPetExpLogsInfinite";
import { RosterPetExpSourceType } from "../../types";

const EXP_SOURCE_META: Record<
  RosterPetExpSourceType,
  {
    label: string;
    badgeClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  [PetExpSourceEnum.MISSION_REWARD]: {
    label: "Hoàn thành bài tập",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Icon: BookOpen,
  },
  [PetExpSourceEnum.SPEAKING_REWARD]: {
    label: "Thưởng phát biểu",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    Icon: Mic,
  },
  [PetExpSourceEnum.FOOD_FEED]: {
    label: "Cho ăn thực phẩm",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    Icon: Utensils,
  },
  [PetExpSourceEnum.ADMIN_ADJUST]: {
    label: "Điều chỉnh hệ thống",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
    Icon: SlidersHorizontal,
  },
};

function getNextStageThreshold(
  petItem: StudentOwnedPetDto,
  levelConfigs: LevelThresholdDto[]
): number | null {
  const nextStage = petItem.currentStage + 1;
  if (nextStage > petItem.pet.evolutionStages) return null;
  const matched = levelConfigs.find(
    (c) =>
      c.evolutionStages === petItem.pet.evolutionStages && c.level === nextStage
  );
  return matched ? matched.requiredExp : null;
}

interface PetExpLogsPanelProps {
  studentId: string;
  selectedPet: StudentOwnedPetDto;
  onBack: () => void;
}

function PetExpLogsPanel({
  studentId,
  selectedPet,
  onBack,
}: PetExpLogsPanelProps) {
  const {
    logs,
    totalCount,
    isLoading,
    isLoadingMore,
    isReachingEnd,
    error,
    containerRef,
    sentinelRef,
  } = useRosterPetExpLogsInfinite(studentId, selectedPet.studentPetId);

  const currentEvolution =
    selectedPet.pet.evolutions.find(
      (e) => e.stage === selectedPet.currentStage
    ) ?? selectedPet.pet.evolutions[0];

  return (
    <div className="flex flex-col h-full">
      {/* Thanh điều hướng quay lại & thông tin thú cưng đang xem */}
      <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Quay lại túi thú cưng
        </button>

        <div className="flex items-center gap-2 min-w-0">
          {currentEvolution && (
            <div className="w-8 h-8 rounded-lg bg-purple-50 border border-purple-100 flex items-center justify-center shrink-0">
              <PetSpriteImage
                spriteId={currentEvolution.spriteId}
                spriteTier={currentEvolution.spriteTier}
                alt={currentEvolution.name}
                width={26}
                height={26}
                style={{ height: "auto" }}
                className="object-contain"
              />
            </div>
          )}
          <div className="text-right min-w-0">
            <p className="text-xs font-bold text-slate-800 truncate">
              {currentEvolution?.name || selectedPet.pet.name}
            </p>
            <p className="text-[11px] text-slate-500">
              {totalCount.toLocaleString("vi-VN")} lượt nhận EXP
            </p>
          </div>
        </div>
      </div>

      {/* Danh sách logs cuộn vô tận */}
      <div
        ref={containerRef}
        className="max-h-[400px] overflow-y-auto pr-1 space-y-2.5"
      >
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-purple-500 mb-2" />
            <p className="text-xs font-medium">Đang tải nhật ký nhận EXP...</p>
          </div>
        ) : error ? (
          <div className="py-10 text-center bg-rose-50/70 rounded-xl border border-rose-200 px-4">
            <p className="text-xs font-semibold text-rose-600">
              Không thể tải nhật ký EXP của thú cưng. Vui lòng thử lại sau.
            </p>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200 px-4">
            <History className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">
              Chưa có nhật ký nhận EXP
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Thú cưng này chưa nhận thêm EXP từ bài tập hoặc thực phẩm.
            </p>
          </div>
        ) : (
          <>
            {logs.map((log) => {
              const meta =
                EXP_SOURCE_META[log.source_type] ?? EXP_SOURCE_META.ADMIN_ADJUST;
              const SourceIcon = meta.Icon;
              const didEvolve = log.stage_after > log.stage_before;

              return (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 bg-white hover:border-purple-200 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        "w-9 h-9 rounded-lg border flex items-center justify-center shrink-0",
                        meta.badgeClass
                      )}
                    >
                      <SourceIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-800">
                          {meta.label}
                        </span>
                        {didEvolve && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                            Tiến hóa Cấp {log.stage_before} → {log.stage_after}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {log.created_at_formatted}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 shrink-0 tabular-nums">
                    <Zap className="w-3 h-3" aria-hidden="true" />
                    +{log.exp_amount.toLocaleString("vi-VN")} EXP
                  </span>
                </div>
              );
            })}

            <div ref={sentinelRef} className="h-6 flex items-center justify-center">
              {isLoadingMore && (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-500" />
                  Đang tải thêm nhật ký...
                </span>
              )}
              {!isLoadingMore && isReachingEnd && logs.length > 0 && (
                <span className="text-[11px] text-slate-400">
                  Đã hiển thị toàn bộ {totalCount.toLocaleString("vi-VN")} nhật ký
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface StudentPetsBagContentProps {
  studentId: string;
}

function StudentPetsBagContent({ studentId }: StudentPetsBagContentProps) {
  const [activeTab, setActiveTab] = useState<PetBagTab>("pets");
  const [selectedPetForLogs, setSelectedPetForLogs] =
    useState<StudentOwnedPetDto | null>(null);

  const { data, isLoading, error } = useSWR(
    CACHE_KEYS.ROSTER.STUDENT_PETS(studentId),
    () => studentRosterService.getStudentPetsBag(studentId),
    {
      revalidateOnFocus: false,
      dedupingInterval: 10000,
    }
  );

  const sortedPets = useMemo(() => {
    const list = data?.ownedPets ?? [];
    return [...list].sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      return b.totalExp - a.totalExp;
    });
  }, [data?.ownedPets]);

  const foods = data?.foods ?? [];
  const levelConfigs = data?.levelConfigs ?? [];

  if (selectedPetForLogs) {
    return (
      <PetExpLogsPanel
        studentId={studentId}
        selectedPet={selectedPetForLogs}
        onBack={() => setSelectedPetForLogs(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Tabs chuyển đổi Thú cưng / Thực phẩm */}
      <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200/70">
        <button
          type="button"
          onClick={() => setActiveTab("pets")}
          className={cn(
            "flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
            activeTab === "pets"
              ? "bg-white text-purple-700 shadow-xs border border-purple-100"
              : "text-slate-600 hover:text-slate-800"
          )}
        >
          <PawPrint className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Thú cưng ({sortedPets.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("foods")}
          className={cn(
            "flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
            activeTab === "foods"
              ? "bg-white text-amber-700 shadow-xs border border-amber-100"
              : "text-slate-600 hover:text-slate-800"
          )}
        >
          <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Thực phẩm ({foods.length})</span>
        </button>
      </div>

      {/* Nội dung theo Tab */}
      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-purple-500 mb-2" />
          <p className="text-xs font-medium">Đang tải túi đồ của học sinh...</p>
        </div>
      ) : error ? (
        <div className="py-10 text-center bg-rose-50/70 rounded-xl border border-rose-200 px-4">
          <p className="text-xs font-semibold text-rose-600">
            Không thể tải túi đồ thú cưng. Vui lòng thử lại sau.
          </p>
        </div>
      ) : activeTab === "pets" ? (
        sortedPets.length === 0 ? (
          <div className="py-12 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200 px-4">
            <PawPrint className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">
              Học sinh chưa sở hữu thú cưng nào
            </p>
          </div>
        ) : (
          <div className="max-h-[420px] overflow-y-auto pr-1 space-y-2.5">
            {sortedPets.map((item) => {
              const evolution =
                item.pet.evolutions.find((e) => e.stage === item.currentStage) ??
                item.pet.evolutions[0];
              const nextThreshold = getNextStageThreshold(item, levelConfigs);
              const progressPercent =
                nextThreshold && nextThreshold > 0
                  ? Math.min(100, Math.round((item.totalExp / nextThreshold) * 100))
                  : 100;

              return (
                <div
                  key={item.studentPetId}
                  className={cn(
                    "p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3",
                    item.isActive
                      ? "bg-purple-50/50 border-purple-300 shadow-2xs"
                      : "bg-white border-slate-200/80 hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {/* Sprite thú cưng */}
                    <div
                      className={cn(
                        "w-14 h-14 rounded-xl border flex items-center justify-center shrink-0 p-1.5",
                        item.isActive
                          ? "bg-white border-purple-200"
                          : "bg-slate-50 border-slate-200/70"
                      )}
                    >
                      {evolution && (
                        <PetSpriteImage
                          spriteId={evolution.spriteId}
                          spriteTier={evolution.spriteTier}
                          alt={evolution.name}
                          width={44}
                          height={44}
                          style={{ height: "auto" }}
                          className="object-contain"
                        />
                      )}
                    </div>

                    {/* Thông tin tên, trạng thái xuất trận, tiến hóa & EXP */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-800 truncate">
                          {evolution?.name || item.pet.name}
                        </span>
                        {item.isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                            <Swords className="w-3 h-3" aria-hidden="true" />
                            Đang xuất trận
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 flex-wrap">
                        <span>
                          Cấp {item.currentStage}/{item.pet.evolutionStages}
                        </span>
                        <span>•</span>
                        <span className="font-semibold text-purple-700 tabular-nums">
                          {item.totalExp.toLocaleString("vi-VN")} EXP
                        </span>
                        {nextThreshold !== null ? (
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            / {nextThreshold.toLocaleString("vi-VN")} EXP
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-amber-600">
                            (Cấp tối đa)
                          </span>
                        )}
                      </div>

                      <div className="w-full max-w-[220px] h-1.5 rounded-full bg-slate-200/80 overflow-hidden mt-1.5">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            item.isActive ? "bg-purple-600" : "bg-indigo-500"
                          )}
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Nút xem logs nhận EXP */}
                  <button
                    type="button"
                    onClick={() => setSelectedPetForLogs(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-purple-700 border border-purple-200 hover:bg-purple-50 hover:border-purple-300 transition-colors shrink-0 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" aria-hidden="true" />
                    Xem log EXP
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : foods.length === 0 ? (
        <div className="py-12 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200 px-4">
          <PackageOpen className="w-9 h-9 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-600">
            Túi thực phẩm đang trống
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Học sinh chưa có thực phẩm nào trong túi đồ.
          </p>
        </div>
      ) : (
        <div className="max-h-[420px] overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {foods.map((item) => (
            <div
              key={item.food.id}
              className="p-3 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-amber-50/70 border border-amber-100 flex items-center justify-center shrink-0 p-1.5">
                  <Image
                    src={getItemSpriteUrl(item.food.filename)}
                    alt={item.food.name}
                    width={36}
                    height={36}
                    unoptimized
                    style={{ height: "auto" }}
                    className="object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">
                    {item.food.name}
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-600 mt-0.5 tabular-nums">
                    +{item.food.expGain.toLocaleString("vi-VN")} EXP / lần ăn
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-slate-800 text-white shrink-0 tabular-nums">
                x{item.quantity}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface StudentPetsBagTarget {
  id: string;
  full_name: string;
}

interface StudentPetsBagDialogProps {
  student: StudentPetsBagTarget | null;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Dialog dùng chung hiển thị Túi đồ Thú cưng, Thực phẩm & Nhật ký nhận EXP của học sinh
 */
export function StudentPetsBagDialog({
  student,
  isOpen,
  onClose,
}: StudentPetsBagDialogProps) {
  return (
    <Modal isOpen={isOpen && !!student} onClose={onClose} maxWidth="2xl">
      <ModalHeader
        title={`Túi đồ thú cưng - ${student?.full_name || ""}`}
        description="Theo dõi thú cưng xuất trận, nhật ký nhận EXP và thực phẩm hiện có"
        icon={
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center shrink-0">
            <PawPrint className="w-5 h-5 text-purple-600" />
          </div>
        }
        onClose={onClose}
      />

      <ModalBody>
        {student && (
          <StudentPetsBagContent key={student.id} studentId={student.id} />
        )}
      </ModalBody>

      <ModalFooter>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
        >
          Đóng
        </button>
      </ModalFooter>
    </Modal>
  );
}

/**
 * Modal hiển thị Túi đồ Thú cưng (bọc StudentRosterContext)
 */
export function StudentPetsBagModal() {
  const {
    petsStudent: student,
    isPetsModalOpen: isOpen,
    handleClosePetsModal: onClose,
  } = useStudentRosterContext();

  return (
    <StudentPetsBagDialog
      student={student}
      isOpen={isOpen}
      onClose={onClose}
    />
  );
}
