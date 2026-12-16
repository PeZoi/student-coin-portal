import Image from "next/image";
import {
	ShieldCheck,
	ShieldAlert,
	School,
	Lock,
	Gift,
	PawPrint,
	Trophy,
	Flame,
	TrendingUp,
} from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { DEFAULT_AUTH_SECURITY_CONFIG } from "@/constants/system";
import { StudentMonthlyLeaderboardSummary } from "@/features/teacher/leaderboard/types";

/**
 * Tính toán thời gian khóa còn lại từ timestamp `locked_until`
 * - currentMinute: Số phút hiện tại (epoch minutes) từ useMinuteTicker (0 nếu đang SSR prerender)
 * - Trả về chuỗi ngắn gọn: "còn 12 phút", "còn 1h 15p", "< 1 phút"
 */
export function calculateLockRemainingText(
	lockedUntil: string | null | undefined,
	currentMinute?: number
): string | null {
	if (!lockedUntil || !currentMinute || currentMinute <= 0) return null;
	const target = new Date(lockedUntil).getTime();
	if (isNaN(target)) return null;

	const targetMinute = Math.ceil(target / 60000);
	const remainingMinutes = targetMinute - currentMinute;

	if (remainingMinutes <= 0) return null;
	if (remainingMinutes === 1) return "còn < 1 phút";
	if (remainingMinutes < 60) return `còn ${remainingMinutes} phút`;
	const hours = Math.floor(remainingMinutes / 60);
	const minutes = remainingMinutes % 60;
	return minutes > 0 ? `còn ${hours}h ${minutes}p` : `còn ${hours} giờ`;
}

interface StudentStatusBadgeProps {
	isActive: boolean;
	isDeleted?: boolean;
	failedAttempts?: number;
	maxFailedAttempts?: number;
	lockedUntil?: string | null;
	lockRemainingText?: string | null;
}

/**
 * Huy hiệu Trạng thái học sinh thông minh:
 * Gộp trạng thái tài khoản và bảo mật PIN theo thứ tự ưu tiên:
 * 1. Đã xóa (is_deleted = true) -> Huy hiệu đỏ
 * 2. Tạm ngưng (!isActive) -> Huy hiệu xám
 * 3. Thời gian khóa (lockedUntil còn hạn hoặc failedAttempts >= maxFailedAttempts) -> Huy hiệu đỏ "Khóa PIN (còn X phút)"
 * 4. Sai mã PIN (failedAttempts >= 1 và < maxFailedAttempts) -> Huy hiệu vàng "Sai X/N lần"
 * 5. Đang học (mặc định) -> Huy hiệu xanh lá
 */
export function StudentStatusBadge({
	isActive,
	isDeleted,
	failedAttempts = 0,
	maxFailedAttempts = 5,
	lockRemainingText,
}: StudentStatusBadgeProps) {
	// 1. Ưu tiên cao nhất: Đã xóa
	if (isDeleted) {
		return (
			<span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap'>
				<span className='w-1.5 h-1.5 rounded-full bg-rose-500' />
				<span>Đã xóa</span>
			</span>
		);
	}

	// 2. Ưu tiên kế tiếp: Tạm ngưng
	if (!isActive) {
		return (
			<Tooltip content='Tài khoản học sinh đang tạm ngưng hoạt động' side='top'>
				<span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap cursor-default'>
					<span className='w-1.5 h-1.5 rounded-full bg-slate-400' />
					<span>Tạm ngưng</span>
				</span>
			</Tooltip>
		);
	}

	// 3. Ưu tiên kế tiếp: Đang trong thời gian đếm ngược khóa (locked_until còn hiệu lực)
	if (lockRemainingText) {
		return (
			<Tooltip
				content={`Tài khoản đang bị tạm khóa do nhập sai mã PIN quá ${maxFailedAttempts} lần. Tự động mở ${lockRemainingText}.`}
				side='top'
			>
				<span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap cursor-default'>
					<Lock className='w-3.5 h-3.5 text-rose-600 shrink-0' />
					<span>Khóa PIN ({lockRemainingText})</span>
				</span>
			</Tooltip>
		);
	}

	// 4. Nếu số lần sai >= ngưỡng khóa (nhưng không đang trong thời gian đếm ngược khóa) -> Màu ĐỎ cảnh báo nghiêm trọng
	if (failedAttempts >= maxFailedAttempts) {
		return (
			<Tooltip
				content={`Đã nhập sai mã PIN ${failedAttempts}/${maxFailedAttempts} lần. Vui lòng đặt lại mã PIN mới cho học sinh.`}
				side='top'
			>
				<span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap cursor-default'>
					<ShieldAlert className='w-3.5 h-3.5 text-rose-600 shrink-0' />
					<span>
						Sai {failedAttempts}/{maxFailedAttempts} lần
					</span>
				</span>
			</Tooltip>
		);
	}

	// 5. Nếu số lần sai từ 1 đến dưới ngưỡng khóa -> Màu VÀNG cảnh báo nhắc nhở
	if (failedAttempts > 0) {
		return (
			<Tooltip
				content={`Đã nhập sai mã PIN ${failedAttempts} lần. Nếu nhập sai đủ ${maxFailedAttempts} lần tài khoản sẽ bị tạm khóa.`}
				side='top'
			>
				<span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap cursor-default'>
					<ShieldAlert className='w-3.5 h-3.5 text-amber-600 shrink-0' />
					<span>
						Sai {failedAttempts}/{maxFailedAttempts} lần
					</span>
				</span>
			</Tooltip>
		);
	}

	// 6. Mặc định: Đang học
	return (
		<span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#15803D] border border-[#ABEFC6] whitespace-nowrap'>
			<span className='w-1.5 h-1.5 rounded-full bg-[#15803D]' />
			<span>Đang học</span>
		</span>
	);
}

interface StudentPinBadgeProps {
	failedAttempts: number;
	lockedUntil: string | null;
	maxFailedAttempts?: number;
}

/**
 * @deprecated Đã gộp vào StudentStatusBadge. Giữ lại để tương thích các component cũ nếu có.
 */
export function StudentPinBadge({
	failedAttempts,
	lockedUntil,
	maxFailedAttempts = DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts,
}: StudentPinBadgeProps) {
	const isLocked = Boolean(lockedUntil) || failedAttempts >= maxFailedAttempts;

	if (isLocked) {
		return (
			<span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap'>
				<ShieldAlert className='w-3.5 h-3.5 text-rose-600 shrink-0' />
				<span>Khóa PIN</span>
			</span>
		);
	}

	if (failedAttempts > 0) {
		return (
			<span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap'>
				<ShieldAlert className='w-3.5 h-3.5 text-amber-600 shrink-0' />
				<span>
					Sai {failedAttempts}/{maxFailedAttempts} lần
				</span>
			</span>
		);
	}

	return (
		<span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap'>
			<ShieldCheck className='w-3.5 h-3.5 text-emerald-600 shrink-0' />
			<span>Hoạt động</span>
		</span>
	);
}

interface StudentClassBadgeProps {
	className: string;
	size?: "sm" | "md";
}

export function StudentClassBadge({
	className,
	size = "md",
}: StudentClassBadgeProps) {
	const isUnassigned =
		!className || className === "—" || className === "Chưa phân lớp";
	const isSmall = size === "sm";

	if (isUnassigned) {
		return (
			<span
				className={`text-slate-400 italic whitespace-nowrap ${
					isSmall ? "text-[11px]" : "text-[13px]"
				}`}
			>
				Chưa phân lớp
			</span>
		);
	}

	return (
		<span
			className={`inline-flex items-center bg-[#EAF2FF] text-[#0A62D6] border border-[#CFE1FB] whitespace-nowrap ${
				isSmall
					? "gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold"
					: "gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
			}`}
		>
			<School
				className={`text-[#0A62D6] shrink-0 ${
					isSmall ? "w-2.5 h-2.5" : "w-3.5 h-3.5"
				}`}
			/>
			<span>{className}</span>
		</span>
	);
}

interface StudentCoinsBadgeProps {
	currentCoins: number;
	totalEarnedCoins?: number;
	onClick?: () => void;
}

/**
 * Hiển thị số xu học sinh: Hộp 2 tầng (Ví hiện có / Tổng tích lũy)
 * Hỗ trợ onClick để mở lịch sử giao dịch ví xu Heo Đất
 * Đồng bộ 100% với giao diện bên Quản lý lớp học (ClassStudentsModal)
 */
export function StudentCoinsBadge({
	currentCoins,
	totalEarnedCoins,
	onClick,
}: StudentCoinsBadgeProps) {
	const current = currentCoins ?? 0;
	const total = totalEarnedCoins ?? current;

	const content = (
		<div
			onClick={onClick}
			role={onClick ? "button" : undefined}
			tabIndex={onClick ? 0 : undefined}
			onKeyDown={
				onClick
					? (e) => {
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								onClick();
							}
					  }
					: undefined
			}
			className={`inline-flex flex-col items-start justify-center py-1 px-2.5 rounded-xl border shadow-2xs min-w-[110px] select-none transition-all ${
				onClick
					? "bg-slate-50 border-slate-200/90 hover:border-amber-400 hover:bg-amber-50/70 hover:shadow-xs active:scale-98 cursor-pointer group"
					: "bg-slate-50 border-slate-200/80 cursor-default"
			}`}
		>
			{/* Dòng 1: Ví hiện có */}
			<div className='inline-flex items-center gap-1.5 text-amber-900'>
				<Image
					src='/wheel/coin.webp'
					alt='Ví xu'
					width={15}
					height={15}
					unoptimized
					style={{ height: "auto" }}
					className={`w-3.5 h-3.5 object-contain shrink-0 drop-shadow-xs ${
						onClick ? "group-hover:scale-110 transition-transform" : ""
					}`}
				/>
				<span className='font-heading font-black text-xs tabular-nums text-amber-950'>
					{current.toLocaleString("vi-VN")}
				</span>
				<span className='text-[12px] font-bold text-amber-700'>ví</span>
			</div>

			{/* Vạch ngăn mảnh */}
			<div className='w-full h-[1px] bg-slate-200/70 my-0.5' />

			{/* Dòng 2: Tổng tích lũy */}
			<div className='inline-flex items-center gap-1.5 text-slate-600'>
				<Image
					src='/wheel/coin.webp'
					alt='Tổng xu'
					width={14}
					height={14}
					unoptimized
					style={{ height: "auto" }}
					className='w-3.5 h-3.5 object-contain shrink-0 opacity-80'
				/>
				<span className='font-heading font-bold text-xs tabular-nums text-slate-700'>
					{total.toLocaleString("vi-VN")}
				</span>
				<span className='text-[12px] font-bold text-slate-500'>tổng</span>
			</div>
		</div>
	);

	if (onClick) {
		return (
			<Tooltip content='Click để xem lịch sử giao dịch ví xu Heo Đất' side='top'>
				{content}
			</Tooltip>
		);
	}

	return content;
}

interface StudentRewardsPetsBadgesProps {
	redeemedCount: number;
	petsCount: number;
	onViewRewards?: () => void;
	onViewPets?: () => void;
}

/**
 * Hiển thị cột Quà đã đổi & Thú cưng sở hữu dạng pill badge xếp dọc dùng chung cho bảng Quản lý học sinh & Sổ lớp
 */
export function StudentRewardsPetsBadges({
	redeemedCount,
	petsCount,
	onViewRewards,
	onViewPets,
}: StudentRewardsPetsBadgesProps) {
	return (
		<div className='flex flex-col items-center gap-1.5'>
			{redeemedCount > 0 ? (
				<Tooltip
					content='Bấm để xem chi tiết các món quà và tiền mặt đã đổi'
					side='top'
				>
					<button
						type='button'
						onClick={onViewRewards}
						className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#EAF2FF] text-[#0A62D6] border border-[#BFDBFE] hover:bg-[#D8E8FE] hover:border-[#93C5FD] shadow-2xs active:scale-95 transition-all cursor-pointer whitespace-nowrap group'
					>
						<Gift
							className='w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform'
							aria-hidden='true'
						/>
						<span>{redeemedCount} phần quà</span>
					</button>
				</Tooltip>
			) : (
				<span className='text-xs text-slate-400 italic whitespace-nowrap'>
					Chưa đổi quà
				</span>
			)}

			{petsCount > 0 ? (
				<Tooltip content='Xem túi đồ thú cưng & nhật ký EXP' side='top'>
					<button
						type='button'
						onClick={onViewPets}
						className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 hover:border-purple-300 shadow-2xs active:scale-95 transition-all cursor-pointer group'
					>
						<PawPrint
							className='w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform'
							aria-hidden='true'
						/>
						<span>{petsCount} thú cưng</span>
					</button>
				</Tooltip>
			) : (
				<span className='text-xs text-slate-400 italic whitespace-nowrap'>
					Chưa có thú cưng
				</span>
			)}
		</div>
	);
}

interface StudentMonthlyLeaderboardBadgeProps {
	summary?: StudentMonthlyLeaderboardSummary | null;
}

/**
 * Hiển thị tóm tắt 2 Bảng xếp hạng tháng hiện tại của học sinh:
 * - Dòng 1: BXH Top Xu Tháng Này (thứ hạng + số xu kiếm được trong tháng)
 * - Dòng 2: BXH Tiến Bộ (Nhóm Dẫn Đầu hoặc Nhóm Vươn Lên + thứ hạng)
 */
export function StudentMonthlyLeaderboardBadge({
	summary,
}: StudentMonthlyLeaderboardBadgeProps) {
	if (!summary || summary.topCoinsRank === null) {
		return (
			<span className='text-xs text-slate-400 italic whitespace-nowrap'>
				Chưa xếp hạng
			</span>
		);
	}

	const isTopThreeCoins = summary.topCoinsRank <= 3;
	const deltaText =
		summary.deltaCoins !== null
			? ` • ${summary.deltaCoins >= 0 ? "+" : ""}${summary.deltaCoins.toLocaleString("vi-VN")} xu so với tháng trước`
			: "";

	const tooltipContent = [
		`Top Xu tháng: Hạng ${summary.topCoinsRank}/${summary.topCoinsTotal} (${summary.monthlyEarnedCoins.toLocaleString("vi-VN")} xu)`,
		summary.progressGroup === "leaders" && summary.progressRank !== null
			? `Tiến bộ (Nhóm Dẫn Đầu): Hạng ${summary.progressRank}/${summary.progressTotal}${deltaText}`
			: summary.progressGroup === "risers" && summary.progressRank !== null
			? `Tiến bộ (Nhóm Vươn Lên): Hạng ${summary.progressRank}/${summary.progressTotal}${deltaText}`
			: "BXH Tiến Bộ: Chưa mở",
	].join(" | ");

	return (
		<Tooltip content={tooltipContent} side='top'>
			<div className='inline-flex flex-col items-start justify-center py-1 px-2.5 rounded-xl border border-slate-200/80 bg-slate-50 shadow-2xs min-w-[152px] select-none cursor-default'>
				{/* Dòng 1: Top Xu Tháng Này */}
				<div className='inline-flex items-center gap-1.5 whitespace-nowrap'>
					<Trophy
						className={`w-3.5 h-3.5 shrink-0 ${
							isTopThreeCoins ? "text-amber-500" : "text-[#0A62D6]"
						}`}
						aria-hidden='true'
					/>
					<span
						className={`font-heading font-black text-xs tabular-nums ${
							isTopThreeCoins ? "text-amber-700" : "text-[#0A62D6]"
						}`}
					>
						#{summary.topCoinsRank}
					</span>
					<span className='text-slate-300 text-[11px]'>•</span>
					<span className='font-heading font-bold text-xs tabular-nums text-slate-800'>
						{summary.monthlyEarnedCoins.toLocaleString("vi-VN")}
					</span>
					<Image
						src='/wheel/coin.webp'
						alt='Xu tháng'
						width={14}
						height={14}
						unoptimized
						style={{ height: "auto" }}
						className='w-3.5 h-3.5 object-contain shrink-0'
					/>
				</div>

				{/* Vạch ngăn mảnh đồng bộ với hộp Số dư Heo Đất */}
				<div className='w-full h-[1px] bg-slate-200/70 my-0.5' />

				{/* Dòng 2: BXH Tiến Bộ */}
				{summary.progressGroup === "leaders" && summary.progressRank !== null ? (
					<div className='inline-flex items-center gap-1.5 whitespace-nowrap'>
						<Flame className='w-3.5 h-3.5 text-amber-500 shrink-0' aria-hidden='true' />
						<span className='text-[11px] font-medium text-slate-600'>Dẫn đầu</span>
						<span className='font-heading font-bold text-[11px] text-slate-800 tabular-nums'>
							#{summary.progressRank}
						</span>
					</div>
				) : summary.progressGroup === "risers" && summary.progressRank !== null ? (
					<div className='inline-flex items-center gap-1.5 whitespace-nowrap'>
						<TrendingUp
							className='w-3.5 h-3.5 text-emerald-600 shrink-0'
							aria-hidden='true'
						/>
						<span className='text-[11px] font-medium text-slate-600'>Vươn lên</span>
						<span className='font-heading font-bold text-[11px] text-slate-800 tabular-nums'>
							#{summary.progressRank}
						</span>
					</div>
				) : (
					<span className='text-[11px] text-slate-400 italic whitespace-nowrap'>
						Tiến bộ: Chưa mở
					</span>
				)}
			</div>
		</Tooltip>
	);
}
