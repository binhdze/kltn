// UC08 – Đánh giá dịch vụ đã sử dụng. Trích từ ReviewController, ReviewService và ReviewRepository.
export default {
  code: 'UC08',
  section: '3.1.4.8',
  heading: '3.1.4.8. Đặc tả use case UC08 – Đánh giá dịch vụ đã sử dụng',
  name: 'UC08 – Đánh giá dịch vụ đã sử dụng',
  summary: 'Người dùng đã hoàn tất một đơn hàng gửi đánh giá theo thang điểm kèm nhận xét và hình ảnh cho dịch vụ đã sử dụng; hệ thống lưu đánh giá, cập nhật điểm trung bình của dịch vụ và cho phép quản trị viên kiểm duyệt.',
  primaryActors: 'Người dùng',
  secondaryActors: 'Quản trị viên kiểm duyệt, Đối tác nhận thông báo',
  pre: 'Người dùng đã đăng nhập, có đơn hàng thuộc dịch vụ cần đánh giá ở trạng thái đã thanh toán hoặc đã hoàn tất, và chưa từng gửi đánh giá cho đơn đó.',
  post: 'Đánh giá mới được lưu ở trạng thái chờ duyệt hoặc hoạt động tùy cấu hình, điểm trung bình và số lượt đánh giá của dịch vụ được tính lại, không cho phép đánh giá trùng cùng một đơn.',
  mainFlow: [
    ['1. Người dùng mở mục đơn hàng của mình và chọn dịch vụ đã sử dụng, bấm viết đánh giá.', '2. Giao diện gọi GET /orders/{orderPublicId}/review-eligibility để máy chủ kiểm tra quyền đánh giá.'],
    ['', '3. Máy chủ xác thực người dùng là chủ đơn, kiểm tra đơn đã thanh toán hoặc hoàn tất, dịch vụ tồn tại và đơn chưa có đánh giá.'],
    ['', '4. Máy chủ trả về thông tin dịch vụ, mã công khai dịch vụ và trạng thái đủ điều kiện kèm gợi ý các mục tiêu đánh giá (vị trí, giá, chất lượng).'],
    ['5. Người dùng chọn điểm từ 1 đến 5 sao, nhập nhận xét và có thể đính kèm hình ảnh rồi bấm gửi.', '6. Giao diện gửi POST /reviews kèm mã dịch vụ, điểm số, nội dung và các tệp ảnh; nếu đánh giá theo đơn thì kèm mã đơn.'],
    ['', '7. Bộ điều khiển kiểm tra dữ liệu: điểm từ 1 đến 5, nội dung không vượt quá 2000 ký tự và ảnh không vượt quá 5 tệp với kích thước cho phép.'],
    ['', '8. Dịch vụ đánh giá kiểm tra người dùng đã đánh giá dịch vụ này chưa; trong trường hợp gắn đơn thì kiểm tra đơn thuộc người dùng và chưa có đánh giá.'],
    ['', '9. Máy chủ lưu bản ghi đánh giá kèm điểm, nội dung, ngày tạo và danh sách đường dẫn ảnh đã tải lên.'],
    ['', '10. Máy chủ tính lại số lượt và điểm trung bình của dịch vụ, lưu vào bản ghi dịch vụ để hiển thị công khai.'],
    ['', '11. Máy chủ gửi thông báo tới đối tác và trả kết quả đánh giá cho giao diện.'],
    ['12. Giao diện hiển thị thông báo gửi đánh giá thành công và cập nhật điểm trung bình mới trên trang dịch vụ.', ''],
  ],
  altFlows: [
    '3.1. Nếu người dùng đánh giá dịch vụ từ trang chi tiết thay vì từ đơn hàng: máy chủ vẫn kiểm tra người dùng đã có đơn hợp lệ với dịch vụ; nếu có thì cho phép đánh giá và gắn mã đơn tương ứng.',
    '8.1. Nếu cấu hình hệ thống bật chế độ kiểm duyệt, bản ghi được lưu ở trạng thái chờ; đánh giá chỉ hiển thị công khai và chỉ được tính vào điểm trung bình sau khi quản trị viên phê duyệt.',
    '5.1. Nếu người dùng chỉ chấm điểm mà không nhập nhận xét, hệ thống vẫn chấp nhận đánh giá với nội dung để trống.',
  ],
  excFlows: [
    '3.2. Nếu người dùng không phải chủ đơn, đơn chưa thanh toán hoặc đã có đánh giá, máy chủ trả lỗi 403 hoặc 409 và giao diện thông báo không đủ điều kiện đánh giá.',
    '7.1. Nếu điểm số nằm ngoài khoảng 1 đến 5, nội dung quá dài hoặc tải quá nhiều ảnh, máy chủ trả lỗi 400 và giao diện yêu cầu chỉnh sửa.',
    '8.2. Nếu người dùng đã đánh giá cùng dịch vụ hoặc cùng đơn, máy chủ trả lỗi 409 và giao diện chỉ cho phép xem lại đánh giá cũ, không cho tạo mới.',
    '6.1. Nếu quá trình tải ảnh thất bại, giao diện thông báo không thể tải ảnh và cho phép gửi đánh giá lại không kèm ảnh.',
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
|Người dùng|
start
:Mở đơn đã sử dụng, bấm viết đánh giá;
|Hệ thống VinTravel|
:Kiểm tra chủ đơn, trạng thái đơn, chưa có đánh giá;
if (Đủ điều kiện?) then (không)
  :Trả lỗi 403 hoặc 409;
  stop
else (có)
  :Trả thông tin dịch vụ và mục đánh giá;
endif
|Người dùng|
:Chọn điểm 1 đến 5, nhập nhận xét, đính kèm ảnh;
|Hệ thống VinTravel|
if (Dữ liệu hợp lệ?) then (không)
  :Trả lỗi 400;
  stop
else (có)
  if (Đã đánh giá dịch vụ hoặc đơn này?) then (có)
    :Trả lỗi 409;
    stop
  else (không)
    :Lưu đánh giá;
    :Tính lại điểm trung bình và số lượt đánh giá;
    :Thông báo đối tác;
    :Trả kết quả;
  endif
endif
|Người dùng|
:Xem thông báo thành công, điểm mới;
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
actor "Người dùng" as User
participant "GD_DanhGia" as UI
participant "ReviewController" as Ctrl
participant "ReviewService" as Svc
database "OrderRepository" as OrderDB
database "ReviewRepository" as ReviewDB
database "ServiceRepository" as ServiceDB
participant "Đối tác" as Partner

User -> UI : mở đơn đã dùng, bấm viết đánh giá
UI -> Ctrl : GET /orders/{poid}/review-eligibility
Ctrl -> Svc : checkEligibility(order, user)
Svc -> OrderDB : findByPublicId(order)
Svc -> ReviewDB : existsByOrderId(order)
alt Không đủ điều kiện
  Svc --> Ctrl : 403 hoặc 409
else Đủ điều kiện
  Svc --> Ctrl : thông tin dịch vụ
end
Ctrl --> UI : trạng thái đủ điều kiện

User -> UI : chọn điểm, nhập nhận xét, chọn ảnh
UI -> Ctrl : POST /reviews
Ctrl -> Svc : create(request, user)
Svc -> Svc : kiểm tra điểm, nội dung, ảnh
Svc -> ReviewDB : existsByUserAndService hoặc existsByOrder
alt Đã đánh giá
  Svc --> Ctrl : 409
else Chưa đánh giá
  Svc -> ReviewDB : save(review)
  Svc -> ServiceDB : recalcRating(serviceId)
  ServiceDB --> Svc : điểm trung bình mới
  Svc -> Partner : thông báo đánh giá mới
  Svc --> Ctrl : đánh giá đã tạo
  Ctrl --> UI : 201
  UI --> User : thông báo thành công
end
@enduml`,
};
