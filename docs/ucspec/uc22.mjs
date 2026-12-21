// UC22 – Quản lý banner khuyến mãi. Trích từ BannerController, BannerService,
// BannerRepository và màn hình quản lý banner.
export default {
  code: 'UC22',
  section: '3.1.4.17',
  heading: '3.1.4.17. Đặc tả use case UC22 – Quản lý banner khuyến mãi',
  name: 'UC22 – Quản lý banner khuyến mãi',
  summary: 'Quản trị viên tạo, cập nhật, sắp xếp thứ tự, bật hoặc tắt banner khuyến mãi hiển thị trên trang chủ để người dùng thấy nội dung theo đúng thời gian và vị trí cấu hình.',
  primaryActors: 'Quản trị viên',
  secondaryActors: 'Khách truy cập, Người dùng',
  pre: 'Quản trị viên đã đăng nhập. Ảnh banner đã được tải lên hoặc có đường dẫn hợp lệ.',
  post: 'Banner được lưu với tiêu đề, đường dẫn ảnh, liên kết đích, vị trí hiển thị, thứ tự và trạng thái. Chỉ banner đang hoạt động và còn trong thời hạn mới được trả cho giao diện công khai.',
  mainFlow: [
    ['1. Quản trị viên mở trang quản lý banner và bấm Tạo banner.', '2. Giao diện hiển thị biểu mẫu gồm tiêu đề, mô tả, ảnh, liên kết đích, vị trí hiển thị, thứ tự, ngày bắt đầu, ngày kết thúc và trạng thái.'],
    ['3. Quản trị viên điền thông tin, tải ảnh lên rồi bấm Lưu.', '4. Giao diện gửi POST /admin/banners kèm cấu hình banner và đường dẫn ảnh.'],
    ['', '5. Máy chủ kiểm tra quyền quản trị, tiêu đề không rỗng, ảnh hoặc liên kết hợp lệ, thời hạn đúng và thứ tự không âm.'],
    ['', '6. Máy chủ tạo bản ghi banner với trạng thái theo lựa chọn và trả kết quả.'],
    ['7. Giao diện hiển thị banner mới trong danh sách quản lý.', ''],
    ['8. Quản trị viên kéo thả hoặc nhập thứ tự để sắp xếp banner; giao diện gửi PATCH /admin/banners/reorder kèm danh sách mã và thứ tự mới.', '9. Máy chủ cập nhật thứ tự của từng banner trong một giao dịch và trả danh sách đã sắp xếp.'],
    ['10. Quản trị viên có thể tạm tắt hoặc bật lại banner; giao diện gửi PATCH /admin/banners/{id}/status.', '11. Máy chủ cập nhật trạng thái hoạt động của banner.'],
    ['12. Khách truy cập mở trang chủ, giao diện gọi GET /banners?position=home.', '13. Máy chủ trả các banner đang hoạt động, đúng vị trí, còn trong thời hạn, sắp xếp theo thứ tự tăng dần và giới hạn theo số lượng cấu hình.'],
    ['14. Giao diện hiển thịvòng banner, người dùng bấm một banner để đi tới liên kết đích tương ứng.', ''],
  ],
  altFlows: [
    '4.1. Nếu quản trị viên chỉ đổi ảnh hoặc văn bản mà không đổi thời hạn, giao diện dùng PUT /admin/banners/{id} để cập nhật tại chỗ.',
    '12.1. Nếu giao diện yêu cầu banner cho vị trí khác như trang tìm kiếm, máy chủ lọc theo đúng vị trí đã cấu hình.',
    '13.1. Nếu không có banner nào thỏa điều kiện, máy chủ trả danh sách rỗng và giao diện ẩn khu vực banner.',
  ],
  excFlows: [
    '5.1. Nếu tiêu đề để trống, ảnh không tải được, thời hạn sai hoặc thứ tự không hợp lệ, máy chủ trả lỗi 400 và giao diện yêu cầu chỉnh sửa.',
    '9.1. Nếu danh sách sắp xếp chứa mã banner không tồn tại, máy chủ trả lỗi 404 và giao diện tải lại danh sách.',
    '9.2. Nếu có thao tác sắp xếp khác diễn ra đồng thời, máy chủ trả lỗi 409 và giao diện tải lại thứ tự mới nhất.',
    '13.1. Nếu truy vấn công khai thất bại, giao diện bỏ qua banner và vẫn hiển thị nội dung chính của trang chủ.',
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
|Quản trị viên|
start
:Mở trang quản lý banner;
:Nhập tiêu đề, ảnh, liên kết, vị trí, thứ tự, thời hạn;
|Hệ thống VinTravel|
if (Dữ liệu hợp lệ?) then (không)
  :Trả lỗi 400;
  stop
else (có)
  :Lưu banner;
  :Trả kết quả;
endif
|Quản trị viên|
:Sắp xếp thứ tự, bật hoặc tắt banner;
|Hệ thống VinTravel|
if (Cập nhật hợp lệ?) then (không)
  :Trả lỗi 404 hoặc 409;
  stop
else (có)
  :Cập nhật thứ tự hoặc trạng thái;
endif
|Khách truy cập|
:Mở trang chủ;
|Hệ thống VinTravel|
:Trả banner hoạt động, đúng vị trí, còn hạn;
: Sắp theo thứ tự;
|Khách truy cập|
:Xem vòng banner, bấm liên kết đích;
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
actor "Quản trị viên" as Admin
actor "Khách truy cập" as Guest
participant "GD_Banner" as UI
participant "BannerController" as Ctrl
participant "BannerService" as Svc
database "BannerRepository" as BDB

Admin -> UI : điền cấu hình banner, tải ảnh
UI -> Ctrl : POST /admin/banners
Ctrl -> Svc : create(config)
alt Dữ liệu sai
  Svc --> UI : 400
else Hợp lệ
  Svc -> BDB : save(banner)
  Svc --> UI : banner
end

Admin -> UI : sắp xếp thứ tự hoặc đổi trạng thái
UI -> Ctrl : PATCH /admin/banners/reorder hoặc /{id}/status
Ctrl -> Svc : reorder(list) hoặc setStatus(id, active)
Svc -> BDB : update
Svc --> UI : danh sách cập nhật

Guest -> UI : mở trang chủ
UI -> Ctrl : GET /banners?position=home
Ctrl -> Svc : active(position, now)
Svc -> BDB : findByPositionAndActiveAndDateRangeOrderBySortOrder
BDB --> Svc : danh sách banner
Svc --> Ctrl : banner
Ctrl --> UI : danh sách hiển thị
UI --> Guest : vòng banner, liên kết đích
@enduml`,
};
