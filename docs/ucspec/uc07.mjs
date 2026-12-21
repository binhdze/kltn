// UC07 – Hủy đơn và yêu cầu hoàn tiền. Trích từ OrderController.cancel,
// OrderService.cancel và RefundService (requestRefund, decide, complete).
export default {
  code: 'UC07',
  section: '3.1.4.7',
  heading: '3.1.4.7. Đặc tả use case UC07 – Hủy đơn và yêu cầu hoàn tiền',
  name: 'UC07 – Hủy đơn và yêu cầu hoàn tiền',
  summary: 'Người dùng hủy đơn đặt chỗ chưa sử dụng, nhận lại chỗ cho hệ thống, và với đơn đã thanh toán thì gửi yêu cầu hoàn tiền để quản trị viên xem xét, chấp thuận hoặc từ chối, cuối cùng hoàn tất chuyển tiền.',
  primaryActors: 'Người dùng',
  secondaryActors: 'Quản trị viên, Đối tác cung cấp dịch vụ, Ví đối tác',
  pre: 'Người dùng đã đăng nhập và là chủ đơn. Đơn chưa bị hủy và chưa hoàn tiền.',
  post: 'Đơn bị hủy và chỗ được nhả lại cho hệ thống. Nếu đơn đã thanh toán và người dùng gửi yêu cầu hoàn tiền thì một phiếu hoàn tiền được tạo ở trạng thái chờ; khi quản trị viên chấp thuận và hoàn tất, đơn chuyển sang đã hoàn tiền và số tiền được ghi nhận trên ví đối tác theo bút toán hoàn tiền.',
  mainFlow: [
    ['1. Người dùng mở danh sách đơn của mình, chọn một đơn còn hiệu lực và bấm hủy đơn.', '2. Giao diện gọi POST /orders/{orderId}/cancel kèm lý do hủy.'],
    ['', '3. Máy chủ xác thực người dùng là chủ đơn và đơn chưa ở trạng thái đã hủy hay đã hoàn tiền.'],
    ['', '4. Máy chủ đặt trạng thái đơn là đã hủy, ghi lý do và thời điểm hủy, sau đó lưu lại.'],
    ['', '5. Chỗ của đơn được nhả khỏi danh sách giữ chỗ; các đêm phòng hoặc số chỗ chuyến đi trở nên khả dụng cho người khác.'],
    ['6. Người dùng thấy đơn chuyển sang trạng thái đã hủy.', ''],
    ['7. Nếu đơn đã thanh toán, người dùng bấm yêu cầu hoàn tiền và nhập lý do cùng số tiền mong muốn (có thể kèm thông tin tài khoản nhận).', '8. Giao diện gọi POST /orders/{orderId}/refund-request; máy chủ kiểm tra đơn thuộc về người dùng, đơn đã thanh toán, chưa có phiếu hoàn tiền đang xử lý, số tiền lớn hơn 0 và không vượt quá tổng tiền đơn.'],
    ['', '9. Máy chủ tạo phiếu hoàn tiền ở trạng thái chờ kèm lý do, số tiền, người yêu cầu và thời điểm tạo, rồi thông báo cho quản trị viên.'],
    ['', '10. Quản trị viên mở danh sách phiếu chờ duyệt và xem chi tiết đơn cùng lý do hoàn tiền.'],
    ['11. Quản trị viên quyết định chấp thuận hoặc từ chối kèm ghi chú; giao diện quản trị gọi POST /admin/refunds/{id}/decide.', '12. Máy chủ kiểm tra phiếu còn ở trạng thái chờ, cập nhật trạng thái đã chấp thuận hoặc bị từ chối, ghi người quyết định, ghi chú và thời điểm, rồi thông báo cho người dùng.'],
    ['13. Quản trị viên đã chuyển tiền cho khách và bấm xác nhận hoàn tất; giao diện gọi POST /admin/refunds/{id}/complete.', '14. Máy chủ kiểm tra phiếu đã được chấp thuận, đặt trạng thái hoàn tất, cập nhật đơn sang đã hoàn tiền, ghi bút toán hoàn tiền trên ví đối tác và thông báo cho người dùng.'],
    ['15. Người dùng nhận thông báo hoàn tiền đã hoàn tất và thấy số tiền nhận được.', ''],
  ],
  altFlows: [
    '4.1. Nếu đơn đang ở trạng thái đã thanh toán và hệ thống đã cấu hình chế độ hủy tự động hoàn tiền, máy chủ có thể tạo luôn phiếu hoàn tiền chờ duyệt cùng lúc với việc hủy đơn.',
    '8.1. Nếu đơn đã có phiếu hoàn tiền ở trạng thái chờ hoặc đã chấp thuận, người dùng không thể tạo thêm phiếu mới; giao diện hiển thị trạng thái phiếu hiện có.',
    '12.1. Nếu quản trị viên chấp thuận nhưng chưa chuyển tiền, phiếu giữ ở trạng thái đã chấp thuận và người dùng nhận thông báo đang chờ chuyển tiền.',
  ],
  excFlows: [
    '3.1. Nếu người dùng không phải chủ đơn, máy chủ trả lỗi 403 và giao diện thông báo không có quyền hủy đơn này.',
    '3.2. Nếu đơn đã hủy trước đó, máy chủ trả lỗi 409 và giao diện thông báo đơn đã ở trạng thái hủy.',
    '8.2. Nếu đơn chưa thanh toán, máy chủ trả lỗi 400 và giao diện thông báo chỉ đơn đã thanh toán mới được yêu cầu hoàn tiền.',
    '8.3. Nếu số tiền mong muốn vượt quá tổng tiền đã thanh toán, máy chủ trả lỗi 400 và giao diện yêu cầu nhập lại số tiền.',
    '12.2. Nếu phiếu đã được xử lý bởi người khác, máy chủ trả lỗi 409 và giao diện tải lại trạng thái mới nhất.',
    '14.1. Nếu phiếu chưa được chấp thuận mà quản trị viên bấm hoàn tất, máy chủ trả lỗi 409 và giao diện yêu cầu chấp thuận trước.',
    '1.1. Nếu đơn đã qua ngày sử dụng dịch vụ, hệ thống vẫn cho hủy nhưng ghi chú rằng đơn không còn trong chính sách hoàn tiền và quản trị viên có thể từ chối hoàn tiền.',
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
:Chọn đơn còn hiệu lực;
:Nhập lý do, bấm hủy đơn;
|Hệ thống VinTravel|
if (Là chủ đơn và đơn chưa hủy?) then (không)
  :Trả lỗi 403 hoặc 409;
  stop
else (có)
  :Đặt trạng thái đã hủy, ghi lý do và thời điểm;
  :Nhả chỗ cho hệ thống;
endif
|Người dùng|
:Xem đơn đã hủy;
if (Đơn đã thanh toán và muốn hoàn tiền?) then (có)
  :Nhập lý do và số tiền;
  |Hệ thống VinTravel|
  if (Đơn đã thanh toán, chưa có phiếu, số tiền hợp lệ?) then (không)
    :Trả lỗi 400;
    stop
  else (có)
    :Tạo phiếu hoàn tiền trạng thái chờ;
    :Thông báo quản trị viên;
  endif
  |Quản trị viên|
  :Xem chi tiết phiếu và đơn;
  :Chọn chấp thuận hoặc từ chối kèm ghi chú;
  |Hệ thống VinTravel|
  if (Phiếu còn chờ?) then (không)
    :Trả lỗi 409;
    stop
  else (có)
    :Cập nhật trạng thái quyết định;
    :Thông báo người dùng;
  endif
  |Quản trị viên|
  if (Chấp thuận?) then (có)
    :Chuyển tiền cho khách;
    :Bấm hoàn tất;
    |Hệ thống VinTravel|
    :Đặt phiếu hoàn tất, đơn đã hoàn tiền;
    :Ghi bút toán hoàn tiền trên ví đối tác;
    :Thông báo người dùng;
  else (không)
    :Kết thúc, đơn giữ đã hủy;
  endif
else (không)
  :Kết thúc;
endif
|Người dùng|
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
  BoxBackgroundColor white
  BoxBorderColor #999999
  FontSize 9
}
autonumber
actor "Người dùng" as User
actor "Quản trị viên" as Admin
participant "GD_DonHang" as UI
participant "OrderController" as OC
participant "OrderService" as OS
participant "RefundController" as RC
participant "RefundService" as RS
database "OrderRepository" as OrderDB
database "RefundRequestRepository" as RefundDB
database "WalletService" as Wallet

User -> UI : chọn đơn, nhập lý do hủy
UI -> OC : POST /orders/{orderId}/cancel
OC -> OS : cancel(orderId, reason, user)
OS -> OrderDB : findById(orderId)
alt Không phải chủ đơn hoặc đã hủy
  OS --> OC : 403 hoặc 409
  OC --> UI : thông báo
else Hợp lệ
  OS -> OrderDB : status = cancelled, lưu lý do, thời điểm
  OS --> OC : đơn đã hủy
  OC --> UI : trạng thái đã hủy
  UI --> User : hiển thị đơn đã hủy
end

opt Đơn đã thanh toán
  User -> UI : yêu cầu hoàn tiền, nhập lý do và số tiền
  UI -> RC : POST /orders/{orderId}/refund-request
  RC -> RS : requestRefund(orderId, reason, amount, user)
  RS -> OrderDB : findById
  alt Không đủ điều kiện
    RS --> RC : 400 hoặc 409
    RC --> UI : thông báo
  else Đủ điều kiện
    RS -> RefundDB : save(phiếu chờ)
    RS -> Admin : thông báo có yêu cầu hoàn tiền
    RC --> UI : phiếu chờ duyệt
  end

  Admin -> RC : POST /admin/refunds/{id}/decide
  RC -> RS : decide(id, approve, note, admin)
  RS -> RefundDB : findByIdForUpdate
  RS -> RefundDB : status = approved hoặc rejected
  RS -> RS : thông báo người dùng

  opt Quản trị viên chấp thuận và đã chuyển tiền
    Admin -> RC : POST /admin/refunds/{id}/complete
    RC -> RS : complete(id, admin)
    RS -> RefundDB : kiểm tra trạng thái approved
    RS -> OrderDB : paymentStatus = refunded
    RS -> Wallet : ghi bút toán REFUND
    RS -> RS : thông báo người dùng
  end
end
@enduml`,
};
