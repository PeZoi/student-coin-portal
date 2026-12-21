export type TeacherManualTone = "blue" | "amber" | "emerald" | "rose" | "violet";

export type TeacherManualIconName =
	| "layout-dashboard"
	| "refresh-cw"
	| "mouse-pointer-click"
	| "sparkles"
	| "bell-ring"
	| "gift"
	| "trophy"
	| "file-check"
	| "users"
	| "zap"
	| "maximize-2"
	| "message-square"
	| "list-todo"
	| "plus-circle"
	| "bot"
	| "sliders-horizontal"
	| "bar-chart-3"
	| "calendar"
	| "filter"
	| "check-circle"
	| "file-spreadsheet"
	| "key-round"
	| "award"
	| "help-circle"
	| "lock"
	| "school"
	| "contact"
	| "user-cog"
	| "paw-print"
	| "circle-dot"
	| "mail"
	| "arrow-left-right"
	| "coins"
	| "utensils"
	| "play"
	| "history"
	| "eye"
	| "clock";

export interface TeacherManualCapability {
	title: string;
	description: string;
	icon: TeacherManualIconName;
	tone: TeacherManualTone;
}

export interface TeacherManualGuide {
	id: string;
	href: string;
	title: string;
	subtitle: string;
	headerIcon: TeacherManualIconName;
	overview: string;
	capabilities: TeacherManualCapability[];
	tips: string[];
}
