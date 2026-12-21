"use client";

import {
	ArrowLeftRight,
	Award,
	BarChart3,
	BellRing,
	Bot,
	Calendar,
	CheckCircle2,
	CircleDot,
	Clock,
	Coins,
	Contact,
	Eye,
	FileCheck2,
	FileSpreadsheet,
	Filter,
	Gift,
	HelpCircle,
	History,
	KeyRound,
	LayoutDashboard,
	Lightbulb,
	ListTodo,
	Lock,
	Mail,
	Maximize2,
	MessageSquare,
	MousePointerClick,
	PawPrint,
	Play,
	PlusCircle,
	RefreshCw,
	School,
	SlidersHorizontal,
	Sparkles,
	Trophy,
	UserCog,
	Users,
	Utensils,
	Zap,
	type LucideIcon,
} from "lucide-react";
import {
	Modal,
	ModalBody,
	ModalFooter,
	ModalHeader,
} from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import type {
	TeacherManualGuide,
	TeacherManualIconName,
	TeacherManualTone,
} from "../types";

export interface TeacherSidebarManualModalProps {
	guide: TeacherManualGuide | null;
	onClose: () => void;
}

const MANUAL_ICONS: Record<TeacherManualIconName, LucideIcon> = {
	"layout-dashboard": LayoutDashboard,
	"refresh-cw": RefreshCw,
	"mouse-pointer-click": MousePointerClick,
	sparkles: Sparkles,
	"bell-ring": BellRing,
	gift: Gift,
	trophy: Trophy,
	"file-check": FileCheck2,
	users: Users,
	zap: Zap,
	"maximize-2": Maximize2,
	"message-square": MessageSquare,
	"list-todo": ListTodo,
	"plus-circle": PlusCircle,
	bot: Bot,
	"sliders-horizontal": SlidersHorizontal,
	"bar-chart-3": BarChart3,
	calendar: Calendar,
	filter: Filter,
	"check-circle": CheckCircle2,
	"file-spreadsheet": FileSpreadsheet,
	"key-round": KeyRound,
	award: Award,
	"help-circle": HelpCircle,
	lock: Lock,
	school: School,
	contact: Contact,
	"user-cog": UserCog,
	"paw-print": PawPrint,
	"circle-dot": CircleDot,
	mail: Mail,
	"arrow-left-right": ArrowLeftRight,
	coins: Coins,
	utensils: Utensils,
	play: Play,
	history: History,
	eye: Eye,
	clock: Clock,
};

const TONE_STYLES: Record<
	TeacherManualTone,
	{
		card: string;
		iconWrap: string;
		highlight: string;
	}
> = {
	blue: {
		card: "border-blue-100 bg-blue-50/35",
		iconWrap: "bg-blue-100/90 text-[#0A62D6]",
		highlight: "bg-blue-100/80 text-[#0850B0]",
	},
	amber: {
		card: "border-amber-100 bg-amber-50/35",
		iconWrap: "bg-amber-100/90 text-amber-700",
		highlight: "bg-amber-100/80 text-amber-900",
	},
	emerald: {
		card: "border-emerald-100 bg-emerald-50/35",
		iconWrap: "bg-emerald-100/90 text-emerald-700",
		highlight: "bg-emerald-100/80 text-emerald-900",
	},
	rose: {
		card: "border-rose-100 bg-rose-50/35",
		iconWrap: "bg-rose-100/90 text-rose-600",
		highlight: "bg-rose-100/80 text-rose-900",
	},
	violet: {
		card: "border-violet-100 bg-violet-50/35",
		iconWrap: "bg-violet-100/90 text-violet-700",
		highlight: "bg-violet-100/80 text-violet-900",
	},
};

function renderHighlightedText(text: string, highlightClass: string) {
	const segments = text.split(/(\*\*[^*]+\*\*)/g);

	return segments.map((segment, index) => {
		if (segment.startsWith("**") && segment.endsWith("**")) {
			const keyword = segment.slice(2, -2);
			return (
				<strong
					key={`${keyword}-${index}`}
					className={cn(
						"font-bold px-1 py-0.5 rounded-md",
						highlightClass,
					)}
				>
					{keyword}
				</strong>
			);
		}

		return <span key={index}>{segment}</span>;
	});
}

/**
 * Popup hiển thị hướng dẫn nhanh (gọn nhẹ, có icon & highlight từ khóa)
 */
export function TeacherSidebarManualModal({
	guide,
	onClose,
}: TeacherSidebarManualModalProps) {
	const HeaderIcon = guide ? MANUAL_ICONS[guide.headerIcon] : HelpCircle;

	return (
		<Modal
			isOpen={Boolean(guide)}
			onClose={onClose}
			maxWidth='2xl'
			closeOnBackdrop
		>
			{guide && (
				<>
					<ModalHeader
						icon={<HeaderIcon className='w-5 h-5' />}
						title={guide.title}
						description={guide.subtitle}
						onClose={onClose}
					/>

					<ModalBody className='space-y-4'>
						{/* Mục tiêu trang - 1 câu tóm tắt gọn */}
						<section className='rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 flex items-start gap-3'>
							<div className='w-7 h-7 rounded-lg bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0 mt-0.5'>
								<Sparkles className='w-4 h-4' />
							</div>
							<div className='min-w-0'>
								<span className='text-[11px] font-extrabold uppercase tracking-wider text-[#0A62D6]'>
									Tóm tắt nhanh
								</span>
								<p className='text-[13px] text-slate-700 leading-relaxed mt-0.5'>
									{renderHighlightedText(
										guide.overview,
										"bg-blue-100/80 text-[#0850B0]",
									)}
								</p>
							</div>
						</section>

						{/* Danh sách chức năng dạng card icon màu trực quan */}
						<section className='space-y-2.5'>
							<h3 className='text-[11px] font-extrabold uppercase tracking-wider text-slate-400 px-0.5'>
								Làm được gì trên trang này?
							</h3>

							<div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5'>
								{guide.capabilities.map((item) => {
									const ItemIcon = MANUAL_ICONS[item.icon];
									const tone = TONE_STYLES[item.tone];

									return (
										<div
											key={item.title}
											className={cn(
												"rounded-xl border p-3 flex items-start gap-3 transition-colors",
												tone.card,
											)}
										>
											<div
												className={cn(
													"w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
													tone.iconWrap,
												)}
											>
												<ItemIcon className='w-4 h-4' />
											</div>

											<div className='min-w-0 space-y-0.5'>
												<h4 className='text-xs font-extrabold text-slate-900 leading-snug'>
													{item.title}
												</h4>
												<p className='text-xs text-slate-600 leading-relaxed'>
													{renderHighlightedText(
														item.description,
														tone.highlight,
													)}
												</p>
											</div>
										</div>
									);
								})}
							</div>
						</section>

						{/* Mẹo ngắn gọn */}
						{guide.tips.length > 0 && (
							<section className='rounded-xl bg-amber-50/75 border border-amber-200/80 px-4 py-3 space-y-1.5'>
								<div className='flex items-center gap-1.5 text-amber-800'>
									<Lightbulb className='w-4 h-4 shrink-0 text-amber-600' />
									<h3 className='text-[11px] font-extrabold uppercase tracking-wider'>
										Mẹo thao tác nhanh
									</h3>
								</div>
								<ul className='space-y-1'>
									{guide.tips.map((tip) => (
										<li
											key={tip}
											className='text-xs text-amber-950/90 leading-relaxed flex items-start gap-2'
										>
											<span className='text-amber-500 font-black mt-0.5'>
												•
											</span>
											<span>
												{renderHighlightedText(
													tip,
													"bg-amber-200/70 text-amber-950",
												)}
											</span>
										</li>
									))}
								</ul>
							</section>
						)}
					</ModalBody>

					<ModalFooter
						showSubmit={false}
						cancelLabel='Đã hiểu'
						onCancel={onClose}
					/>
				</>
			)}
		</Modal>
	);
}
