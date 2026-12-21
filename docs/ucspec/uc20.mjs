// UC20 – Quản lý đơn và xác nhận chuyển khoản. Trích từ AdminOrderController,
// AdminPaymentController, AdminPaymentService, OrderRepository và PaymentAuditLog.
export default {
  code: 'UC20',
  section: '3.1.4.15',
  heading: '3.1.4.15. Đặc tả use case UC20 – Quản lý đơn và xác nhận chuyển khoản',
  name: 'UC20 – Quản lý đơn và xác nhận chuyển khoản',
  summary: 'Quản trị viên tra cứu toàn bộ đơn hàng, xem chi tiết thanh toán và đối soát các giao dịch chuyển khoản do người dùng gửi minh chứng, từ đó xác nhận đã thu tiền hoặc từ chối.',
  primaryActors: 'Quản trị viên',
  secondaryActors: 'Người dùng gửi minh chứng chuyển khoản, Đối tác',
  pre: 'Quản trị viên đã đăng nhập. Có đơn hàng ở trạng thái chờ thanh toán hoặc giao dịch chuyển khoản đã được người dùng nộp minh chứng.',
  post: 'Đơn được cập nhật trạng thái phù hợp, giao dịch chuyển khoản được đối soát và mọi thao tác xác nhận đều có nhật ký kèm mã quản trị viên.',
  mainFlow: [
    ['1. Quản trị viên mở trang quản lý đơn, lọc theo trạng thái, phương thức thanh toán, khoảng ngày hoặc từ khóa.', '2. Giao diện gọi GET /admin/orders kèm bộ lọc và phân trang.'],
    ['', '3. Máy chủ xác thực vai trò quản trị, truy vấn đơn theo bộ lọc và trả danh sách kèm tổng số và trạng thái thanh toán.'],
    ['4. Quản trị viên chọn một đơn để xem chi tiết gồm khách hàng, dịch vụ, số đêm, tổng tiền, trạng thái và lịch sử thanh toán.', '5. Giao diện gọi GET /admin/orders/{orderId}; máy chủ trả thông tin đơn kèm các giao dịch liên quan.'],
    ['6. Quản trị viên mở danh sách giao dịch chuyển khoản chờ đối soát, giao diện gọi GET /admin/payments/pending.', '7. Máy chủ trả các giao dịch có trạng thái đã nộp minh chứng kèm mã đơn, số tiền, ngân hàng, mã tham chiếu và đường dẫn ảnh minh chứng.'],
    ['8. Quản trị viên mở ảnh minh chứng, đối chiếu nội dung chuyển khoản, số tài khoản nhận, số tiền và mã đơn với dữ liệu hệ thống.', ''],
    ['9. Nếu khớp, quản trị viên bấm xác nhận đã thanh toán, giao diện gọi POST /admin/payments/verify kèm mã đơn và mã giao dịch đối soát.', '10. Máy chủ kiểm tra quyền, kiểm tra giao dịch còn chờ, cập nhật giao dịch thành công và đơn sang trạng thái đã thanh toán.'],
    ['', '11. Máy chủ ghi bản ghi nhật ký thanh toán kèm mã quản trị viên, hành động xác nhận và thời điểm.'],
    ['', '12. Máy chủ tăng lượt dùng voucher nếu đơn có mã, thông báo cho người dùng và đối tác, rồi trả kết quả.'],
    ['13. Giao diện cập nhật danh sách và hiển thị thông báo xác nhận thành công.', ''],
  ],
  altFlows: [
    '9.1. Nếu quản trị viên phát hiện minh chứng không khớp, bấm từ chối; giao diện gọi POST /admin/payments/reject kèm lý do, máy chủ cập nhật giao dịch thất bại, ghi nhật ký và thông báo cho người dùng nộp lại.',
    '4.1. Nếu quản trị viên cần hỗ trợ người dùng bằng cách đánh dấu đã thanh toán nhưng không có minh chứng, điểm cuối xác nhận vẫn cho phép kèm ghi chú bắt buộc và được ghi vào nhật ký.',
    '2.1. Nếu đơn cần bị hủy do gian lận hoặc hết hạn thanh toán, quản trị viên dùng thao tác hủy đơn trong trang quản lý; hệ thống cập nhật trạng thái và nhả chỗ tương tự UC07.',
  ],
  excFlows: [
    '3.1. Nếu người dùng không có vai trò quản trị, máy chủ trả lỗi 403 và giao diện thông báo không có quyền truy cập.',
    '10.1. Nếu đơn đã thanh toán, đã hủy hoặc đã hoàn tiền, máy chủ trả lỗi 409 và giao diện thông báo giao dịch không thể xác nhận lại.',
    '10.2. Nếu giao dịch đã được xác nhận bởi quản trị viên khác, máy chủ trả lỗi 409 và giao diện tải lại trạng thái mới nhất.',
    '8.1. Nếu ảnh minh chứng không tải được, quản trị viên vẫn có thể xem mã tham chiếu và số tiền để đối chiếu với sao kê ngân hàng.',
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
:Mở danh sách đơn, áp bộ lọc;
:Xem chi tiết đơn và lịch sử thanh toán;
:Mở danh sách chuyển khoản chờ đối soát;
:Xem ảnh minh chứng và đối chiếu;
|Hệ thống VinTravel|
if (Có quyền quản trị?) then (không)
  :Trả lỗi 403;
  stop
else (có)
endif
|Quản trị viên|
if (Minh chứng khớp?) then (không)
  :Từ chối kèm lý do;
  |Hệ thống VinTravel|
  :Cập nhật giao dịch thất bại, ghi nhật ký;
  :Thông báo người dùng nộp lại;
  stop
else (có)
  :Xác nhận đã thanh toán;
  |Hệ thống VinTravel|
  if (Đơn còn chờ xác nhận?) then (không)
    :Trả lỗi 409;
    stop
  else (có)
    :Cập nhật giao dịch thành công;
    :Đánh dấu đơn đã thanh toán;
    :Ghi nhật ký kèm mã quản trị;
    :Tăng lượt dùng voucher nếu có;
    :Thông báo người dùng và đối tác;
  endif
endif
|Quản trị viên|
:Xem danh sách đã cập nhật;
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
participant "GD_QuanLyDon" as UI
participant "AdminOrderController" as OC
participant "AdminPaymentController" as PC
participant "AdminPaymentService" as Svc
database "OrderRepository" as OrderDB
database "PaymentTransactionRepository" as PayDB
database "PaymentAuditLogRepository" as AuditDB
participant "Thông báo" as Push

Admin -> UI : mở danh sách đơn, lọc
UI -> OC : GET /admin/orders?filters
OC -> OrderDB : findAll(filters, pageable)
OC --> UI : danh sách đơn

Admin -> UI : xem chi tiết đơn
UI -> OC : GET /admin/orders/{orderId}
OC -> PayDB : findByOrderId
OC --> UI : đơn và lịch sử thanh toán

Admin -> UI : mở giao dịch chờ đối soát
UI -> PC : GET /admin/payments/pending
PC -> PayDB : findByStatus(submitted)
PC --> UI : danh sách minh chứng

Admin -> UI : đối chiếu, bấm xác nhận
UI -> PC : POST /admin/payments/verify
PC -> Svc : verify(orderId, txnRef, admin)
Svc -> PayDB : findByIdForUpdate
alt Đã xử lý hoặc đơn không hợp lệ
  Svc --> PC : 409
else Chờ đối soát
  Svc -> PayDB : status = success
  Svc -> OrderDB : paymentStatus = paid, paidAt
  Svc -> AuditDB : save(log admin, action)
  Svc -> Push : notify(user, partner)
  Svc --> UI : xác nhận thành công
end

opt Từ chối minh chứng
  Admin -> UI : bấm từ chối, nhập lý do
  UI -> PC : POST /admin/payments/reject
  PC -> Svc : reject(txnId, reason, admin)
  Svc -> PayDB : status = failed
  Svc -> AuditDB : save(log)
  Svc -> Push : notify(user)
end
@enduml`,
};
