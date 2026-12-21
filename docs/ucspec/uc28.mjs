// UC28 – Phản hồi đánh giá dịch vụ. Trích từ ReviewController.reply, ReviewService.reply
// và giao diện đối tác quản lý đánh giá.
export default {
  code: 'UC28',
  section: '3.1.4.19',
  heading: '3.1.4.19. Đặc tả use case UC28 – Phản hồi đánh giá dịch vụ',
  name: 'UC28 – Phản hồi đánh giá dịch vụ',
  summary: 'Đối tác đọc các đánh giá về dịch vụ của mình và gửi phản hồi công khai; hệ thống lưu phản hồi kèm thời gian, hiển thị cùng đánh giá và thông báo cho người đã đánh giá.',
  primaryActors: 'Đối tác',
  secondaryActors: 'Người dùng đã đánh giá',
  pre: 'Đối tác đã đăng nhập và sở hữu dịch vụ có đánh giá. Đánh giá đã được kiểm duyệt hoặc ở trạng thái cho phép phản hồi.',
  post: 'Phản hồi được lưu trong bản ghi đánh giá kèm mã đối tác, nội dung và thời điểm, hiển thị công khai dưới đánh giá tương ứng, đồng thời người dùng nhận thông báo.',
  mainFlow: [
    ['1. Đối tác mở trang quản lý đánh giá của một dịch vụ do mình sở hữu.', '2. Giao diện gọi GET /partner/reviews?serviceId=... để lấy danh sách đánh giá kèm điểm, nội dung và trạng thái phản hồi.'],
    ['', '3. Máy chủ xác thực quyền sở hữu dịch vụ và trả danh sách đánh giá theo thời gian tạo giảm dần.'],
    ['4. Đối tác chọn một đánh giá, đọc nội dung và nhập phản hồi rồi bấm Gửi.', '5. Giao diện gửi POST /partner/reviews/{reviewId}/reply kèm nội dung phản hồi.'],
    ['', '6. Máy chủ kiểm tra đánh giá tồn tại, thuộc dịch vụ của đối tác và nội dung phản hồi không rỗng, không vượt quá độ dài quy định.'],
    ['', '7. Máy chủ lưu nội dung phản hồi, mã đối tác và thời điểm phản hồi vào bản ghi đánh giá.'],
    ['', '8. Máy chủ gửi thông báo cho người dùng đã đánh giá kèm tên dịch vụ và mã đánh giá.'],
    ['', '9. Máy chủ trả đánh giá đã có phản hồi cho giao diện.'],
    ['10. Giao diện hiển thị phản hồi bên dưới đánh giá trong trang quản lý.', ''],
    ['11. Khách truy cập mở trang chi tiết dịch vụ thấy đánh giá kèm phản hồi của đối tác.', ''],
  ],
  altFlows: [
    '5.1. Nếu đối tác muốn chỉnh sửa phản hồi đã gửi, giao diện gửi PUT /partner/reviews/{reviewId}/reply; máy chủ ghi đè nội dung và cập nhật thời điểm phản hồi.',
    '3.1. Nếu đối tác lọc theo điểm thấp, máy chủ trả chỉ các đánh giá có điểm từ 1 đến 2 để xử lý trước.',
    '8.1. Nếu người dùng đã đánh giá không còn hoạt động hoặc không có thiết bị nhận thông báo, hệ thống vẫn lưu phản hồi và người dùng thấy khi mở lại trang dịch vụ.',
  ],
  excFlows: [
    '6.1. Nếu đánh giá không thuộc dịch vụ của đối tác, máy chủ trả lỗi 403 và giao diện thông báo không có quyền phản hồi.',
    '6.2. Nếu nội dung phản hồi để trống hoặc vượt quá độ dài cho phép, máy chủ trả lỗi 400 và giao diện yêu cầu nhập lại.',
    '6.3. Nếu đánh giá đang chờ kiểm duyệt và cấu hình không cho phản hồi khi chưa duyệt, máy chủ trả lỗi 409 và giao diện thông báo chờ phê duyệt.',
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
|Đối tác|
start
:Mở danh sách đánh giá của dịch vụ;
:Chọn đánh giá, nhập phản hồi, bấm gửi;
|Hệ thống VinTravel|
if (Đánh giá thuộc dịch vụ của đối tác?) then (không)
  :Trả lỗi 403;
  stop
else (có)
  if (Nội dung hợp lệ và được phép phản hồi?) then (không)
    :Trả lỗi 400 hoặc 409;
    stop
  else (có)
    :Lưu nội dung phản hồi và thời điểm;
    :Thông báo người đã đánh giá;
    :Trả đánh giá đã phản hồi;
  endif
endif
|Đối tác|
:Xem phản hồi trong trang quản lý;
|Khách truy cập|
:Xem đánh giá kèm phản hồi trên chi tiết dịch vụ;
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
actor "Đối tác" as Partner
actor "Người dùng" as User
participant "GD_DanhGiaDoiTac" as UI
participant "ReviewController" as Ctrl
participant "ReviewService" as Svc
database "ReviewRepository" as ReviewDB
database "ServiceRepository" as ServiceDB
participant "Thông báo" as Push

Partner -> UI : mở danh sách đánh giá dịch vụ
UI -> Ctrl : GET /partner/reviews?serviceId
Ctrl -> Svc : listForPartner(serviceId, partner)
Svc -> ServiceDB : kiểm tra chủ sở hữu
Svc -> ReviewDB : findByServiceIdOrderByCreatedAtDesc
Svc --> UI : danh sách đánh giá

Partner -> UI : nhập phản hồi, bấm gửi
UI -> Ctrl : POST /partner/reviews/{reviewId}/reply
Ctrl -> Svc : reply(reviewId, content, partner)
Svc -> ReviewDB : findById
Svc -> ServiceDB : kiểm tra dịch vụ thuộc đối tác
alt Không đúng quyền hoặc nội dung sai
  Svc --> UI : 403 hoặc 400
else Hợp lệ
  Svc -> ReviewDB : lưu reply, repliedAt
  Svc -> Push : notify(reviewer, reviewId)
  Svc --> UI : đánh giá đã phản hồi
end

User -> UI : mở chi tiết dịch vụ
UI -> ReviewDB : findByServiceId
UI --> User : đánh giá kèm phản hồi đối tác
@enduml`,
};
