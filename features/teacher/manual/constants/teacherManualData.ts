import { AppRoutes } from "@/constants/routes";
import type { TeacherManualGuide } from "../types";

/**
 * Kho dữ liệu hướng dẫn ngắn gọn theo từng mục trên Sidebar giáo viên.
 * Dùng cú pháp **từ khóa** để highlight trực quan trong popup.
 */
export const TEACHER_MANUAL_GUIDES: Record<string, TeacherManualGuide> = {
	[AppRoutes.TEACHER.DASHBOARD]: {
		id: "teacher-dashboard",
		href: AppRoutes.TEACHER.DASHBOARD,
		title: "Dashboard (Tổng quan)",
		subtitle: "Nắm nhanh toàn bộ việc cần xử lý trong ngày",
		headerIcon: "layout-dashboard",
		overview:
			"Bảng điều khiển tổng hợp **bài chờ duyệt**, **quà chờ duyệt**, **học sinh cần nhắc** và **thi đua xu** của lớp đang chọn.",
		capabilities: [
			{
				title: "Cập nhật theo lớp",
				description:
					"Xem đúng lớp đang chọn trên **Header** và bấm **Làm mới** để lấy số liệu tức thì.",
				icon: "refresh-cw",
				tone: "blue",
			},
			{
				title: "4 thẻ KPI điều hướng",
				description:
					"Bấm trực tiếp vào từng thẻ (**Bài chờ duyệt**, **Đang mở**, **Quà**, **Cần nhắc**) để mở trang xử lý.",
				icon: "mouse-pointer-click",
				tone: "amber",
			},
			{
				title: "Duyệt nhanh bài mới nộp",
				description:
					"Xem bài nộp gần nhất kèm **AI gợi ý chấm** và xác nhận **cộng xu** ngay.",
				icon: "sparkles",
				tone: "emerald",
			},
			{
				title: "Học sinh cần nhắc nhở",
				description:
					"Gom học sinh **chưa nộp / bị trả bài**, hỗ trợ **sao chép SĐT** phụ huynh.",
				icon: "bell-ring",
				tone: "rose",
			},
			{
				title: "Quà chờ duyệt",
				description:
					"Ưu tiên hiển thị **quà đổi xu & vòng quay** cần cô xác nhận trao.",
				icon: "gift",
				tone: "violet",
			},
			{
				title: "Nguồn xu & Top tháng",
				description:
					"Theo dõi **tổng xu đã phát** và **Top học sinh** tích cực nhất tháng.",
				icon: "trophy",
				tone: "amber",
			},
		],
		tips: [
			"Đầu ngày chỉ cần nhìn **4 thẻ KPI** và khối **Cần nhắc nhở** là nắm hết việc.",
			"Phụ trách nhiều lớp nhớ kiểm tra **tên lớp trên Header** trước khi duyệt.",
		],
	},
	[AppRoutes.TEACHER.SUBMISSIONS]: {
		id: "teacher-submissions",
		href: AppRoutes.TEACHER.SUBMISSIONS,
		title: "Duyệt bài tập",
		subtitle: "Theo dõi bài nộp và chấm bài trong Studio",
		headerIcon: "file-check",
		overview:
			"Xem các bài tập đang **còn hạn nộp**, kiểm tra **trạng thái nộp bài** của từng học sinh và mở **Studio chấm bài**.",
		capabilities: [
			{
				title: "Bài tập còn hạn nộp",
				description:
					"Xem danh sách bài tập đang mở (hoặc trong **thời gian ân hạn**) kèm số bài **chờ duyệt / đã duyệt**.",
				icon: "list-todo",
				tone: "blue",
			},
			{
				title: "Danh sách học sinh từng bài",
				description:
					"Bấm vào bài tập để xem chi tiết từng em: **Chờ duyệt**, **Đã duyệt**, **Trả về** hay **Chưa nộp**.",
				icon: "users",
				tone: "violet",
			},
			{
				title: "Chế độ Studio chấm bài",
				description:
					"Xem ảnh bài làm, đối chiếu **AI chấm gợi ý**, chỉnh **điểm / xu thưởng**, ghi lời phê hoặc trả bài.",
				icon: "maximize-2",
				tone: "emerald",
			},
			{
				title: "Chấm AI & duyệt hàng loạt",
				description:
					"Chạy **Chấm AI hàng loạt** hoặc **Duyệt hàng loạt** nhiều bài đạt chuẩn cùng lúc.",
				icon: "zap",
				tone: "amber",
			},
		],
		tips: [
			"Chạy **Chấm AI hàng loạt** trước để có sẵn gợi ý cho cả lớp rồi vào duyệt nhanh.",
			"Trong **Studio**, dùng nút **Trước / Tiếp** để chấm liền mạch từng học sinh.",
		],
	},
	[AppRoutes.TEACHER.MISSIONS]: {
		id: "teacher-missions",
		href: AppRoutes.TEACHER.MISSIONS,
		title: "Giao Bài Tập",
		subtitle: "Tạo bài tích xu, cài tiêu chí AI và xem tiến độ",
		headerIcon: "list-todo",
		overview:
			"Thiết lập **bài tập mới**, chọn **mức xu thưởng**, cài đặt **AI chấm tự động** và theo dõi tiến độ lớp.",
		capabilities: [
			{
				title: "4 thẻ KPI tiến độ",
				description:
					"Nắm nhanh bài **đang mở**, **quá hạn**, **tỷ lệ hoàn thành** và **tổng xu đã thưởng**.",
				icon: "bar-chart-3",
				tone: "blue",
			},
			{
				title: "Tạo, sửa & nhân bản",
				description:
					"Bấm **Giao bài tập mới** cho nhiều lớp hoặc **Nhân bản** bài cũ để dùng lại.",
				icon: "plus-circle",
				tone: "emerald",
			},
			{
				title: "Cài đặt AI & tự duyệt",
				description:
					"Chọn **trọng tâm AI chấm** và quy tắc **tự động duyệt** theo ngưỡng điểm / câu đúng.",
				icon: "bot",
				tone: "violet",
			},
			{
				title: "Lọc & đổi kiểu xem",
				description:
					"Lọc theo trạng thái (**Gần đây / Lưu trữ**), tìm kiếm và đổi giữa **Bảng / Thẻ**.",
				icon: "sliders-horizontal",
				tone: "amber",
			},
			{
				title: "Xem tiến độ & xóa loạt",
				description:
					"Mở **chi tiết tiến độ** từng học sinh hoặc chọn nhiều bài để **xóa hàng loạt**.",
				icon: "check-circle",
				tone: "rose",
			},
		],
		tips: [
			"Dùng **Nhân bản** trên bài tập tuần trước để không phải nhập lại tiêu chí AI.",
			"Kiểm tra kỹ **lớp áp dụng** và **hạn nộp** trước khi bấm lưu.",
		],
	},
	[AppRoutes.TEACHER.REWARDS]: {
		id: "teacher-rewards",
		href: AppRoutes.TEACHER.REWARDS,
		title: "Đổi quà",
		subtitle: "Duyệt quà Heo Đất và phần thưởng vòng quay",
		headerIcon: "gift",
		overview:
			"Theo dõi toàn bộ yêu cầu **đổi quà bằng xu** và **vòng quay may mắn**, xác nhận trao quà hoặc xuất danh sách.",
		capabilities: [
			{
				title: "Tra cứu Tháng / Năm",
				description:
					"Chọn **Tháng / Năm** ở góc trên để xem hiện tại hoặc tra lịch sử năm trước.",
				icon: "calendar",
				tone: "blue",
			},
			{
				title: "Lọc trạng thái & hình thức",
				description:
					"Lọc **Chờ duyệt / Đã duyệt / Từ chối**, phân loại **Đổi quà / Vòng quay**, xem **Bảng / Thẻ**.",
				icon: "filter",
				tone: "violet",
			},
			{
				title: "Duyệt hoặc từ chối",
				description:
					"Mở chi tiết yêu cầu để xác nhận **đã trao quà** hoặc **từ chối kèm lý do**.",
				icon: "check-circle",
				tone: "emerald",
			},
			{
				title: "Duyệt loạt & Xuất Excel",
				description:
					"Chọn nhiều đơn để **duyệt hàng loạt** hoặc tải **file Excel** phát quà trên lớp.",
				icon: "file-spreadsheet",
				tone: "amber",
			},
		],
		tips: [
			"Đầu buổi hãy lọc **Chờ cô duyệt** để xử lý nhanh các món quà học sinh vừa đổi.",
			"Bấm **Xuất Excel** khi chuẩn bị phát quà thật để đối chiếu không bị sót em nào.",
		],
	},
	[AppRoutes.TEACHER.STUDENTS]: {
		id: "teacher-students",
		href: AppRoutes.TEACHER.STUDENTS,
		title: "Danh sách học sinh",
		subtitle: "Theo dõi lớp đang chọn, thưởng xu và hỗ trợ PIN",
		headerIcon: "users",
		overview:
			"Danh sách học sinh của **lớp đang chọn trên Header**, giúp theo dõi **xu hiện tại**, **BXH**, **bài đã nộp** và thao tác nhanh.",
		capabilities: [
			{
				title: "Theo dõi xu, BXH & thông tin",
				description:
					"Xem nhanh **xu hiện tại**, thứ hạng **BXH**, trạng thái học tập và **thông tin phụ huynh** của cả lớp.",
				icon: "trophy",
				tone: "blue",
			},
			{
				title: "Click xem chi tiết trực tiếp",
				description:
					"Bấm trực tiếp trên từng dòng để xem **bài đã nộp**, **quà đã đổi**, **thú cưng** và **lịch sử xu**.",
				icon: "mouse-pointer-click",
				tone: "emerald",
			},
			{
				title: "Thưởng / Trừ xu & Đổi mã PIN",
				description:
					"Hỗ trợ **thưởng xu** (lẻ hoặc nhiều em), **đổi / mở khóa mật khẩu PIN** khi học sinh quên.",
				icon: "key-round",
				tone: "rose",
			},
			{
				title: "Lọc, tìm kiếm & Xuất Excel",
				description:
					"Tìm theo tên, lọc trạng thái (**Đang học / Khóa PIN**) và **Xuất Excel** danh sách lớp.",
				icon: "file-spreadsheet",
				tone: "amber",
			},
		],
		tips: [
			"Muốn xem lớp khác, chỉ cần đổi **lớp đang active trên Header**.",
			"Tick chọn nhiều học sinh để hiện thanh **thưởng xu** hoặc **xuất Excel** nhanh.",
		],
	},
	[AppRoutes.TEACHER.LEADERBOARD]: {
		id: "teacher-leaderboard",
		href: AppRoutes.TEACHER.LEADERBOARD,
		title: "Bảng xếp hạng",
		subtitle: "Vinh danh Top xu, nhóm tiến bộ và chốt sổ tháng",
		headerIcon: "trophy",
		overview:
			"Tổng hợp thi đua lớp theo tháng với **3 bảng xếp hạng**, bục vinh danh **Top 3** và chức năng **chốt sổ**.",
		capabilities: [
			{
				title: "3 bảng xếp hạng thi đua",
				description:
					"Chuyển giữa **Top Xu Tháng Này**, **Nhóm Dẫn Đầu** và **Nhóm Vươn Lên** (bứt tốc).",
				icon: "award",
				tone: "amber",
			},
			{
				title: "Bục vinh danh Top 3",
				description:
					"Hiển thị nổi bật **3 học sinh đứng đầu** cùng bảng thứ hạng đầy đủ cả lớp.",
				icon: "trophy",
				tone: "blue",
			},
			{
				title: "Chọn tháng & cách tính",
				description:
					"Tra cứu lịch sử theo tháng và bấm **Cách tính hạng** để xem tiêu chí minh bạch.",
				icon: "help-circle",
				tone: "violet",
			},
			{
				title: "Chốt sổ cuối tháng",
				description:
					"Tài khoản có quyền có thể bấm **Chốt sổ** để cố định kết quả thi đua tháng.",
				icon: "lock",
				tone: "emerald",
			},
		],
		tips: [
			"Tháng đầu tiên chưa có dữ liệu tháng trước nên 2 bảng **Tiến Bộ** sẽ chưa mở.",
			"Khen thưởng cả **Nhóm Vươn Lên** để tạo động lực cho học sinh có cố gắng mới.",
		],
	},
	[AppRoutes.TEACHER.CLASSES]: {
		id: "teacher-classes",
		href: AppRoutes.TEACHER.CLASSES,
		title: "Quản lý Lớp học",
		subtitle: "Tổ chức lớp / ca học và phân công giáo viên",
		headerIcon: "school",
		overview:
			"Quản lý toàn bộ **lớp học / ca học**, phân công **giáo viên phụ trách** và xem nhanh **học sinh từng lớp**.",
		capabilities: [
			{
				title: "Tạo, sửa & lưu trữ lớp",
				description:
					"Tạo **lớp học mới**, chỉnh sửa thông tin, **xóa tạm / khôi phục** hoặc lọc xem lớp đang hoạt động.",
				icon: "plus-circle",
				tone: "blue",
			},
			{
				title: "Phân công giáo viên",
				description:
					"Gán hoặc thay đổi **giáo viên phụ trách** cho từng lớp để họ thấy lớp trên **Header**.",
				icon: "user-cog",
				tone: "violet",
			},
			{
				title: "Xem học sinh trong lớp",
				description:
					"Mở nhanh **danh sách học sinh** đang thuộc lớp ngay trên từng dòng hoặc thẻ.",
				icon: "users",
				tone: "emerald",
			},
			{
				title: "Đổi kiểu xem & chọn loạt",
				description:
					"Chuyển giữa **Bảng / Thẻ**, tìm kiếm nhanh và dùng thanh **thao tác hàng loạt**.",
				icon: "sliders-horizontal",
				tone: "amber",
			},
		],
		tips: [
			"Sau khi tạo lớp mới, nhớ **phân công giáo viên** để cô giáo chọn được lớp trên thanh Header.",
			"Khi chưa dùng nữa nên chọn **lưu trữ / xóa tạm** để dễ khôi phục lại lớp khi cần.",
		],
	},
	[AppRoutes.TEACHER.MANAGE_STUDENTS]: {
		id: "teacher-manage-students",
		href: AppRoutes.TEACHER.MANAGE_STUDENTS,
		title: "Quản lý Học sinh",
		subtitle: "Hồ sơ toàn trường, chuyển lớp, xu và mã PIN",
		headerIcon: "contact",
		overview:
			"Quản lý học sinh **toàn trường**: thêm hồ sơ, **chuyển lớp**, **điều chỉnh xu**, **đổi PIN** và **xuất Excel**.",
		capabilities: [
			{
				title: "Thêm, sửa & quản lý hồ sơ",
				description:
					"Tạo **học sinh mới**, sửa thông tin, xóa tạm / khôi phục và theo dõi **sĩ số toàn trường**.",
				icon: "plus-circle",
				tone: "blue",
			},
			{
				title: "Chuyển lớp (lẻ / loạt)",
				description:
					"Chuyển **1 hoặc nhiều học sinh** sang lớp khác nhanh chóng qua thanh chọn hàng loạt.",
				icon: "arrow-left-right",
				tone: "violet",
			},
			{
				title: "Điều chỉnh xu & lịch sử",
				description:
					"Cộng / trừ **xu Heo Đất**, xem **lịch sử giao dịch xu** và **đặt lại mã PIN** cho học sinh.",
				icon: "coins",
				tone: "emerald",
			},
			{
				title: "Xuất Excel chia theo lớp",
				description:
					"Bấm **Xuất Excel** để tải file danh sách (tự chia sheet theo từng lớp hoặc theo lựa chọn).",
				icon: "file-spreadsheet",
				tone: "amber",
			},
		],
		tips: [
			"Trang này quản lý **toàn trường**; nếu chỉ chấm/xem riêng 1 lớp, hãy dùng **Danh sách học sinh**.",
			"Tick chọn nhiều học sinh để **chuyển lớp hàng loạt** chỉ trong 1 bước.",
		],
	},
	[AppRoutes.TEACHER.MANAGE_TEACHERS]: {
		id: "teacher-manage-teachers",
		href: AppRoutes.TEACHER.MANAGE_TEACHERS,
		title: "Quản lý Giáo viên",
		subtitle: "Tài khoản nhân sự, phân quyền và gán lớp",
		headerIcon: "user-cog",
		overview:
			"Quản lý tài khoản **giáo viên / nhân sự**, phân quyền **vai trò**, **gán lớp phụ trách** và hỗ trợ mật khẩu.",
		capabilities: [
			{
				title: "Tạo & phân quyền nhân sự",
				description:
					"Thêm **giáo viên mới**, cập nhật hồ sơ và phân quyền (**Giáo viên / Giáo viên trưởng**).",
				icon: "plus-circle",
				tone: "blue",
			},
			{
				title: "Gán lớp phụ trách",
				description:
					"Chọn các **lớp học** mà giáo viên được phép theo dõi, giao bài và duyệt thưởng.",
				icon: "school",
				tone: "emerald",
			},
			{
				title: "Đặt lại mật khẩu",
				description:
					"Cấp lại **mật khẩu đăng nhập** cho giáo viên khi quên hoặc cần mở khóa tài khoản.",
				icon: "key-round",
				tone: "rose",
			},
			{
				title: "Lọc & thao tác hàng loạt",
				description:
					"Tìm kiếm nhanh, lọc theo **vai trò / trạng thái** và xóa hoặc khôi phục tài khoản.",
				icon: "filter",
				tone: "amber",
			},
		],
		tips: [
			"Giáo viên mới tạo cần được **gán ít nhất 1 lớp** mới có dữ liệu khi đăng nhập.",
			"Chỉ cấp quyền **Giáo viên trưởng** cho người cần quản lý lớp, học sinh và cấu hình chung.",
		],
	},
	[AppRoutes.TEACHER.PET_MANAGEMENT]: {
		id: "teacher-manage-pets",
		href: AppRoutes.TEACHER.PET_MANAGEMENT,
		title: "Quản lý thú cưng",
		subtitle: "Danh mục thú cưng, thực phẩm, mốc tiến hóa & lịch sử",
		headerIcon: "paw-print",
		overview:
			"Quản lý **cửa hàng thú cưng**, **thực phẩm chăm sóc**, **mốc cấp độ tiến hóa** và **lịch sử mua** của học sinh.",
		capabilities: [
			{
				title: "Danh mục Thú cưng",
				description:
					"Thêm, chỉnh sửa **thú cưng** và cập nhật nhanh **giá xu** ngay trên thẻ.",
				icon: "paw-print",
				tone: "blue",
			},
			{
				title: "Thực phẩm chăm sóc",
				description:
					"Quản lý danh sách **thức ăn**, chỉ số no/kinh nghiệm và **giá bán bằng xu**.",
				icon: "utensils",
				tone: "emerald",
			},
			{
				title: "Mốc tiến hóa chung",
				description:
					"Cài đặt **ngưỡng kinh nghiệm / cấp độ** để thú cưng của học sinh tiến hóa.",
				icon: "sparkles",
				tone: "violet",
			},
			{
				title: "Lịch sử mua sắm",
				description:
					"Theo dõi **lịch sử đổi thú cưng & thức ăn** của học sinh theo thời gian.",
				icon: "history",
				tone: "amber",
			},
		],
		tips: [
			"Có thể bấm trực tiếp vào **giá xu** trên thẻ thú cưng/thực phẩm để sửa nhanh.",
			"Kiểm tra **Lịch sử mua** để cân đối giá bán phù hợp với lượng xu học sinh kiếm được.",
		],
	},
	[AppRoutes.TEACHER.WHEEL_CONFIG]: {
		id: "teacher-wheel-config",
		href: AppRoutes.TEACHER.WHEEL_CONFIG,
		title: "Cấu hình Vòng quay",
		subtitle: "Ô giải thưởng, xác suất trúng và chi phí lượt quay",
		headerIcon: "circle-dot",
		overview:
			"Thiết lập các **ô giải thưởng**, **tỷ lệ xác suất**, **giá mỗi lượt quay** và **quay thử mô phỏng** trước khi áp dụng.",
		capabilities: [
			{
				title: "Cơ cấu ô giải thưởng",
				description:
					"Thêm, sửa, xóa các **ô quà / xu** trên vòng quay và điều chỉnh **trọng số xác suất**.",
				icon: "circle-dot",
				tone: "blue",
			},
			{
				title: "Phân tích kinh tế vòng quay",
				description:
					"Theo dõi **chi phí lượt quay**, tỷ lệ hoàn xu dự kiến và cân bằng quỹ thưởng.",
				icon: "bar-chart-3",
				tone: "violet",
			},
			{
				title: "Mô phỏng & lịch sử quay",
				description:
					"Chạy **quay thử mô phỏng** để kiểm tra độ hợp lý và xem **lịch sử quay** thực tế.",
				icon: "play",
				tone: "emerald",
			},
			{
				title: "Cảnh báo chưa lưu",
				description:
					"Hiển thị badge **Có thay đổi chưa lưu** và nút **Đặt lại tất cả** nếu muốn hủy.",
				icon: "refresh-cw",
				tone: "amber",
			},
		],
		tips: [
			"Luôn xem bảng **Phân tích kinh tế** để tránh tỷ lệ hoàn xu vượt quá giá vé quay.",
			"Sau khi chỉnh sửa các ô, nhớ bấm **Lưu** (hoặc **Đặt lại tất cả** nếu muốn hoàn tác).",
		],
	},
	[AppRoutes.TEACHER.LEADERBOARD_CONFIG]: {
		id: "teacher-leaderboard-config",
		href: AppRoutes.TEACHER.LEADERBOARD_CONFIG,
		title: "Cấu hình Bảng xếp hạng",
		subtitle: "Lịch chốt sổ định kỳ và mức thưởng Top 1, 2, 3",
		headerIcon: "sliders-horizontal",
		overview:
			"Cài đặt **ngày chốt sổ cuối kỳ** và **mức xu thưởng Top 1, 2, 3** cho cả **3 bảng xếp hạng thi đua**.",
		capabilities: [
			{
				title: "Lịch chốt sổ định kỳ",
				description:
					"Thiết lập **thời điểm chốt sổ** hàng tháng và xem trước **kỳ chốt tiếp theo**.",
				icon: "clock",
				tone: "blue",
			},
			{
				title: "Thưởng Top 1, 2, 3",
				description:
					"Chỉnh **số xu thưởng** cho từng hạng trên cả **3 bảng** (Top Xu, Dẫn Đầu, Vươn Lên).",
				icon: "award",
				tone: "amber",
			},
			{
				title: "Áp dụng nhanh & mặc định",
				description:
					"Hỗ trợ **áp dụng cùng mức xu** cho cả 3 bảng hoặc **khôi phục mặc định** chỉ 1 bấm.",
				icon: "zap",
				tone: "emerald",
			},
			{
				title: "Theo dõi trạng thái chốt",
				description:
					"Xem số lớp đã chốt sổ trong tháng hiện tại và **kỳ áp dụng** của cấu hình mới.",
				icon: "calendar",
				tone: "violet",
			},
		],
		tips: [
			"Thay đổi cấu hình sau thời điểm chốt tháng hiện tại sẽ tự áp dụng cho **tháng kế tiếp**.",
			"Đảm bảo mức xu **Top 1 > Top 2 > Top 3** để hệ thống cho phép lưu cấu hình.",
		],
	},
	[AppRoutes.TEACHER.REPORT_CONFIG]: {
		id: "teacher-report-config",
		href: AppRoutes.TEACHER.REPORT_CONFIG,
		title: "Cấu hình Báo cáo",
		subtitle: "Gửi email tổng hợp lớp học định kỳ tự động",
		headerIcon: "mail",
		overview:
			"Thiết lập quy tắc **gửi báo cáo tự động** qua email theo **lớp học**, **người nhận** và **lịch gửi định kỳ**.",
		capabilities: [
			{
				title: "Tạo quy tắc báo cáo",
				description:
					"Bấm **Tạo cấu hình báo cáo** để đặt tên, chọn **các lớp tổng hợp** và **email nhận**.",
				icon: "plus-circle",
				tone: "blue",
			},
			{
				title: "Lịch gửi tự động",
				description:
					"Cài đặt **khung giờ & tần suất** gửi báo cáo định kỳ không cần thao tác tay.",
				icon: "clock",
				tone: "violet",
			},
			{
				title: "Xem trước & gửi thử",
				description:
					"Bấm **Xem trước / Gửi thử** để kiểm tra nội dung email mẫu trước khi bật chạy thật.",
				icon: "eye",
				tone: "emerald",
			},
			{
				title: "Theo dõi KPI & bật/tắt",
				description:
					"Xem tổng số cấu hình đang chạy qua **4 thẻ KPI** và bật, tắt, sửa hoặc xóa nhanh.",
				icon: "bar-chart-3",
				tone: "amber",
			},
		],
		tips: [
			"Nên dùng tính năng **Xem trước / Gửi thử** ngay sau khi tạo để chắc chắn email nhận đúng định dạng.",
			"Có thể gom nhiều lớp vào **1 quy tắc báo cáo** để quản lý tập trung vào một email.",
		],
	},
};

export function getTeacherManualGuideByHref(
	href: string,
): TeacherManualGuide | undefined {
	return TEACHER_MANUAL_GUIDES[href];
}
