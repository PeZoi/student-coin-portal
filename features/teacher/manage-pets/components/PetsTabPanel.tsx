"use client";

import React from "react";
import Image from "next/image";
import { ArrowRight, PawPrint, Search, Trash2, Users } from "lucide-react";
import {
	TeacherSelect,
	TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import { Tooltip } from "@/components/ui/tooltip";
import { getPetSpriteUrl } from "@/constants";
import { cn } from "@/lib/utils";
import { PET_THEME_STYLES } from "../constants/petUiMeta";
import { ManagedPetItem } from "../types";
import { InlinePriceEditor } from "./InlinePriceEditor";

interface PetsTabPanelProps {
	pets: ManagedPetItem[];
	isAdmin: boolean;
	searchQuery: string;
	onSearchChange: (val: string) => void;
	levelFilter: "all" | "2" | "3";
	onLevelFilterChange: (val: "all" | "2" | "3") => void;
	statusFilter: "all" | "active" | "inactive";
	onStatusFilterChange: (val: "all" | "active" | "inactive") => void;
	onEditPet: (pet: ManagedPetItem) => void;
	onDeletePet: (pet: ManagedPetItem) => void;
	onQuickUpdatePrice: (petId: string, newPrice: number) => void;
	onToggleActive: (petId: string) => void;
}

const LEVEL_FILTER_OPTIONS: TeacherSelectOption[] = [
	{ label: "Tất cả cấp tiến hóa", value: "all" },
	{ label: "2 Cấp tiến hóa", value: "2" },
	{ label: "3 Cấp tiến hóa", value: "3" },
];

const STATUS_FILTER_OPTIONS: TeacherSelectOption[] = [
	{ label: "Mọi trạng thái", value: "all" },
	{ label: "Đang mở bán", value: "active" },
	{ label: "Tạm ẩn", value: "inactive" },
];

export function PetsTabPanel({
	pets,
	isAdmin,
	searchQuery,
	onSearchChange,
	levelFilter,
	onLevelFilterChange,
	statusFilter,
	onStatusFilterChange,
	onEditPet,
	onDeletePet,
	onQuickUpdatePrice,
	onToggleActive,
}: PetsTabPanelProps) {
	return (
		<div className='space-y-5'>
			{/* Thanh Tìm kiếm & Lọc */}
			<div className='bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center gap-3'>
				<div className='relative flex-1'>
					<Search
						className='w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none'
						aria-hidden='true'
					/>
					<input
						type='text'
						value={searchQuery}
						onChange={(e) => onSearchChange(e.target.value)}
						placeholder='Tìm theo tên Pokémon, dạng tiến hóa...'
						className='w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/15 transition-all'
					/>
				</div>

				<div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:w-[380px] shrink-0'>
					<TeacherSelect
						size='sm'
						options={LEVEL_FILTER_OPTIONS}
						value={levelFilter}
						onChange={(val) =>
							onLevelFilterChange(
								val === "2" || val === "3" ? val : "all",
							)
						}
					/>
					<TeacherSelect
						size='sm'
						options={STATUS_FILTER_OPTIONS}
						value={statusFilter}
						onChange={(val) =>
							onStatusFilterChange(val as "all" | "active" | "inactive")
						}
					/>
				</div>
			</div>

			{/* Lưới Card Thú cưng */}
			{pets.length === 0 ? (
				<div className='bg-white rounded-2xl border border-[#E2E8F0] py-14 px-6 text-center shadow-2xs'>
					<div className='w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3'>
						<PawPrint className='w-6 h-6' aria-hidden='true' />
					</div>
					<p className='text-base font-bold text-[#0F172A]'>
						Không tìm thấy thú cưng phù hợp
					</p>
					<p className='text-xs sm:text-sm text-[#64748B] mt-1'>
						Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc phía trên.
					</p>
				</div>
			) : (
				<div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'>
					{pets.map((pet) => {
						const petTheme =
							(pet.element && PET_THEME_STYLES[pet.element]) ||
							PET_THEME_STYLES.water;
						const ownersCount = pet.ownersCount ?? 0;

						return (
							<article
								key={pet.id}
								className={cn(
									"rounded-2xl border shadow-2xs overflow-hidden flex flex-col justify-between transition-all duration-200",
									pet.isActive
										? "bg-white border-[#E2E8F0] hover:border-slate-300"
										: "bg-slate-200/90 border-slate-300 text-slate-500 shadow-none",
								)}
							>
								<div>
									{/* Header Card kèm Sprite Pokémon & Theme màu sân khấu */}
									<div
										className={cn(
											"p-5 border-b transition-colors",
											pet.isActive
												? cn(
														"bg-linear-to-b border-slate-100",
														petTheme.stageBg,
													)
												: "bg-slate-300/60 border-slate-300/80",
										)}
									>
										<div className=''>
											<div className='flex items-center gap-3.5 min-w-0 flex-1'>
												{/* Avatar Pokémon - Click để mở popup chỉnh sửa */}
												<Tooltip
													content="Nhấn vào ảnh để chỉnh sửa thú cưng"
													disabled={!isAdmin}
													side="top"
												>
													<div
														onClick={() => isAdmin && onEditPet(pet)}
														className={cn(
															"relative w-16 h-16 rounded-2xl border flex items-center justify-center shrink-0 shadow-2xs overflow-hidden transition-all",
															isAdmin &&
																"cursor-pointer hover:scale-105 active:scale-95 hover:ring-2 hover:ring-[#0A62D6]/30",
															pet.isActive
																? "bg-white/90 border-slate-200/80"
																: "bg-slate-300 border-slate-400/80",
														)}
													>
														{pet.isActive && (
															<div
																className={cn(
																	"absolute w-12 h-12 rounded-full blur-sm pointer-events-none",
																	petTheme.ringColor,
																)}
															/>
														)}
														<Image
															src={getPetSpriteUrl(pet.spriteId)}
															alt={pet.name}
															width={56}
															height={56}
															unoptimized
															style={{ height: "auto" }}
															className={cn(
																"relative z-10 w-14 h-14 object-contain select-none pointer-events-none drop-shadow-xs transition-all",
																!pet.isActive &&
																	"grayscale-[35%] opacity-70",
															)}
														/>
													</div>
												</Tooltip>

												{/* Tên & Giá xu đặt ngay dưới tên để không bị trống */}
												<div className='min-w-0 flex-1'>
													<div className="flex justify-between items-center">
														<Tooltip
															content="Nhấn vào tên để chỉnh sửa thú cưng"
															disabled={!isAdmin}
															side="top"
														>
															<div
																onClick={() => isAdmin && onEditPet(pet)}
																className={cn(
																	"group/pet-title",
																	isAdmin && "cursor-pointer",
																)}
															>
																<h3
																	className={cn(
																		"text-base sm:text-lg font-bold tracking-tight truncate transition-colors",
																		pet.isActive
																			? "text-[#0F172A] group-hover/pet-title:text-[#0A62D6]"
																			: "text-slate-700",
																	)}
																>
																	{pet.name}
																</h3>
															</div>
														</Tooltip>

														{/* Switch Đang bán / Tạm ẩn */}
														<div className='flex items-center gap-2 shrink-0 pt-0.5'>
															<span
																className={cn(
																	"text-xs font-bold select-none",
																	pet.isActive
																		? "text-emerald-700"
																		: "text-slate-500",
																)}
															>
																{pet.isActive ? "Đang bán" : "Tạm ẩn"}
															</span>
															<Tooltip
																content={
																	pet.isActive
																		? "Nhấn để tạm ẩn thú cưng khỏi cửa hàng"
																		: "Nhấn để mở bán lại thú cưng"
																}
																side="top"
															>
																<button
																	type='button'
																	role='switch'
																	aria-checked={pet.isActive}
																	onClick={() => onToggleActive(pet.id)}
																	className={cn(
																		"relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none cursor-pointer",
																		pet.isActive
																			? "bg-emerald-500"
																			: "bg-slate-400",
																	)}
																>
																	<span
																		className={cn(
																			"pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
																			pet.isActive
																				? "translate-x-4"
																				: "translate-x-0",
																		)}
																	/>
																</button>
															</Tooltip>
														</div>
													</div>

													{/* Giá mở bán xu & Số người sở hữu CÙNG HÀNG NGANG */}
													<div
														className='mt-1.5 flex justify-between items-center gap-1.5 flex-nowrap'
														onClick={(e) => e.stopPropagation()}
													>
														<InlinePriceEditor
															priceCoins={pet.priceCoins}
															onSavePrice={(newPrice) =>
																onQuickUpdatePrice(pet.id, newPrice)
															}
														/>

														<div className='flex items-center gap-1.5 shrink-0'>
															<Tooltip
																content={`Hiện có ${ownersCount} người đang sở hữu thú cưng này`}
																side="top"
															>
																<div
																	className={cn(
																		"inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border text-xs font-bold tabular-nums shrink-0 whitespace-nowrap transition-colors",
																		pet.isActive
																			? "bg-slate-50 border-slate-200/80 text-slate-600"
																			: "bg-slate-100 border-slate-300 text-slate-500",
																	)}
																>
																	<Users
																		className='w-3.5 h-3.5 text-slate-400 shrink-0'
																		aria-hidden='true'
																	/>
																	<span>{ownersCount}</span>
																</div>
															</Tooltip>

															{isAdmin && ownersCount === 0 && (
																<Tooltip
																	content="Xóa thú cưng (chưa có học sinh mua)"
																	side="top"
																>
																	<button
																		type="button"
																		onClick={() => onDeletePet(pet)}
																		aria-label={`Xóa thú cưng ${pet.name}`}
																		className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-rose-200/80 bg-rose-50/70 text-rose-600 hover:bg-rose-100 hover:border-rose-300 transition-colors cursor-pointer"
																	>
																		<Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
																	</button>
																</Tooltip>
															)}
														</div>
													</div>
												</div>
											</div>

											
										</div>
									</div>

									{/* Lộ trình các cấp tiến hóa */}
									<div
										className={cn(
											"px-5 py-3.5 transition-colors",
											pet.isActive ? "bg-white" : "bg-slate-200/50",
										)}
									>
										<p className='text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2'>
											Lộ trình tiến hóa ({pet.evolutionStages} cấp)
										</p>
										<div className='flex items-center gap-1.5 flex-wrap'>
											{pet.evolutions.map((evo, idx) => (
												<React.Fragment
													key={`${pet.id}-evo-${evo.stage}`}
												>
													<div
														className={cn(
															"inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border",
															pet.isActive
																? "bg-slate-50 border-slate-200/80"
																: "bg-slate-100/90 border-slate-300",
														)}
													>
														<Image
															src={getPetSpriteUrl(evo.spriteId)}
															alt={evo.name}
															width={24}
															height={24}
															unoptimized
															style={{ height: "auto" }}
															className={cn(
																"w-6 h-6 object-contain shrink-0",
																!pet.isActive &&
																	"grayscale-[35%] opacity-70",
															)}
														/>
														<span className='text-[11px] font-semibold text-slate-700'>
															<span
																className={cn(
																	"font-extrabold mr-1",
																	pet.isActive
																		? "text-[#0A62D6]"
																		: "text-slate-600",
																)}
															>
																Lv.{evo.stage}
															</span>
															<span className='truncate max-w-[90px]'>
																{evo.name}
															</span>
														</span>
													</div>
													{idx < pet.evolutions.length - 1 && (
														<ArrowRight
															className='w-3 h-3 text-slate-300 shrink-0'
															aria-hidden='true'
														/>
													)}
												</React.Fragment>
											))}
										</div>
									</div>
								</div>
							</article>
						);
					})}
				</div>
			)}
		</div>
	);
}
