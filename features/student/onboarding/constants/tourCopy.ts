import { OnboardingChapterId } from "./tourSteps";

export interface OnboardingStepCopy {
  chapterLabel: string;
  title: string;
  description: string;
  tip?: string;
}

export interface OnboardingChapterCopy {
  label: string;
  description: string;
}

/**
 * Nội dung chữ của từng bước trong Tour hướng dẫn
 * (Chỉnh sửa trực tiếp tại đây, không cần đụng vào selector hay logic điều hướng ở tourSteps.ts)
 */
export const ONBOARDING_STEP_COPY = {
  // 1. TRANG CHỦ -> BÀI TẬP
  "dashboard-piggy": {
    chapterLabel: "Trang chủ",
    title: "Thú Cưng & Heo Đất Xu",
    description:
      "Đây là nơi hiển thị tổng số xu bé tích lũy được và bạn Thú Cưng đang ra trận đồng hành cùng bé. Càng chăm làm bài, xu càng nhiều và thú cưng càng nhanh tiến hóa!",
    tip: "Mỗi khi bé hoàn thành bài tập hoặc được cô thưởng xu, thú cưng xuất trận sẽ tự động nhận thêm EXP.",
  },
  "dashboard-navbar": {
    chapterLabel: "Trang chủ",
    title: "Hồ Sơ, Thông Báo & Xem Lại Hướng Dẫn",
    description:
      "Chạm vào tên bé để xem Nhật ký xu, Đổi mã PIN hoặc mở lại Hướng dẫn sử dụng bất kỳ lúc nào. Đừng quên xem biểu tượng Chuông để đọc thông báo bài mới từ cô nhé!",
  },
  "dashboard-go-missions": {
    chapterLabel: "Trang chủ",
    title: "Nút Vào Trang Bài Tập",
    description:
      "Đây là nút mở Sổ Bài Tập hàng ngày. Bé hãy bấm trực tiếp vào nút 'Vào làm ngay' đang phát sáng để vào trang Bài Tập nhé!",
  },

  // 2. BÀI TẬP (/student/missions)
  "missions-tabs": {
    chapterLabel: "Bài tập",
    title: "Phân Loại Bài Tập",
    description:
      "3 thẻ giúp bé lọc nhanh bài Chưa xong (cần ưu tiên làm trước), bài Đã xong và bài Quá hạn.",
    tip: "Bé nên hoàn thành hết các bài ở mục Chưa xong trước hạn nộp để nhận tối đa xu thưởng!",
  },
  "missions-list": {
    chapterLabel: "Bài tập",
    title: "Mở Chi Tiết Bài Tập",
    description:
      "Mỗi ô là một bài tập cô giao (hoặc bài mẫu hướng dẫn). Bé hãy bấm trực tiếp vào ô bài tập đang phát sáng để mở xem đề bài và chỗ nộp bài nhé!",
  },
  "missions-submit": {
    chapterLabel: "Bài tập",
    title: "Khu Vực Xem Đề & Nộp Ảnh Bài Làm",
    description:
      "Đọc kỹ yêu cầu của cô, chọn hoặc chụp ảnh vở bài tập rõ nét rồi bấm nút Nộp bài. Hệ thống AI và cô giáo sẽ chấm điểm rồi cộng xu cho bé!",
  },

  // QUAY VỀ TRANG CHỦ -> VÒNG QUAY
  "dashboard-go-wheel": {
    chapterLabel: "Trang chủ",
    title: "Nút Vào Vòng Quay May Mắn",
    description:
      "Từ Trang chủ, bé hãy bấm trực tiếp vào nút 'Quay thưởng ngay' đang phát sáng để đi tới Vòng Quay May Mắn nhé!",
  },

  // 3. VÒNG QUAY (/student/wheel)
  "wheel-balance": {
    chapterLabel: "Vòng quay",
    title: "Số Dư Xu Hiện Có",
    description:
      "Thanh màu cam hiển thị tổng số xu hiện có trong Heo Đất để bé theo dõi trước mỗi lượt quay.",
  },
  "wheel-spin": {
    chapterLabel: "Vòng quay",
    title: "Bấm Trực Tiếp Nút QUAY Để Quay Thử!",
    description:
      "Bé hãy bấm trực tiếp vào nút QUAY ở chính giữa vòng quay để trải nghiệm quay thử miễn phí 1 lần nhé! Khi chơi thật, hệ thống ưu tiên dùng Lượt miễn phí trước rồi mới dùng xu.",
    tip: "Chạm thẳng vào tâm vòng quay đang phát sáng để xoay thử ngay!",
  },
  "wheel-gift": {
    chapterLabel: "Vòng quay",
    title: "Hộp Quà Thần Kỳ",
    description:
      "Khi quay trúng ô Hộp quà, quà sẽ cất vào đây. Bé bấm nút này để gửi link món quà yêu thích cho cô giáo đặt tặng!",
  },
  "wheel-history": {
    chapterLabel: "Vòng quay",
    title: "Lịch Sử Vòng Quay",
    description:
      "Xem lại toàn bộ giải thưởng bé và các bạn cùng lớp vừa quay trúng theo thời gian thực.",
  },

  // QUAY VỀ TRANG CHỦ -> ĐỔI QUÀ
  "dashboard-go-rewards": {
    chapterLabel: "Trang chủ",
    title: "Nút Vào Trang Đổi Quà",
    description:
      "Từ Trang chủ, bé hãy bấm trực tiếp vào nút 'Đổi quà ngay' đang phát sáng để vào khu vực Đổi Quà Heo Đất nhé!",
  },

  // 4. ĐỔI QUÀ (/student/rewards)
  "rewards-banner": {
    chapterLabel: "Đổi quà",
    title: "Tỷ Lệ Quy Đổi Xu",
    description:
      "Dòng này cho bé biết bao nhiêu xu đổi được bao nhiêu tiền mặt hoặc giá trị quà tặng tương ứng.",
  },
  "rewards-cash": {
    chapterLabel: "Đổi quà",
    title: "Đổi Xu Lấy Tiền Mặt",
    description:
      "Bấm vào đây để chọn số xu muốn đổi sang tiền mặt. Sau khi gửi yêu cầu, cô giáo sẽ duyệt và trao thưởng trực tiếp cho bé!",
  },
  "rewards-shopee": {
    chapterLabel: "Đổi quà",
    title: "Tự Chọn Quà Shopee Yêu Thích",
    description:
      "Dán link món quà bé thích trên Shopee kèm giá tiền, bấm gửi để cô giáo duyệt và đặt quà tặng tận tay bé!",
  },
  "rewards-schedule": {
    chapterLabel: "Đổi quà",
    title: "Ghi Chú Ngày Mở Cổng Đổi Quà",
    description:
      "Ở đây ghi rõ lịch các ngày mở cổng đổi quà hàng tháng và mức xu tối thiểu. Bé nhớ canh đúng ngày cổng mở để gửi yêu cầu đổi quà nhé!",
  },

  // QUAY VỀ TRANG CHỦ -> BẢNG XẾP HẠNG
  "dashboard-go-leaderboard": {
    chapterLabel: "Trang chủ",
    title: "Nút Vào Bảng Xếp Hạng",
    description:
      "Từ Trang chủ, bé hãy bấm trực tiếp vào nút 'Xem bảng vàng' đang phát sáng để vào Bảng Xếp Hạng lớp học nhé!",
  },

  // 5. BẢNG XẾP HẠNG (/student/leaderboard)
  "leaderboard-period": {
    chapterLabel: "Xếp hạng",
    title: "Chọn Tháng Xem Bảng Vàng",
    description:
      "Chuyển đổi giữa bảng xếp hạng Tháng Hiện Tại đang diễn ra và kết quả đã chốt của Tháng Trước.",
  },
  "leaderboard-boards": {
    chapterLabel: "Xếp hạng",
    title: "3 Bảng Thi Đua Công Bằng",
    description:
      "Gồm Top Xu (tổng xu cao nhất) và 2 nhóm thi đua tiến bộ: Dẫn Đầu và Vươn Lên — để bạn nào cố gắng cũng có cơ hội lên bảng vàng!",
  },
  "leaderboard-rule": {
    chapterLabel: "Xếp hạng",
    title: "Luật Xếp Hạng & Phần Thưởng",
    description:
      "Bấm vào nút này để đọc cách chia nhóm tiến bộ và xem phần thưởng xu hấp dẫn khi chốt bảng cuối tháng.",
  },

  // ĐI TỪ MENU -> CỬA HÀNG THÚ CƯNG
  "nav-open-menu-for-shop": {
    chapterLabel: "Mở Menu",
    title: "Mở Menu Điều Hướng",
    description:
      "Trên điện thoại, Cửa hàng thú cưng và Túi đồ nằm trong nút Menu 3 gạch ở góc trên bên phải. Bé chạm vào nút Menu đang sáng để mở nhé!",
  },
  "nav-click-mobile-pet-shop": {
    chapterLabel: "Mở Menu",
    title: "Chọn Mục Cửa Hàng Thú Cưng",
    description:
      "Bây giờ bé chạm vào ô 'Cửa hàng thú cưng' đang phát sáng trong menu để vào cửa hàng nhé!",
  },
  "nav-click-desktop-pet-shop": {
    chapterLabel: "Thanh Menu",
    title: "Vào Cửa Hàng Thú Cưng Từ Menu Trên",
    description:
      "Bé có thể vào Cửa Hàng Thú Cưng bất cứ lúc nào từ thanh menu trên cùng. Hãy bấm trực tiếp vào 'Cửa hàng thú cưng' đang phát sáng để mở trang nhé!",
  },

  // 6. CỬA HÀNG THÚ CƯNG (/student/pet-shop)
  "pet-shop-tabs": {
    chapterLabel: "Cửa hàng thú cưng",
    title: "Gian Hàng Thú Cưng & Thực Phẩm",
    description:
      "Dùng thanh tab này để chuyển qua lại giữa mua thêm Thú Cưng mới hoặc mua Thực Phẩm bổ dưỡng tăng EXP cho thú cưng.",
  },
  "pet-shop-grid": {
    chapterLabel: "Cửa hàng thú cưng",
    title: "Sưu Tầm & Xem Tiến Hóa",
    description:
      "Chạm vào thẻ thú cưng bất kỳ để xem trước lộ trình tiến hóa 2–3 cấp và dùng xu rước em ấy về túi nhé!",
  },

  // ĐI TỪ MENU -> TÚI ĐỒ
  "nav-open-menu-for-pets": {
    chapterLabel: "Mở Menu",
    title: "Mở Lại Menu Để Vào Túi Đồ",
    description:
      "Tương tự như vừa rồi, bé chạm vào nút Menu 3 gạch ở góc trên bên phải để mở ngăn chọn Túi đồ nhé!",
  },
  "nav-click-mobile-pets": {
    chapterLabel: "Mở Menu",
    title: "Chọn Mục Túi Đồ",
    description:
      "Bé chạm vào ô 'Túi đồ' đang phát sáng để vào xem danh sách thú cưng và thực phẩm của mình nhé!",
  },
  "nav-click-desktop-pets": {
    chapterLabel: "Thanh Menu",
    title: "Vào Túi Đồ Từ Menu Trên",
    description:
      "Bấm trực tiếp vào chữ 'Túi đồ' trên thanh menu để vào trang quản lý thú cưng và thực phẩm của bé nhé!",
  },

  // 7. TÚI ĐỒ (/student/pets)
  "pet-bag-tabs": {
    chapterLabel: "Túi đồ thú cưng",
    title: "Quản Lý Túi Đồ Thú Cưng",
    description:
      "Chuyển qua lại để xem các bạn Thú Cưng bé đang sở hữu và số lượng Thực Phẩm đang có trong túi.",
  },
  "pet-bag-content": {
    chapterLabel: "Túi đồ thú cưng",
    title: "Xuất Trận & Cho Ăn Tiến Hóa",
    description:
      "Chỉ thú cưng đang Xuất trận mới nhận EXP khi bé làm bài! Chạm vào thú cưng để cho ăn hoặc đổi bạn đồng hành. Ngay sau khi bấm Hoàn Thành, bé sẽ được mở Hộp Quà nhận Thú Cưng đầu tiên!",
  },
} as const satisfies Record<string, OnboardingStepCopy>;

export type OnboardingStepId = keyof typeof ONBOARDING_STEP_COPY;

/**
 * Tên và mô tả từng khu vực trong Cẩm nang hướng dẫn
 */
export const ONBOARDING_CHAPTER_COPY: Record<
  OnboardingChapterId,
  OnboardingChapterCopy
> = {
  dashboard: {
    label: "1. Trang chủ",
    description: "Thú cưng xuất trận, số xu tích lũy và các nút tính năng",
  },
  missions: {
    label: "2. Bài tập",
    description: "Cách lọc bài chưa xong, bấm mở bài và chụp ảnh nộp bài",
  },
  wheel: {
    label: "3. Vòng quay",
    description: "Cách bấm quay thử miễn phí, nhận hộp quà và xem lịch sử",
  },
  rewards: {
    label: "4. Đổi quà",
    description: "Tỷ lệ đổi tiền mặt, quà Shopee và lịch ngày mở cổng",
  },
  leaderboard: {
    label: "5. Xếp hạng",
    description: "Xem Top Xu, 2 bảng tiến bộ Dẫn Đầu/Vươn Lên và luật thưởng",
  },
  pet_shop: {
    label: "6. Cửa hàng",
    description: "Mở từ menu, mua thêm thú cưng mới và thực phẩm tăng EXP",
  },
  pets: {
    label: "7. Túi đồ",
    description: "Mở từ menu, chọn thú cưng xuất trận, cho ăn và tiến hóa",
  },
};

/**
 * Toàn bộ text giao diện của Modal chào mừng, Cẩm nang, Spotlight & Coachmark
 */
export const ONBOARDING_UI_COPY = {
  welcome: {
    title: "Chào Mừng Bé Đến Với Spark!",
    subtitle: "Khám phá lớp học tích xu cực vui dành riêng cho bé",
    giftAlt: "Quà chào mừng tân thủ",
    boxAlt: "Hộp quà thú cưng",
    badge: "Hướng Dẫn Tân Thủ",
    defaultStudentName: "bạn nhỏ",
    greetingPrefix: "Xin chào",
    greetingSuffix: "! Chào mừng con đã vào lớp học Heo Đất!",
    rewardBadge: "Quà Tặng Tân Thủ",
    rewardHeadline:
      "Hoàn thành hướng dẫn để nhận ngay 1 Thú Cưng Khởi Đầu miễn phí!",
    highlights: [
      {
        step: "1",
        text: "Làm bài tập cùng cô giáo để tích xu mỗi ngày",
        rowClass: "bg-sky-50/75 border-sky-200/90",
        badgeClass: "bg-gradient-to-b from-sky-400 to-blue-600",
      },
      {
        step: "2",
        text: "Quay may mắn, thi đua bảng vàng và đổi quà thật",
        rowClass: "bg-emerald-50/75 border-emerald-200/90",
        badgeClass: "bg-gradient-to-b from-emerald-400 to-teal-600",
      },
      {
        step: "3",
        text: "Mở khóa ngay Thú Cưng đầu tiên khi xem xong!",
        rowClass: "bg-purple-50/75 border-purple-200/90",
        badgeClass: "bg-gradient-to-b from-purple-400 to-violet-600",
      },
    ],
    startButton: "Bắt Đầu Xem Hướng Dẫn & Nhận Thú Cưng",
  },
  replayMenu: {
    title: "Cẩm Nang Hướng Dẫn",
    subtitle: "Chọn khu vực bé muốn xem lại hướng dẫn chi tiết",
    closeAriaLabel: "Đóng cẩm nang hướng dẫn",
    stepUnit: "bước",
    replayAllButton: "Xem hướng dẫn",
    closeButton: "Đóng",
  },
  spotlight: {
    tapHereBadge: "Chạm vào đây!",
  },
  coachmark: {
    closeAriaLabel: "Đóng hướng dẫn",
    homeChapterLabel: "Trang chủ",
    returningHomeText: "Đang quay về Trang chủ...",
    navigatingToPrefix: "Đang di chuyển sang trang",
    demoSpinRunningHint: "Đang quay thử vòng quay, chờ chút nhé...",
    demoSpinDoneHint: "Bé vừa quay thử xong rồi! Đang chuyển tiếp...",
    demoSpinIdleHint:
      "Chạm trực tiếp vào nút QUAY ở giữa vòng quay để quay thử miễn phí!",
    tapHighlightedHint:
      "Bé hãy chạm trực tiếp vào khu vực đang phát sáng nhé!",
    prevButton: "Quay lại",
    finishReplayButton: "Hoàn Thành",
    finishFirstTimeButton: "Hoàn Thành & Nhận Thú Cưng!",
    demoSpinRunningButton: "Đang quay thử...",
    actionRequiredButton: "Chạm vùng sáng để tiếp tục",
    nextButton: "Tiếp theo",
  },
  demoMission: {
    title: "[Bài mẫu hướng dẫn] Chụp ảnh trang vở luyện viết sạch đẹp",
    description:
      "Đây là bài tập minh họa để bé làm quen với cách xem yêu cầu và nộp bài. Khi cô giáo giao bài thật, bé hãy chọn ảnh bài làm rõ nét rồi bấm Nộp bài để nhận xu vào Heo Đất nhé!",
  },
  errors: {
    completeFailed: "Không thể hoàn tất hướng dẫn lúc này.",
  },
  formatStepCounter(stepIndex: number, totalSteps: number): string {
    return `Bước ${stepIndex + 1}/${totalSteps}`;
  },
  formatNavigatingStatus(chapterLabel: string): string {
    return chapterLabel === this.coachmark.homeChapterLabel
      ? this.coachmark.returningHomeText
      : `${this.coachmark.navigatingToPrefix} ${chapterLabel}...`;
  },
} as const;
