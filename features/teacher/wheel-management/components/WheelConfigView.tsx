"use client";

import dynamic from "next/dynamic";
import { SlidersHorizontal, BarChart3 } from "lucide-react";
import { InitialWheelConfigData } from "../services/wheelServerService";
import {
	WheelConfigProvider,
	useWheelConfigContext,
} from "../contexts/WheelConfigContext";
import { WheelConfigHeader } from "./WheelConfigHeader";
import { WheelConfigStatsKPI } from "./WheelConfigStatsKPI";
import { WheelConfigAnalytics } from "./WheelConfigAnalytics";
import { WheelSlotsGrid } from "./WheelSlotsGrid";
import { WheelSimulatorAndHistorySection } from "./WheelSimulatorAndHistorySection";

const EditWheelSlotModal = dynamic(
	() =>
		import("./modals/EditWheelSlotModal").then((m) => m.EditWheelSlotModal),
	{ ssr: false },
);
const ConfirmBalanceModal = dynamic(
	() =>
		import("./modals/ConfirmBalanceModal").then((m) => m.ConfirmBalanceModal),
	{ ssr: false },
);
const ConfirmDeleteSlotModal = dynamic(
	() =>
		import("./modals/ConfirmDeleteSlotModal").then(
			(m) => m.ConfirmDeleteSlotModal,
		),
	{ ssr: false },
);

interface WheelConfigViewProps {
	initialData?: InitialWheelConfigData;
}

/**
 * Component View chính của trang Cấu hình vòng quay may mắn
 * - Áp dụng Feature Context Pattern (Quy tắc 10 AGENTS.md): Tách biệt Provider và Content
 * - Loại bỏ 100% Prop Drilling qua các component con và Modals
 */
export function WheelConfigView({ initialData }: WheelConfigViewProps) {
	return (
		<WheelConfigProvider initialData={initialData}>
			<WheelConfigContent />
		</WheelConfigProvider>
	);
}

function WheelConfigContent() {
	const {
		activeTab,
		setActiveTab,
		hasUnsavedChanges,
		isAddModalOpen,
		editingSlot,
		confirmBalanceMode,
		slotToDelete,
	} = useWheelConfigContext();

	return (
		<div className='space-y-5'>
			{/* 1. Header Trang & Trạng thái cân bằng */}
			<WheelConfigHeader />

			{/* 2. Thẻ KPI Thống Kê Thông Minh */}
			<WheelConfigStatsKPI />

			{/* 3. Thanh Chuyển Đổi 2 Tab Chuyên Biệt */}
			<div className='flex flex-wrap items-center justify-between gap-3 bg-white p-1.5 sm:p-2 rounded-2xl border border-slate-200/80 shadow-xs'>
				<div className='grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto'>
					<button
						type='button'
						onClick={() => setActiveTab("config")}
						className={`sm:flex-initial inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
							activeTab === "config"
								? "bg-[#0A62D6] text-white shadow-sm"
								: "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
						}`}
					>
						<SlidersHorizontal className='w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0' />
						<span className='sm:hidden'>Thiết lập</span>
						<span className='hidden sm:inline'>Thiết Lập &amp; Mô Phỏng Vòng Quay</span>
						{hasUnsavedChanges && (
							<span
								className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
									activeTab === "config"
										? "bg-amber-400 text-slate-950"
										: "bg-amber-100 text-amber-800"
								}`}
							>
								Chưa lưu
							</span>
						)}
					</button>

					<button
						type='button'
						onClick={() => setActiveTab("analytics")}
						className={`sm:flex-initial inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
							activeTab === "analytics"
								? "bg-[#0A62D6] text-white shadow-sm"
								: "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
						}`}
					>
						<BarChart3 className='w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0' />
						<span className='sm:hidden'>Thống kê &amp; Lịch sử</span>
						<span className='hidden sm:inline'>Top Ô Trúng &amp; Lịch Sử Quay Thưởng</span>
					</button>
				</div>
			</div>

			{/* 4. Nội dung theo Tab (0 dòng Prop Drilling) */}
			{activeTab === "config" ? (
				<div className='space-y-5'>
					<WheelConfigAnalytics />
					<WheelSlotsGrid />
				</div>
			) : (
				<WheelSimulatorAndHistorySection />
			)}

			{/* 5. Conditional Mounting: Chỉ tải JS & mount Modal khi thực sự mở */}
			{(isAddModalOpen || Boolean(editingSlot)) && <EditWheelSlotModal />}
			{Boolean(confirmBalanceMode) && <ConfirmBalanceModal />}
			{Boolean(slotToDelete) && <ConfirmDeleteSlotModal />}
		</div>
	);
}
