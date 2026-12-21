// UC15 – Yêu cầu chi trả doanh thu. Trích từ PayoutRequestService, WalletService, SettlementService,
// PayoutRequestController và giao diệnví đối tác.
export default {
  code: 'UC15',
  section: '3.1.4.12',
  heading: '3.1.4.12. Đặc tả use case UC15 – Yêu cầu chi trả doanh thu',
  name: 'UC15 – Yêu cầu chi trả doanh thu',
  summary: 'Đối tác xem số dư ví được cộng từ các đơn đã hoàn tất và gửi yêu cầu rút tiền; quản trị viên duyệt, hệ thống trừ số dư theo bút toán rút tiền và ghi nhận trạng thái chi trả.',
  primaryActors: 'Đối tác',
  secondaryActors: 'Quản trị viên, Hệ thống ví và bút toán',
  pre: 'Đối tác đã đăng nhập và có ví đối tác. Có ít nhất một giao dịch đối soát đơn hoàn tất làm tăng số dư khả dụng.',
  post: 'Yêu cầu chi trả được tạo ở trạng thái chờ với số tiền không vượt quá số dư khả dụng. Sau khi duyệt, số dư bị trừ và bút toán rút tiền được ghi vào sổ cái; yêu cầu chuyển sang trạng thái đã duyệt và sau đó đã chi trả.',
  mainFlow: [
    ['1. Đối tác mở trang ví và xem số dư khả dụng cùng lịch sử giao dịch.', '2. Giao diện gọi GET /partner/wallet để lấy số dư và các bút toán gần đây.'],
    ['', '3. Máy chủ xác thực vai trò đối tác, đọc ví theo mã đối tác và trả số dư khả dụng cùng danh sách giao dịch.'],
    ['4. Đối tác nhập số tiền muốn rút, thông tin tài khoản nhận và bấm gửi yêu cầu.', '5. Giao diện gửi POST /partner/payout-requests kèm số tiền và thông tin tài khoản.'],
    ['', '6. Máy chủ kiểm tra số tiền lớn hơn 0, không vượt quá số dư khả dụng và thông tin tài khoản hợp lệ.'],
    ['', '7. Máy chủ tạo yêu cầu chi trả ở trạng thái chờ kèm đối tác, số tiền, tài khoản nhận và thời điểm tạo; chưa trừ số dư tại bước này.'],
    ['', '8. Máy chủ trả yêu cầu vừa tạo và thông báo cho quản trị viên.'],
    ['9. Đối tác thấy yêu cầu trong danh sách với trạng thái chờ xử lý.', ''],
    ['10. Quản trị viên mở danh sách yêu cầu chờ duyệt và kiểm tra thông tin tài khoản cùng số dư của đối tác.', '11. Quản trị viên bấm duyệt, giao diện gọi POST /admin/payout-requests/{id}/approve.'],
    ['', '12. Máy chủ khóa yêu cầu, kiểm tra còn ở trạng thái chờ và số dư đối tác vẫn đủ, sau đó ghi bút toán rút tiền âm vào sổ cái và cập nhật số dư.'],
    ['', '13. Máy chủ cập nhật yêu cầu sang trạng thái đã duyệt, ghi người duyệt và thời điểm, rồi thông báo cho đối tác.'],
    ['14. Quản trị viên chuyển tiền ngoài hệ thống và bấm xác nhận đã chi trả, giao diện gọi POST /admin/payout-requests/{id}/complete.', '15. Máy chủ cập nhật yêu cầu sang trạng thái đã chi trả kèm mã giao dịch chuyển tiền nếu có.'],
    ['16. Đối tác thấy yêu cầu ở trạng thái已完成 và số dư ví đã giảm tương ứng.', ''],
  ],
  altFlows: [
    '2.1. Nếu đối tác chưa có ví, máy chủ tự tạo ví với số dư 0 khi truy vấn lần đầu và vẫn trả danh sách giao dịch rỗng.',
    '11.1. Nếu quản trị viên từ chối yêu cầu, giao diện gọi POST /admin/payout-requests/{id}/reject kèm lý do; máy chủ cập nhật trạng thái bị từ chối, không trừ số dư và thông báo lý do cho đối tác.',
    '14.1. Nếu yêu cầu đã được duyệt nhưng chưa chi trả, đối tác có thể xem trạng thái chờ chuyển tiền trong danh sách yêu cầu.',
  ],
  excFlows: [
    '6.1. Nếu số tiền không hợp lệ hoặc vượt quá số dư, máy chủ trả lỗi 400 và giao diện thông báo số dư không đủ.',
    '7.1. Nếu có yêu cầu khác đang chờ duyệt với tổng số tiền vượt quá số dư, máy chủ từ chối tạo thêm và yêu cầu đợi xử lý yêu cầu trước.',
    '12.1. Nếu số dư đã bị giao dịch khác trừ trong lúc duyệt, máy chủ trả lỗi 409 và yêu cầu làm mới danh sách trước khi duyệt lại.',
    '12.2. Nếu yêu cầu đã được xử lý bởi quản trị viên khác, máy chủ trả lỗi 409 và giao diện tải lại trạng thái mới.',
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
:Xem số dư ví và lịch sử giao dịch;
:Nhập số tiền và tài khoản nhận, gửi yêu cầu;
|Hệ thống VinTravel|
if (Số tiền hợp lệ và không vượt số dư?) then (không)
  :Trả lỗi 400;
  stop
else (có)
  :Tạo yêu cầu chi trả trạng thái chờ;
  :Thông báo quản trị viên;
endif
|Quản trị viên|
:Xem yêu cầu chờ duyệt;
if (Duyệt yêu cầu?) then (không)
  :Từ chối kèm lý do;
  |Hệ thống VinTravel|
  :Cập nhật trạng thái bị từ chối, giữ số dư;
  stop
else (có)
  |Hệ thống VinTravel|
  if (Yêu cầu còn chờ và số dư đủ?) then (không)
    :Trả lỗi 409;
    stop
  else (có)
    :Ghi bút toán rút tiền, trừ số dư;
    :Cập nhật trạng thái đã duyệt;
    :Thông báo đối tác;
  endif
endif
|Quản trị viên|
:Chuyển tiền và xác nhận đã chi trả;
|Hệ thống VinTravel|
:Cập nhật trạng thái đã chi trả;
|Đối tác|
:Xem trạng thái已完成 và số dư mới;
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
actor "Quản trị viên" as Admin
participant "GD_ViDoiTac" as UI
participant "PayoutRequestController" as Ctrl
participant "PayoutRequestService" as Svc
participant "WalletService" as Wallet
database "PayoutRequestRepository" as PRDB

Partner -> UI : mở ví
UI -> Ctrl : GET /partner/wallet
Ctrl -> Wallet : getOrCreate(partnerId)
Wallet --> UI : số dư và bút toán

Partner -> UI : nhập số tiền, tài khoản nhận
UI -> Ctrl : POST /partner/payout-requests
Ctrl -> Svc : create(request, partnerId)
Svc -> Wallet : getOrCreate(partnerId)
alt Số tiền sai hoặc vượt số dư
  Svc --> Ctrl : 400
else Hợp lệ
  Svc -> PRDB : save(pending)
  Svc -> Admin : thông báo yêu cầu mới
  Svc --> UI : yêu cầu chờ
end

Admin -> Ctrl : POST /admin/payout-requests/{id}/approve
Ctrl -> Svc : approve(id, adminId)
Svc -> PRDB : findByIdForUpdate
alt Không còn chờ hoặc đã xử lý
  Svc --> Ctrl : 409
else Chờ
  Svc -> Wallet : debit(partnerId, amount, WITHDRAWAL)
  Svc -> PRDB : status = approved, người duyệt
  Svc -> Partner : thông báo
end

Admin -> Ctrl : POST /admin/payout-requests/{id}/complete
Ctrl -> Svc : complete(id)
Svc -> PRDB : status = paid
Svc --> Partner : thông báo đã chi trả
@enduml`,
};
