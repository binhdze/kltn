// UC06 – Thanh toán và xác nhận giao dịch. Trích từ PaymentController, PaymentService,
// các cổng BankTransferProvider (VietQR), MoMoProvider, PayOSProvider, VnPayProvider.
export default {
  code: 'UC06',
  section: '3.1.4.6',
  heading: '3.1.4.6. Đặc tả use case UC06 – Thanh toán và xác nhận giao dịch',
  name: 'UC06 – Thanh toán và xác nhận giao dịch',
  summary: 'Người dùng thanh toán cho đơn hàng đang giữ chỗ bằng chuyển khoản ngân hàng theo mã QR, ví điện tử MoMo, PayOS hoặc VNPay; hệ thống tạo giao dịch, đối chiếu kết quả từ cổng thanh toán hoặc từ người bán, rồi chuyển đơn sang trạng thái đã thanh toán.',
  primaryActors: 'Người dùng',
  secondaryActors: 'Cổng thanh toán (ngân hàng, MoMo, PayOS, VNPay), Quản trị viên xác nhận chuyển khoản, Đối tác nhận thông báo',
  pre: 'Đơn hàng đang ở trạng thái chờ giữ chỗ và chưa hết 30 phút giữ chỗ. Đơn chưa ở trạng thái đã thanh toán, đã hủy hoặc đã hoàn tiền.',
  post: 'Khi thanh toán thành công, đơn được đánh dấu đã thanh toán kèm thời điểm thanh toán và mã giao dịch của cổng, giao dịch thanh toán được ghi nhận, người dùng và đối tác nhận thông báo. Khi thất bại hoặc hết hạn, đơn vẫn chờ hoặc bị hủy và chỗ được nhả lại.',
  mainFlow: [
    ['1. Người dùng ở màn hình thanh toán của đơn hàng chọn phương thức thanh toán.', '2. Giao diện gọi POST /payments/orders/{orderId}/initiate kèm phương thức đã chọn.'],
    ['', '3. Máy chủ xác thực người dùng là chủ đơn, kiểm tra đơn còn hiệu lực giữ chỗ và đúng trạng thái cho phép thanh toán.'],
    ['', '4. Máy chủ chọn cổng thanh toán tương ứng. Với chuyển khoản ngân hàng, máy chủ sinh mã tham chiếu chuyển khoản và tạo mã VietQR theo tài khoản nhận cấu hình kèm số tiền và nội dung chuyển khoản. Với MoMo, PayOS hoặc VNPay, máy chủ gọi cổng để tạo liên kết thanh toán kèm mã yêu cầu, số tiền và địa chỉ trả về.'],
    ['', '5. Máy chủ kiểm tra tính lặp: nếu đã có giao dịch chờ cho cùng đơn và cùng phương thức thì dùng lại, ngược lại tạo bản ghi giao dịch mới ở trạng thái chờ kèm mã giao dịch của cổng và dữ liệu phản hồi.'],
    ['', '6. Máy chủ trả về thông tin thanh toán gồm phương thức, số tiền, mã giao dịch, nội dung chuyển khoản, ngân hàng nhận, số tài khoản, chủ tài khoản, chuỗi QR, liên kết thanh toán và thời điểm hết hạn.'],
    ['7. Giao diện hiển thị mã QR hoặc liên kết thanh toán để người dùng thực hiện giao dịch.', ''],
    ['8. Người dùng thanh toán qua ứng dụng ngân hàng hoặc ví điện tử, sau đó quay lại ứng dụng và bấm kiểm tra trạng thái.', '9. Giao diện gọi GET /payments/orders/{orderId}/status; máy chủ trả về trạng thái đơn và giao dịch gần nhất.'],
    ['', '10. Với cổng điện tử, cổng gửi thông báo kết quả tới máy chủ. Máy chủ xác minh chữ ký bảo mật (đối với PayOS và VNPay) hoặc mã đơn và mã giao dịch (đối với MoMo), kiểm tra mã phản hồi thành công, rồi tìm giao dịch theo mã.'],
    ['', '11. Máy chủ chống xử lý trùng: nếu giao dịch đã hoàn tất thì bỏ qua; nếu không khớp số tiền thì đánh dấu thất bại và ghi nhật ký.'],
    ['', '12. Máy chủ cập nhật giao dịch thành công, đánh dấu đơn đã thanh toán, ghi thời điểm thanh toán và mã giao dịch, tăng lượt dùng mã giảm giá nếu đơn có mã, rồi ghi nhật ký thanh toán.'],
    ['', '13. Máy chủ gửi thông báo cho người dùng và đối tác về đơn đã thanh toán.'],
    ['14. Người dùng thấy đơn chuyển sang trạng thái đã thanh toán và nhận được thông báo xác nhận.', ''],
  ],
  altFlows: [
    '1.1. Nếu người dùng chọn chuyển khoản ngân hàng: sau khi chuyển tiền, người dùng có thể gửi minh chứng bằng POST /payments/orders/{orderId}/submit; giao dịch chuyển sang trạng thái đã gửi minh chứng để quản trị viên đối soát.',
    '1.2. Nếu quản trị viên xác nhận đã nhận tiền chuyển khoản qua POST /admin/payments/verify: quản trị viên nhập mã đơn và thông tin giao dịch, máy chủ đánh dấu đã thanh toán và ghi nhật ký với mã người xác nhận, sau đó chuyển tới bước 13.',
    '8.1. Nếu người dùng thanh toán thất bại và muốn thử lại: giao diện gọi POST /payments/orders/{orderId}/retry, máy chủ kiểm tra đơn chưa thanh toán và còn trong thời hạn giữ chỗ rồi tạo lại liên kết thanh toán.',
  ],
  excFlows: [
    '2.1. Nếu người dùng không phải chủ đơn, hoặc chưa đăng nhập, máy chủ trả lỗi 403 hoặc 401 và giao diện thông báo không có quyền truy cập đơn hàng.',
    '3.1. Nếu đơn đã hết thời hạn giữ chỗ, đã hủy hoặc đã thanh toán, máy chủ trả lỗi 409 và giao diện thông báo đơn không còn khả năng thanh toán, đề nghị đặt lại.',
    '4.1. Nếu cổng thanh toán từ chối tạo giao dịch hoặc không phản hồi, máy chủ trả lỗi 502 kèm thông báo cổng thanh toán không khả dụng và giao diện đề nghị chọn phương thức khác.',
    '10.1. Nếu chữ ký của thông báo từ cổng không hợp lệ, máy chủ từ chối xử lý, ghi nhật ký cảnh báo và không thay đổi trạng thái đơn.',
    '11.1. Nếu số tiền cổng báo về không khớp tổng tiền của đơn, giao dịch bị đánh dấu thất bại và đơn giữ nguyên trạng thái chờ để người dùng liên hệ hỗ trợ.',
    '10.2. Nếu cổng báo giao dịch thất bại hoặc đã hủy, máy chủ cập nhật giao dịch sang thất bại và người dùng có thể thử lại trong thời hạn giữ chỗ.',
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
:Chọn phương thức thanh toán;
|Hệ thống VinTravel|
if (Là chủ đơn và đơn còn hiệu lực?) then (không)
  :Trả lỗi 401, 403 hoặc 409;
  stop
else (có)
  :Chọn cổng thanh toán tương ứng;
endif
:Với chuyển khoản: sinh mã tham chiếu và VietQR;
:Với ví điện tử: gọi cổng tạo liên kết thanh toán;
if (Đã có giao dịch chờ cùng phương thức?) then (có)
  :Dùng lại giao dịch;
else (không)
  :Tạo bản ghi giao dịch chờ;
endif
:Trả thông tin thanh toán, QR, liên kết, hạn;
|Người dùng|
:Quét mã hoặc mở liên kết và thanh toán;
:Bấm kiểm tra trạng thái;
|Hệ thống VinTravel|
if (Cổng gửi thông báo kết quả?) then (có)
  if (Chữ ký hợp lệ?) then (không)
    :Từ chối, ghi nhật ký cảnh báo;
    stop
  else (có)
    if (Số tiền khớp đơn?) then (không)
      :Đánh dấu giao dịch thất bại;
      stop
    else (có)
      :Cập nhật giao dịch thành công;
      :Đánh dấu đơn đã thanh toán;
      :Tăng lượt dùng mã giảm giá nếu có;
      :Ghi nhật ký thanh toán;
      :Gửi thông báo người dùng và đối tác;
    endif
  endif
else (chưa)
  :Trả trạng thái đang chờ;
endif
|Người dùng|
:Xem đơn đã thanh toán;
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
participant "GD_ThanhToan" as UI
participant "PaymentController" as Ctrl
participant "PaymentService" as Svc
database "OrderRepository" as OrderDB
database "PaymentTransactionRepository" as PayDB
participant "Cổng thanh toán" as GW
participant "Admin/Đối tác" as Admin

User -> UI : chọn phương thức thanh toán
UI -> Ctrl : POST /payments/orders/{orderId}/initiate
Ctrl -> Svc : initiate(orderId, method, user)
Svc -> OrderDB : findById(orderId)
alt Không phải chủ đơn hoặc đơn không hợp lệ
  Svc --> Ctrl : 403 hoặc 409
  Ctrl --> UI : thông báo
else Hợp lệ
  alt Chuyển khoản ngân hàng
    Svc -> Svc : sinh mã tham chiếu, tạo VietQR
  else MoMo, PayOS, VNPay
    Svc -> GW : createPaymentLink(orderCode, amount, returnUrl)
    GW --> Svc : payUrl, deeplink, qrCode
  end
  Svc -> PayDB : findByOrderAndMethodAndStatus(pending)
  alt Đã có giao dịch chờ
    PayDB --> Svc : giao dịch cũ
  else Chưa có
    Svc -> PayDB : save(giao dịch chờ)
  end
  Svc --> Ctrl : PaymentInitResponse
  Ctrl --> UI : QR, liên kết, hạn thanh toán
  UI --> User : hiển thị QR hoặc liên kết
end

User -> UI : đã thanh toán, kiểm tra trạng thái
UI -> Ctrl : GET /payments/orders/{orderId}/status
Ctrl --> UI : trạng thái đơn và giao dịch

GW -> Ctrl : webhook/IPN kết quả
Ctrl -> Svc : handleWebhook(method, payload)
alt Chữ ký không hợp lệ
  Svc --> Ctrl : từ chối
else Hợp lệ
  Svc -> PayDB : findByProviderTxnRef
  alt Số tiền không khớp
    Svc -> PayDB : đánh dấu thất bại
  else Khớp
    Svc -> PayDB : cập nhật thành công
    Svc -> OrderDB : markPaid(order, paidAt, txnRef)
    Svc -> Svc : tăng lượt dùng voucher, ghi nhật ký
    Svc -> Admin : thông báo đơn đã thanh toán
  end
end
UI --> User : thông báo đơn đã thanh toán
@enduml`,
};
