"use client";

import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Sparkles } from "lucide-react";
import {
	Modal,
	ModalHeader,
	ModalBody,
	ModalFooter,
} from "@/components/ui/modal";
import {
	TeacherSelect,
	TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import { WHEEL_CONSTANTS, WHEEL_PRIZE_TYPES } from "@/constants/wheel";
import { WheelSlotItem, WheelPrizeType } from "../../types";
import { useWheelConfigContext } from "../../contexts/WheelConfigContext";
import { WheelPrizeImage } from "../WheelPrizeImage";
import { WHEEL_PRIZE_TYPES_LIST } from "../../constants/prizeConfig";

const editWheelSlotFormSchema = z
	.object({
		prizeType: z.enum([
			WHEEL_PRIZE_TYPES.COIN,
			WHEEL_PRIZE_TYPES.DEDUCT_COIN,
			WHEEL_PRIZE_TYPES.FREE_SPIN,
			WHEEL_PRIZE_TYPES.GIFT,
			WHEEL_PRIZE_TYPES.LUCK,
		]),
		label: z
			.string()
			.trim()
			.min(1, "Vui lòng nhập tên hiển thị đầy đủ")
			.max(
				WHEEL_CONSTANTS.MAX_LABEL_LENGTH,
				`Tối đa ${WHEEL_CONSTANTS.MAX_LABEL_LENGTH} ký tự`,
			),
		shortLabel: z
			.string()
			.trim()
			.min(1, "Vui lòng nhập tên ngắn trên vòng quay")
			.max(
				WHEEL_CONSTANTS.MAX_SHORT_LABEL_LENGTH,
				`Tối đa ${WHEEL_CONSTANTS.MAX_SHORT_LABEL_LENGTH} ký tự`,
			),
		rewardCoins: z
			.number()
			.int("Số xu phải là số nguyên")
			.min(0)
			.max(WHEEL_CONSTANTS.MAX_REWARD_COINS),
		rewardFreeSpins: z
			.number()
			.int("Số lượt phải là số nguyên")
			.min(0)
			.max(WHEEL_CONSTANTS.MAX_REWARD_FREE_SPINS),
		probabilityWeight: z
			.number()
			.int("Trọng số phải là số nguyên")
			.min(
				WHEEL_CONSTANTS.MIN_SLOT_WEIGHT,
				`Tối thiểu ${WHEEL_CONSTANTS.MIN_SLOT_WEIGHT}%`,
			)
			.max(
				WHEEL_CONSTANTS.TARGET_TOTAL_WEIGHT,
				`Tối đa ${WHEEL_CONSTANTS.TARGET_TOTAL_WEIGHT}%`,
			),
		slotOrder: z.number().int().min(1),
	})
	.superRefine((data, ctx) => {
		if (
			(data.prizeType === WHEEL_PRIZE_TYPES.COIN ||
				data.prizeType === WHEEL_PRIZE_TYPES.DEDUCT_COIN) &&
			data.rewardCoins <= 0
		) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				path: ["rewardCoins"],
				message: "Số xu phải lớn hơn 0",
			});
		}
		if (
			data.prizeType === WHEEL_PRIZE_TYPES.FREE_SPIN &&
			data.rewardFreeSpins < 1
		) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				path: ["rewardFreeSpins"],
				message: "Số lượt tặng kèm phải từ 1 trở lên",
			});
		}
	});

type EditWheelSlotFormValues = z.infer<typeof editWheelSlotFormSchema>;

interface EditWheelSlotFormProps {
	isOpen: boolean;
	onClose: () => void;
	onSave: (slotData: Omit<WheelSlotItem, "stats">) => void;
	initialData: WheelSlotItem | null;
	totalSlotsCount: number;
}

function generateSafeSlotId(): string {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
		return `slot-${crypto.randomUUID().slice(0, 8)}`;
	}
	return `slot-${Date.now()}`;
}

function EditWheelSlotForm({
	isOpen,
	onClose,
	onSave,
	initialData,
	totalSlotsCount,
}: EditWheelSlotFormProps) {
	const isEditing = !!initialData;

	const {
		register,
		handleSubmit,
		setValue,
		control,
		formState: { errors, isValid },
	} = useForm<EditWheelSlotFormValues>({
		resolver: zodResolver(editWheelSlotFormSchema),
		mode: "onChange",
		defaultValues: {
			prizeType: initialData?.prize_type || WHEEL_PRIZE_TYPES.COIN,
			label: initialData?.label || "",
			shortLabel: initialData?.short_label || "",
			rewardCoins: initialData?.reward_coins
				? Math.abs(initialData.reward_coins)
				: 20,
			rewardFreeSpins: initialData?.reward_free_spins || 1,
			probabilityWeight: initialData?.probability_weight ?? 15,
			slotOrder: initialData?.slot_order ?? totalSlotsCount + 1,
		},
	});

	const prizeType = useWatch({ control, name: "prizeType" });
	const slotOrder = useWatch({ control, name: "slotOrder" });
	const probabilityWeight = useWatch({ control, name: "probabilityWeight" });

	const slotOrderOptions: TeacherSelectOption[] = useMemo(() => {
		const total = isEditing ? totalSlotsCount : totalSlotsCount + 1;
		return Array.from({ length: total }, (_, i) => {
			const pos = i + 1;
			let optLabel = `Vị trí #${pos}`;
			if (pos === 1) {
				optLabel = `Vị trí #1 (Đầu vòng quay)`;
			} else if (pos === total) {
				optLabel = `Vị trí #${pos} (Cuối vòng quay)`;
			}
			return {
				label: optLabel,
				value: String(pos),
			};
		});
	}, [isEditing, totalSlotsCount]);

	const onSubmitForm = (values: EditWheelSlotFormValues) => {
		onSave({
			id: initialData?.id || generateSafeSlotId(),
			slot_order: values.slotOrder,
			label: values.label.trim(),
			short_label: values.shortLabel.trim(),
			prize_type: values.prizeType,
			reward_coins:
				values.prizeType === WHEEL_PRIZE_TYPES.COIN
					? Math.abs(values.rewardCoins)
					: values.prizeType === WHEEL_PRIZE_TYPES.DEDUCT_COIN
						? -Math.abs(values.rewardCoins)
						: 0,
			reward_free_spins:
				values.prizeType === WHEEL_PRIZE_TYPES.FREE_SPIN
					? Math.max(1, values.rewardFreeSpins)
					: 0,
			probability_weight: Math.max(
				WHEEL_CONSTANTS.MIN_SLOT_WEIGHT,
				Math.min(WHEEL_CONSTANTS.TARGET_TOTAL_WEIGHT, values.probabilityWeight),
			),
			is_active: initialData?.is_active ?? true,
			is_locked: initialData?.is_locked ?? false,
		});

		onClose();
	};

	const handleSelectPrizeType = (nextType: WheelPrizeType) => {
		setValue("prizeType", nextType, { shouldValidate: true });
	};

	return (
		<Modal isOpen={isOpen} onClose={onClose} maxWidth='lg'>
			<ModalHeader
				icon={<Sparkles className='w-5 h-5 text-[#0A62D6]' />}
				title={
					isEditing
						? `Chỉnh Sửa Ô #${initialData.slot_order} Trên Vòng Quay`
						: "Thêm Ô Phần Thưởng Mới"
				}
				description='Thiết lập loại phần thưởng, trọng số xác suất và giao diện vòng quay'
				onClose={onClose}
			/>

			<form onSubmit={handleSubmit(onSubmitForm)}>
				<ModalBody className='space-y-4'>
					{/* 1. Chọn Loại Phần Thưởng */}
					<div>
						<label className='block text-xs font-bold text-slate-700 mb-2'>
							Loại Phần Thưởng:
						</label>
						<div className='grid grid-cols-2 sm:grid-cols-3 gap-2'>
							{WHEEL_PRIZE_TYPES_LIST.map((item) => (
								<button
									key={item.type}
									type='button'
									onClick={() => handleSelectPrizeType(item.type)}
									className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
										prizeType === item.type
											? "border-[#0A62D6] bg-blue-50/40 ring-2 ring-[#0A62D6]/20"
											: "border-slate-200 hover:border-slate-300 bg-white"
									}`}
								>
									<div className='flex items-center justify-between'>
										<WheelPrizeImage type={item.type} size={26} />
										{prizeType === item.type && (
											<span className='w-4 h-4 rounded-full bg-[#0A62D6] text-white flex items-center justify-center'>
												<Check className='w-2.5 h-2.5 stroke-[3]' />
											</span>
										)}
									</div>
									<div className='mt-2'>
										<div className='text-xs font-bold text-slate-900'>
											{item.label}
										</div>
										<div className='text-[10px] text-slate-400'>
											{item.description}
										</div>
									</div>
								</button>
							))}
						</div>
					</div>

					{/* 2. Tên hiển thị đầy đủ & Tên ngắn */}
					<div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
						<div>
							<label className='block text-xs font-bold text-slate-700 mb-1'>
								Tên hiển thị đầy đủ:
							</label>
							<input
								type='text'
								maxLength={WHEEL_CONSTANTS.MAX_LABEL_LENGTH}
								{...register("label")}
								placeholder='Ví dụ: +50 Xu May Mắn'
								className='w-full h-9 px-3 text-xs bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#0A62D6] outline-none transition-all'
							/>
							{errors.label && (
								<p className='text-[11px] text-rose-600 mt-1'>
									{errors.label.message}
								</p>
							)}
						</div>

						<div>
							<label className='block text-xs font-bold text-slate-700 mb-1'>
								Tên ngắn trên vòng quay (tối đa{" "}
								{WHEEL_CONSTANTS.MAX_SHORT_LABEL_LENGTH} ký tự):
							</label>
							<input
								type='text'
								maxLength={WHEEL_CONSTANTS.MAX_SHORT_LABEL_LENGTH}
								{...register("shortLabel")}
								placeholder='Ví dụ: +50 Xu'
								className='w-full h-9 px-3 text-xs bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#0A62D6] outline-none transition-all'
							/>
							{errors.shortLabel && (
								<p className='text-[11px] text-rose-600 mt-1'>
									{errors.shortLabel.message}
								</p>
							)}
						</div>
					</div>

					{/* 3. Giá trị nhận (tùy theo loại phần thưởng) */}
					{prizeType === WHEEL_PRIZE_TYPES.COIN && (
						<div>
							<label className='block text-xs font-bold text-slate-700 mb-1'>
								Số xu tặng thêm:
							</label>
							<input
								type='number'
								min={1}
								max={WHEEL_CONSTANTS.MAX_REWARD_COINS}
								{...register("rewardCoins", { valueAsNumber: true })}
								className='w-full h-9 px-3 text-xs font-bold text-amber-600 bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#0A62D6] outline-none transition-all'
							/>
							{errors.rewardCoins && (
								<p className='text-[11px] text-rose-600 mt-1'>
									{errors.rewardCoins.message}
								</p>
							)}
						</div>
					)}

					{prizeType === WHEEL_PRIZE_TYPES.DEDUCT_COIN && (
						<div>
							<label className='block text-xs font-bold text-slate-700 mb-1'>
								Số xu bị trừ:
							</label>
							<input
								type='number'
								min={1}
								max={WHEEL_CONSTANTS.MAX_REWARD_COINS}
								{...register("rewardCoins", { valueAsNumber: true })}
								className='w-full h-9 px-3 text-xs font-bold text-rose-600 bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#0A62D6] outline-none transition-all'
							/>
							{errors.rewardCoins && (
								<p className='text-[11px] text-rose-600 mt-1'>
									{errors.rewardCoins.message}
								</p>
							)}
							<span className='text-[10px] text-slate-400 mt-1 block'>
								* Học sinh quay vào ô này sẽ bị trừ số xu tương ứng trong heo
								đất.
							</span>
						</div>
					)}

					{prizeType === WHEEL_PRIZE_TYPES.FREE_SPIN && (
						<div>
							<label className='block text-xs font-bold text-slate-700 mb-1'>
								Số lượt quay miễn phí tặng kèm:
							</label>
							<input
								type='number'
								min={1}
								max={WHEEL_CONSTANTS.MAX_REWARD_FREE_SPINS}
								{...register("rewardFreeSpins", { valueAsNumber: true })}
								className='w-full h-9 px-3 text-xs font-bold text-emerald-600 bg-slate-50 focus:bg-white rounded-xl border border-slate-200 focus:border-[#0A62D6] outline-none transition-all'
							/>
							{errors.rewardFreeSpins && (
								<p className='text-[11px] text-rose-600 mt-1'>
									{errors.rewardFreeSpins.message}
								</p>
							)}
						</div>
					)}

					{/* 4. Vị trí thứ tự ô */}
					<div>
						<TeacherSelect
							label={
								isEditing ? "Vị trí ô trên vòng quay:" : "Chèn vào vị trí:"
							}
							options={slotOrderOptions}
							value={String(slotOrder)}
							onChange={(val) =>
								setValue("slotOrder", Number(val), { shouldValidate: true })
							}
							size='sm'
						/>
						<span className='text-[10px] text-slate-400 mt-1.5 block'>
							* Ô này sẽ được chèn vào đúng số thứ tự đã chọn, các ô khác sẽ tự
							động dời tương ứng.
						</span>
					</div>

					{/* 5. Trọng số xác suất (Thanh kéo + Ô nhập số trực tiếp tới 100%) */}
					<div>
						<div className='flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5'>
							<span>Trọng số xác suất (Weight):</span>
							<div className='flex items-center gap-1'>
								<input
									type='number'
									min={WHEEL_CONSTANTS.MIN_SLOT_WEIGHT}
									max={WHEEL_CONSTANTS.TARGET_TOTAL_WEIGHT}
									{...register("probabilityWeight", { valueAsNumber: true })}
									aria-label='Nhập trọng số xác suất'
									className='w-16 h-7 px-2 text-xs font-black text-[#0A62D6] text-center bg-slate-50 focus:bg-white rounded-lg border border-slate-200 focus:border-[#0A62D6] outline-none'
								/>
								<span className='text-slate-500 font-bold'>%</span>
							</div>
						</div>
						<input
							type='range'
							min={WHEEL_CONSTANTS.MIN_SLOT_WEIGHT}
							max={WHEEL_CONSTANTS.MAX_SLOT_WEIGHT}
							value={Math.min(
								WHEEL_CONSTANTS.MAX_SLOT_WEIGHT,
								Math.max(
									WHEEL_CONSTANTS.MIN_SLOT_WEIGHT,
									Number.isFinite(probabilityWeight) ? probabilityWeight : 1,
								),
							)}
							onChange={(e) =>
								setValue("probabilityWeight", Number(e.target.value), {
									shouldValidate: true,
								})
							}
							className='w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#0A62D6]'
						/>
						<div className='flex items-center justify-between text-[10px] text-slate-400 mt-1'>
							<span>{WHEEL_CONSTANTS.MIN_SLOT_WEIGHT}% (Hiếm nhất)</span>
							<span>
								{Math.round(WHEEL_CONSTANTS.MAX_SLOT_WEIGHT / 2)}% (Trung bình)
							</span>
							<span>
								{WHEEL_CONSTANTS.MAX_SLOT_WEIGHT}%+ (Có thể nhập trực tiếp tối
								đa 100%)
							</span>
						</div>
						{errors.probabilityWeight && (
							<p className='text-[11px] text-rose-600 mt-1'>
								{errors.probabilityWeight.message}
							</p>
						)}
					</div>
				</ModalBody>

				<ModalFooter
					showCancel
					cancelLabel='Hủy'
					onCancel={onClose}
					showSubmit
					submitType='submit'
					submitLabel={isEditing ? "Cập nhật ô" : "Thêm vào vòng quay"}
					submitDisabled={!isValid}
					submitVariant='primary'
				/>
			</form>
		</Modal>
	);
}

/**
 * Modal Thêm / Chỉnh sửa Ô Phần Thưởng
 * - Tự truy xuất state từ WheelConfigContext (Quy tắc 10)
 */
export function EditWheelSlotModal() {
	const {
		isAddModalOpen,
		setIsAddModalOpen,
		editingSlot,
		setEditingSlot,
		handleSaveSlot,
		slots,
	} = useWheelConfigContext();

	const isOpen = isAddModalOpen || !!editingSlot;
	if (!isOpen) return null;

	return (
		<EditWheelSlotForm
			key={editingSlot?.id || "create-new"}
			isOpen={isOpen}
			onClose={() => {
				setIsAddModalOpen(false);
				setEditingSlot(null);
			}}
			onSave={handleSaveSlot}
			initialData={editingSlot}
			totalSlotsCount={slots.length}
		/>
	);
}
