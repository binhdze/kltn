// UC11 – Gửi yêu cầu hỗ trợ. Trích từ SupportController, SupportService và TicketRepository.
export default {
  code: 'UC11',
  section: '3.1.4.11',
  heading: '3.1.4.11. Đặc tả use case UC11 – Gửi yêu cầu hỗ trợ',
  name: 'UC11 – Gửi yêu cầu hỗ trợ',
  summary: 'Người dùng hoặc đối tác tạo phiếu hỗ trợ gửi tới đội ngũ quản trị, trao đổi thêm qua phiếu và xem lại trạng thái xử lý; hệ thống phát thông báo tới tất cả quản trị viên.',
  primaryActors: 'Người dùng, Đối tác',
  secondaryActors: 'Quản trị viên',
  pre: 'Người gửi đã đăng nhập với vai trò người dùng hoặc đối tác.',
  post: 'Phiếu hỗ trợ được tạo ở trạng thái mở kèm người gửi, tiêu đề, nội dung và thời điểm tạo; quản trị viên nhận thông báo và có thể phản hồi hoặc đóng phiếu.',
  mainFlow: [
    ['1. Người dùng mở mục Trợ giúp và chọn Gửi yêu cầu.', '2. Giao diện hiển thị biểu mẫu gồm tiêu đề, nội dung, loại yêu cầu và có thể kèm mã đơn hoặc mã dịch vụ.'],
    ['3. Người dùng điền thông tin và bấm Gửi.', '4. Giao diện gửi POST /support/tickets kèm tiêu đề, nội dung, loại yêu cầu và ngữ cảnh liên quan.'],
    ['', '5. Máy chủ kiểm tra vai trò người gửi, tiêu đề và nội dung không rỗng, độ dài nằm trong giới hạn quy định.'],
    ['', '6. Máy chủ tạo phiếu hỗ trợ với mã định danh riêng, trạng thái mở, người tạo và thời điểm tạo.'],
    ['', '7. Máy chủ gửi thông báo tới tất cả tài khoản có vai trò quản trị viên kèm mã phiếu và tiêu đề.'],
    ['', '8. Máy chủ trả phiếu vừa tạo cho giao diện.'],
    ['9. Giao diện hiển thị xác nhận gửi thành công và mã phiếu để người dùng theo dõi.', ''],
    ['10. Người dùng mở danh sách phiếu của mình, giao diện gọi GET /support/tickets/mine.', '11. Máy chủ trả các phiếu của người đó kèm trạng thái và phản hồi gần nhất.'],
    ['12. Người dùng chọn một phiếu và bấm phản hồi bổ sung, giao diện gửi POST /support/tickets/{id}/replies.', '13. Máy chủ kiểm tra quyền, lưu phản hồi, cập nhật thời điểm cập nhật phiếu và thông báo cho quản trị viên.'],
    ['14. Quản trị viên mở phiếu, trả lời hoặc đổi trạng thái sang đã giải quyết hoặc đã đóng; giao diện quản trị gọi POST /support/tickets/{id}/reply hoặc PATCH /support/tickets/{id}/status.', '15. Máy chủ lưu nội dung hoặc trạng thái mới, thông báo cho người gửi và cập nhật dòng thời gian phiếu.'],
    ['16. Người dùng xem lại phiếu và thấy câu trả lời cùng trạng thái mới.', ''],
  ],
  altFlows: [
    '1.1. Nếu đối tác gửi yêu cầu, phạm vi danh sách phiếu của người đó chỉ giới hạn ở các phiếu do đối tác tạo; nội dung quy trình không đổi.',
    '4.1. Nếu người dùng đính kèm mã đơn, máy chủ liên kết phiếu với đơn để quản trị viên tra cứu nhanh mà không cho phép người dùng đọc dữ liệu ngoài phạm vi.',
    '12.1. Nếu phiếu đã đóng, người dùng không thể thêm phản hồi và giao diện hiển thị nút mở lại yêu cầu.',
  ],
  excFlows: [
    '5.1. Nếu tiêu đề hoặc nội dung để trống, vượt quá độ dài cho phép hoặc người gửi có vai trò không được hỗ trợ, máy chủ trả lỗi 400 và giao diện yêu cầu chỉnh sửa.',
    '13.1. Nếu người dùng cố phản hồi phiếu của người khác, máy chủ trả lỗi 403 và giao diện thông báo không có quyền truy cập.',
    '7.1. Nếu không có quản trị viên nào hoạt động hoặc dịch vụ thông báo lỗi, phiếu vẫn được lưu nhưng không có thông báo đẩy; quản trị viên sẽ thấy phiếu khi mở trang quản lý.',
    '14.1. Nếu phiếu đã đóng mà quản trị viên cố đổi trạng thái, máy chủ trả lỗi 409 và yêu cầu mở lại trước.',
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
|Người dùng hoặc Đối tác|
start
:Mở biểu mẫu yêu cầu hỗ trợ;
:Nhập tiêu đề, nội dung, loại yêu cầu;
|Hệ thống VinTravel|
if (Dữ liệu hợp lệ?) then (không)
  :Trả lỗi 400;
  stop
else (có)
  :Tạo phiếu trạng thái mở;
  :Thông báo tất cả quản trị viên;
  :Trả phiếu và mã phiếu;
endif
|Người dùng hoặc Đối tác|
:Xem xác nhận và mã phiếu;
:Xem danh sách phiếu của mình;
if (Cần bổ sung thông tin?) then (có)
  :Gửi phản hồi bổ sung;
  |Hệ thống VinTravel|
  if (Có quyền và phiếu chưa đóng?) then (không)
    :Trả lỗi 403 hoặc 409;
    stop
  else (có)
    :Lưu phản hồi, cập nhật thời điểm;
  endif
endif
|Quản trị viên|
:Đọc phiếu, trả lời hoặc đổi trạng thái;
|Hệ thống VinTravel|
:Lưu nội dung hoặc trạng thái mới;
:Thông báo cho người gửi;
|Người dùng hoặc Đối tác|
:Xem câu trả lời và trạng thái mới;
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
actor "Người dùng/Đối tác" as Requester
actor "Quản trị viên" as Admin
participant "GD_HoTro" as UI
participant "SupportController" as Ctrl
participant "SupportService" as Svc
database "TicketRepository" as TicketDB
participant "Thông báo" as Push

Requester -> UI : điền tiêu đề, nội dung, loại
UI -> Ctrl : POST /support/tickets
Ctrl -> Svc : create(request, actor)
alt Dữ liệu không hợp lệ
  Svc --> Ctrl : 400
  Ctrl --> UI : yêu cầu chỉnh sửa
else Hợp lệ
  Svc -> TicketDB : save(ticket mở)
  Svc -> Push : broadcast(admins, ticketId, title)
  Svc --> Ctrl : ticket
  Ctrl --> UI : 201 mã phiếu
  UI --> Requester : xác nhận gửi
end

Requester -> UI : mở danh sách phiếu
UI -> Ctrl : GET /support/tickets/mine
Ctrl -> Svc : mine(actor)
Svc -> TicketDB : findAllByRequester
Svc --> UI : danh sách phiếu

opt Bổ sung thông tin
  Requester -> UI : gửi phản hồi
  UI -> Ctrl : POST /support/tickets/{id}/replies
  Ctrl -> Svc : reply(id, content, actor)
  Svc -> TicketDB : findById
  Svc -> TicketDB : save(reply), update updatedAt
  Svc -> Push : notifyAdmins
end

Admin -> Ctrl : POST /support/tickets/{id}/reply hoặc PATCH .../status
Ctrl -> Svc : adminReply hoặc updateStatus
Svc -> TicketDB : lưu nội dung hoặc trạng thái
Svc -> Push : notify(requester)
UI --> Requester : xem câu trả lời, trạng thái mới
@enduml`,
};
