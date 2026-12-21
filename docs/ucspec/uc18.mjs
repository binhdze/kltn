// UC18 – Xem báo cáo vận hành. Trích từ AdminDashboardService, PartnerDashboardService,
// AdminController, PartnerController và màn hình dashboard.
export default {
  code: 'UC18',
  section: '3.1.4.13',
  heading: '3.1.4.13. Đặc tả use case UC18 – Xem báo cáo vận hành',
  name: 'UC18 – Xem báo cáo vận hành',
  summary: 'Quản trị viên và đối tác xem các chỉ số tổng hợp về đơn hàng, doanh thu, tỷ lệ lấp đầy và chuyển đổi theo khoảng thời gian để đánh giá hiệu quả vận hành.',
  primaryActors: 'Quản trị viên, Đối tác',
  secondaryActors: 'Hệ thống tổng hợp dữ liệu',
  pre: 'Người xem đã đăng nhập với vai trò quản trị viên hoặc đối tác. Hệ thống có dữ liệu đơn hàng, dịch vụ và lịch phòng.',
  post: 'Người xem nhận được bộ chỉ số và chuỗi thời gian theo phạm vi được phép: quản trị viên thấy toàn hệ thống, đối tác chỉ thấy dữ liệu của dịch vụ mình sở hữu.',
  mainFlow: [
    ['1. Quản trị viên hoặc đối tác mở trang tổng quan và chọn khoảng thời gian (7 ngày, 30 ngày hoặc tùy chọn từ ngày đến ngày).', '2. Giao diện gọi GET /admin/dashboard hoặc GET /partner/dashboard kèm tham số thời gian.'],
    ['', '3. Máy chủ xác thực vai trò và xác định phạm vi dữ liệu: toàn hệ thống đối với quản trị viên, mã đối tác đối với đối tác.'],
    ['', '4. Hệ thống tổng hợp số đơn theo trạng thái, doanh thu từ các đơn đã thanh toán hoặc hoàn tất, số người dùng mới và số dịch vụ hoạt động.'],
    ['', '5. Hệ thống tính tỷ lệ lấp đầy phòng theo công thức số đêm đã đặt chia tổng số đêm khả dụng từ lịch phòng, và tỷ lệ chuyển đổi lượt xem thành đơn nếu có dữ liệu tracking.'],
    ['', '6. Hệ thống dựng chuỗi thời gian theo ngày cho số đơn và doanh thu để vẽ biểu đồ, cùng bảng xếp hạng dịch vụ hoặc đối tác có hiệu suất cao nhất.'],
    ['', '7. Máy chủ trả bộ chỉ số tổng hợp, chuỗi thời gian và bảng xếp hạng.'],
    ['8. Giao diện hiển thị các thẻ chỉ số, biểu đồ đường và bảng dữ liệu theo khoảng thời gian đã chọn.', ''],
  ],
  altFlows: [
    '2.1. Nếu người dùng đổi khoảng thời gian, giao diện gọi lại điểm cuối với tham số mới và làm mới toàn bộ thẻ chỉ số, biểu đồ.',
    '3.1. Nếu người xem là đối tác, hệ thống chỉ tính đơn và doanh thu của các dịch vụ thuộc đối tác đó; mọi chỉ số của đối tác khác bị loại.',
    '6.1. Nếu không có dữ liệu trong khoảng thời gian đã chọn, hệ thống vẫn trả bộ chỉ số với giá trị 0 và chuỗi thời gian rỗng để giao diện hiển thị trạng thái không có dữ liệu.',
  ],
  excFlows: [
    '3.1. Nếu người dùng không có vai trò phù hợp, máy chủ trả lỗi 403 và giao diện thông báo không có quyền xem báo cáo.',
    '2.1. Nếu khoảng thời gian sai (ngày bắt đầu sau ngày kết thúc hoặc vượt quá giới hạn), máy chủ trả lỗi 400 và giao diện yêu cầu chọn lại.',
    '4.1. Nếu truy vấn tổng hợp thất bại do lỗi cơ sở dữ liệu, máy chủ trả lỗi 500 và giao diện thông báo không thể tải báo cáo, giữ khoảng thời gian đã chọn để thử lại.',
  ],
  activity: `@startuml
skinparam backgroundColor white
skinparam shadowing false
skinparam defaultFontName Arial
skinparam activity {
  BackgroundColor #87CEEB
  BorderColor #333333
  FontSize 10
  StartColor black
  EndColor black
}
skinparam arrow {
  Color #333333
  FontSize 9
}
skinparam diamond {
  BackgroundColor #87CEEB
  BorderColor #333333
}
skinparam swimlane {
  BorderColor #999999
  TitleBackgroundColor #E5E5E5
  BackgroundColor white
  FontSize 11
}
|Quản trị viên hoặc Đối tác|
start
:Mở trang tổng quan, chọn khoảng thời gian;
|Hệ thống VinTravel|
if (Vai trò hợp lệ?) then (không)
  :Trả lỗi 403;
  stop
else (có)
  if (Khoảng thời gian hợp lệ?) then (không)
    :Trả lỗi 400;
    stop
  else (có)
    :Xác định phạm vi dữ liệu;
  endif
endif
:Tổng hợp đơn, doanh thu, người dùng, dịch vụ;
:Tính tỷ lệ lấp đầy và tỷ lệ chuyển đổi;
:Dựng chuỗi thời gian và bảng xếp hạng;
:Trả bộ chỉ số và biểu đồ;
|Quản trị viên hoặc Đối tác|
:Xem thẻ chỉ số, biểu đồ, bảng dữ liệu;
stop
@enduml`,
  sequence: `@startuml
skinparam backgroundColor white
skinparam shadowing false
skinparam defaultFontName Arial
skinparam sequence {
  ArrowColor #333333
  ActorBorderColor #333333
  LifeLineBorderColor #999999
  ParticipantBackgroundColor white
  ParticipantBorderColor #333333
  FontSize 9
}
autonumber
actor "Quản trị viên/Đối tác" as Viewer
participant "GD_Dashboard" as UI
participant "DashboardController" as Ctrl
participant "AdminDashboardService" as AdminSvc
participant "PartnerDashboardService" as PartnerSvc
database "OrderRepository" as OrderDB
database "ServiceRepository" as ServiceDB
database "RoomCalendarRepository" as CalDB

Viewer -> UI : chọn khoảng thời gian
alt Là quản trị viên
  UI -> Ctrl : GET /admin/dashboard?from&to
  Ctrl -> AdminSvc : aggregate(from, to)
  AdminSvc -> OrderDB : tổng hợp đơn và doanh thu toàn hệ thống
  AdminSvc -> ServiceDB : đếm dịch vụ hoạt động, người dùng mới
  AdminSvc -> CalDB : tổng đêm khả dụng và đã đặt
  AdminSvc -> OrderDB : xếp hạng đối tác, chuỗi thời gian
  AdminSvc --> Ctrl : chỉ số hệ thống
else Là đối tác
  UI -> Ctrl : GET /partner/dashboard?from&to
  Ctrl -> PartnerSvc : aggregate(partnerId, from, to)
  PartnerSvc -> ServiceDB : danh sách dịch vụ của đối tác
  PartnerSvc -> OrderDB : tổng hợp đơn và doanh thu theo dịch vụ
  PartnerSvc -> CalDB : tỷ lệ lấp đầy phòng của đối tác
  PartnerSvc --> Ctrl : chỉ số đối tác
end
Ctrl --> UI : thẻ chỉ số, chuỗi thời gian, bảng xếp hạng
UI --> Viewer : hiển thị biểu đồ và báo cáo
@enduml`,
};
