"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppRoutes } from "@/constants/routes";
import {
	LayoutDashboard,
	FileCheck2,
	ListTodo,
	Gift,
	Users,
	Trophy,
	X,
	School,
	Contact,
	UserCog,
	Sliders,
	SlidersHorizontal,
	CircleDot,
	ShieldAlert,
	PawPrint,
	Bot,
	Clock,
	Mail,
	HelpCircle,
	Activity,
} from "lucide-react";
import { useUserStore } from "@/stores/useUserStore";
import { UserRole } from "@/constants/auth";
import { useSidebarBadges } from "@/features/teacher/shell/hooks/useSidebarBadges";
import {
	TeacherSidebarManualModal,
	getTeacherManualGuideByHref,
	type TeacherManualGuide,
} from "@/features/teacher/manual";

interface TeacherSidebarProps {
	isOpen?: boolean;
	onClose?: () => void;
}

interface NavItem {
	label: string;
	href: string;
	icon: typeof LayoutDashboard;
	badge?: string | number;
	badgeColor?: string;
}

interface TeacherSidebarNavContentProps {
	pathname: string | null;
	navItems: NavItem[];
	managementItems: NavItem[];
	adminItems: NavItem[];
	isAdmin: boolean;
	isSuperTeacher: boolean;
	onClose?: () => void;
	onOpenManual: (guide: TeacherManualGuide) => void;
}

function SidebarNavLink({
	item,
	isActive,
	onClose,
	onOpenManual,
}: {
	item: NavItem;
	isActive: boolean;
	onClose?: () => void;
	onOpenManual: (guide: TeacherManualGuide) => void;
}) {
	const Icon = item.icon;
	const manualGuide = getTeacherManualGuideByHref(item.href);

	return (
		<div
			className={`group flex items-center justify-between gap-1.5 rounded-xl text-xs font-bold transition-all pr-3.5 ${
				isActive
					? "bg-blue-50 text-blue-900 border border-blue-200/90 shadow-2xs"
					: "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
			}`}
		>
			<Link
				href={item.href}
				onClick={onClose}
				className='flex-1 min-w-0 flex items-center gap-3 pl-3.5 py-2.5'
			>
				<Icon
					className={`w-4 h-4 shrink-0 transition-colors ${
						isActive
							? "text-[#0A62D6]"
							: "text-slate-400 group-hover:text-slate-700"
					}`}
				/>
				<span className='truncate'>{item.label}</span>
			</Link>

			{(item.badge !== undefined || manualGuide) && (
				<div className='flex items-center shrink-0'>
					{item.badge !== undefined && (
						<span
							className={`text-[10px] font-black px-1.5 py-0.5 rounded-full border transition-all duration-200 ${
								item.badgeColor ||
								"bg-slate-100 text-slate-700 border-slate-200"
							}`}
						>
							{item.badge}
						</span>
					)}

					{manualGuide && (
						<button
							type='button'
							onClick={(e) => {
								e.preventDefault();
								e.stopPropagation();
								onOpenManual(manualGuide);
							}}
							title={`Xem hướng dẫn: ${item.label}`}
							aria-label={`Xem hướng dẫn ${item.label}`}
							className={`h-6 w-6 flex items-center justify-center rounded-lg overflow-hidden text-slate-400 hover:text-[#0A62D6] hover:bg-blue-100/80 transition-all duration-200 cursor-pointer opacity-75 lg:w-0 lg:opacity-0 lg:pointer-events-none lg:group-hover:w-6 lg:group-hover:opacity-100 lg:group-hover:pointer-events-auto lg:group-focus-within:w-6 lg:group-focus-within:opacity-100 lg:group-focus-within:pointer-events-auto ${
								item.badge !== undefined
									? "ml-1 lg:ml-0 lg:group-hover:ml-1 lg:group-focus-within:ml-1"
									: ""
							}`}
						>
							<HelpCircle className='w-3.5 h-3.5 shrink-0' />
						</button>
					)}
				</div>
			)}
		</div>
	);
}

function TeacherSidebarNavContent({
	pathname,
	navItems,
	managementItems,
	adminItems,
	isAdmin,
	isSuperTeacher,
	onClose,
	onOpenManual,
}: TeacherSidebarNavContentProps) {
	return (
		<nav className='flex-1 px-3 py-2 space-y-1 overflow-y-auto'>
			<div className='px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider'>
				Lớp học
			</div>

			{navItems.map((item) => {
				const isActive =
					pathname !== null &&
					(item.href === AppRoutes.TEACHER.DASHBOARD
						? pathname === AppRoutes.TEACHER.DASHBOARD
						: pathname === item.href ||
							pathname.startsWith(`${item.href}/`));

				return (
					<SidebarNavLink
						key={item.href}
						item={item}
						isActive={isActive}
						onClose={onClose}
						onOpenManual={onOpenManual}
					/>
				);
			})}

			{/* Quản lý cấp Trường (Dành riêng cho Super-Teacher & Admin) */}
			{(isAdmin || isSuperTeacher) && (
				<div className='pt-3 mt-2 border-t border-slate-100 space-y-1'>
					<div className='px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center justify-between'>
						<span>Tiện ích</span>
					</div>

					{managementItems.map((item) => {
						const isActive =
							pathname !== null && pathname.startsWith(item.href);

						return (
							<SidebarNavLink
								key={item.href}
								item={item}
								isActive={isActive}
								onClose={onClose}
								onOpenManual={onOpenManual}
							/>
						);
					})}
				</div>
			)}

			{/* Quản trị Hệ thống Tối cao (Độc quyền Admin) */}
			{isAdmin && (
				<div className='pt-3 mt-2 border-t border-slate-100 space-y-1'>
					<div className='px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center justify-between'>
						<span>Quản trị hệ thống</span>
					</div>

					{adminItems.map((item) => {
						const isActive =
							pathname !== null && pathname.startsWith(item.href);

						return (
							<SidebarNavLink
								key={item.href}
								item={item}
								isActive={isActive}
								onClose={onClose}
								onOpenManual={onOpenManual}
							/>
						);
					})}
				</div>
			)}
		</nav>
	);
}

function TeacherSidebarNavWithPathname(
	props: Omit<TeacherSidebarNavContentProps, "pathname">,
) {
	const pathname = usePathname();
	return <TeacherSidebarNavContent {...props} pathname={pathname} />;
}

export function TeacherSidebar({
	isOpen = false,
	onClose,
}: TeacherSidebarProps) {
	const { student } = useUserStore();
	const isAdmin = student?.role === UserRole.ADMIN;
	const isSuperTeacher = student?.role === UserRole.SUPER_TEACHER;
	const { pendingRewards, pendingSubmissions } = useSidebarBadges();
	const [activeManualGuide, setActiveManualGuide] =
		useState<TeacherManualGuide | null>(null);

	const navItems: NavItem[] = [
		{
			label: "Dashboard",
			href: AppRoutes.TEACHER.DASHBOARD,
			icon: LayoutDashboard,
		},
		{
			label: "Duyệt bài tập",
			href: AppRoutes.TEACHER.SUBMISSIONS,
			icon: FileCheck2,
			badge:
				pendingSubmissions > 0
					? pendingSubmissions > 99
						? "99+"
						: pendingSubmissions
					: undefined,
			badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
		},
		{
			label: "Giao Bài Tập",
			href: AppRoutes.TEACHER.MISSIONS,
			icon: ListTodo,
		},
		{
			label: "Đổi quà",
			href: AppRoutes.TEACHER.REWARDS,
			icon: Gift,
			badge:
				pendingRewards > 0
					? pendingRewards > 99
						? "99+"
						: pendingRewards
					: undefined,
			badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
		},
		{
			label: "Danh sách học sinh",
			href: AppRoutes.TEACHER.STUDENTS,
			icon: Users,
		},
		{
			label: "Bảng xếp hạng",
			href: AppRoutes.TEACHER.LEADERBOARD,
			icon: Trophy,
		},
	];

	const managementItems: NavItem[] = [
		{
			label: "Quản lý Lớp học",
			href: AppRoutes.TEACHER.CLASSES,
			icon: School,
		},
		{
			label: "Quản lý Học sinh",
			href: AppRoutes.TEACHER.MANAGE_STUDENTS,
			icon: Contact,
		},
		{
			label: "Quản lý Giáo viên",
			href: AppRoutes.TEACHER.MANAGE_TEACHERS,
			icon: UserCog,
		},
		{
			label: "Quản lý thú cưng",
			href: AppRoutes.TEACHER.PET_MANAGEMENT,
			icon: PawPrint,
		},
		{
			label: "Cấu hình Vòng quay",
			href: AppRoutes.TEACHER.WHEEL_CONFIG,
			icon: CircleDot,
		},
		{
			label: "Cấu hình Bảng xếp hạng",
			href: AppRoutes.TEACHER.LEADERBOARD_CONFIG,
			icon: SlidersHorizontal,
		},
		{
			label: "Cấu hình Báo cáo",
			href: AppRoutes.TEACHER.REPORT_CONFIG,
			icon: Mail,
		},
	];

	const adminItems: NavItem[] = [
		{
			label: "Tổng quan hệ thống",
			href: AppRoutes.TEACHER.ADMIN_DASHBOARD,
			icon: Activity,
		},
		{
			label: "Cấu hình Hệ thống",
			href: AppRoutes.TEACHER.SYSTEM_SETTINGS,
			icon: Sliders,
		},
		{
			label: "Quản lý Cronjob",
			href: AppRoutes.TEACHER.CRON_JOBS,
			icon: Clock,
		},
		{
			label: "Nhật ký AI Chấm bài",
			href: AppRoutes.TEACHER.AI_LOGS,
			icon: Bot,
		},
		{
			label: "Nhật ký An ninh & Logs",
			href: AppRoutes.TEACHER.AUDIT_LOGS,
			icon: ShieldAlert,
		},
	];

	const navProps: Omit<TeacherSidebarNavContentProps, "pathname"> = {
		navItems,
		managementItems,
		adminItems,
		isAdmin,
		isSuperTeacher,
		onClose,
		onOpenManual: setActiveManualGuide,
	};

	return (
		<>
			{/* Mobile Backdrop */}
			{isOpen && (
				<div
					onClick={onClose}
					className='fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden transition-opacity'
					aria-hidden='true'
				/>
			)}

			{/* Sidebar Container */}
			<aside
				className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col pt-safe pb-safe transition-transform duration-200 ease-in-out lg:translate-x-0 ${
					isOpen ? "translate-x-0" : "-translate-x-full"
				}`}
			>
				{/* Brand / Logo */}
				<div className='h-16 px-4 border-b border-[#E2E8F0] flex items-center justify-between lg:justify-center bg-white'>
					<Link
						href={AppRoutes.TEACHER.DASHBOARD}
						className='group flex items-center justify-center focus:outline-none py-1 transition-transform active:scale-95'
					>
						<div className='relative h-12 aspect-[897/482] transition-transform duration-200 group-hover:scale-105'>
							<Image
								src='/logo.webp'
								alt='Spark The Present Logo'
								fill
								sizes='120px'
								priority
								className='object-contain'
							/>
						</div>
					</Link>

					{/* Mobile close button */}
					<button
						type='button'
						onClick={onClose}
						className='lg:hidden p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer'
						aria-label='Đóng thanh điều hướng'
					>
						<X className='w-5 h-5' />
					</button>
				</div>

				{/* Navigation Menu (chỉ bọc Suspense phần đọc usePathname để logo + menu hiển thị ngay trong static shell) */}
				<Suspense
					fallback={
						<TeacherSidebarNavContent {...navProps} pathname={null} />
					}
				>
					<TeacherSidebarNavWithPathname {...navProps} />
				</Suspense>
			</aside>

			<TeacherSidebarManualModal
				guide={activeManualGuide}
				onClose={() => setActiveManualGuide(null)}
			/>
		</>
	);
}
