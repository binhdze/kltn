// UC38 – Xác minh check-in bằng QR. Trích từ OrderCheckInService, OrderCheckInController,
// QRCodeGenerator và giao diệnđối tác quét mã.
export default {
  code: 'UC38',
  section: '3.1.4.21',
  heading: '3.1.4.21. Đặc tả use case UC38 – Xác minh check-in bằng QR',
  name: 'UC38 – Xác minh check-in bằng QR',
  summary: 'Người dùng mở mã QR check-in có thời hạn cho đơn đã thanh toán; đối tác quét mã, hệ thống kiểm tra chữ ký, thời hạn, trạng thái đơn và ngày lưu trú trước khi xác nhận khách đã đến.',
  primaryActors: 'Người dùng, Đối tác',
  secondaryActors: 'Hệ thống tạo và xác minh mã QR',
  pre: 'Người dùng có đơn đã thanh toán. Đối tác sở hữu dịch vụ tương ứng và thiết bị có quyền dùng máy ảnh để quét mã.',
  post: 'Mã check-in được tạo dưới dạng token có thời hạn 10 phút. Sau khi quét hợp lệ, đơn được ghi nhận đã check-in kèm thời điểm và người xác minh; mã chỉ dùng được một lần.',
  mainFlow: [
    ['1. Người dùng mở đơn đã thanh toán trong ứng dụng và bấm Hiện mã check-in.', '2. Giao diện gửi POST /orders/{orderPublicId}/check-in/pass.'],
    ['', '3. Máy chủ xác thực người dùng là chủ đơn, kiểm tra đơn đã thanh toán và dịch vụ thuộc loại cần check-in.'],
    ['', '4. Máy chủ tạo chuỗi dữ liệu gồm mã đơn, email khách, ngày nhận phòng và thời điểm hết hạn, sau đó mã hóa Base64 và tạo chữ ký bảo mật.'],
    ['', '5. Máy chủ tạo chuỗi token dạng VT-... từ dữ liệu và chữ ký, lưu thời điểm hết hạn 10 phút vào bộ nhớ đệm để chống dùng lại, rồi sinh ảnh QR mã token.'],
    ['', '6. Máy chủ trả token, ảnh QR dạng dữ liệu nhúng và thời điểm hết hạn.'],
    ['7. Giao diện hiển thị mã QR kèm đồng hồ đếm ngược 10 phút.', ''],
    ['8. Đối tác mở trang quét mã, cấp quyền máy ảnh và quét mã QR; ứng dụng trích token rồi gửi POST /partner/check-in kèm token và mã dịch vụ của đối tác.'],
    ['', '9. Máy chủ giải mã token, đối chiếu chữ ký bảo mật, kiểm tra thời hạn chưa quá 10 phút và kiểm tra token chưa từng được dùng.'],
    ['', '10. Máy chủ tìm đơn theo mã trong token, kiểm tra đơn thuộc dịch vụ của đối tác, trạng thái đã thanh toán và ngày hiện tại nằm trong khoảng lưu trú hoặc gần ngày nhận.'],
    ['', '11. Máy chủ đánh dấu token đã dùng, cập nhật trạng thái check-in của đơn kèm thời điểm và mã đối tác xác minh.'],
    ['', '12. Máy chủ trả thông tin khách và kết quả xác minh thành công cho giao diện đối tác.'],
    ['13. Giao diện đối tác hiển thị thông tin khách hợp lệ và thông báo check-in thành công; người dùng thấy trạng thái đơn cập nhật.', ''],
  ],
  altFlows: [
    '8.1. Nếu thiết bị đối tác không quét được mã, hệ thống cho phép nhập thủ mã token hoặc dùng mã xác nhận email do khách cung cấp có chữ ký HMAC riêng.',
    '10.1. Nếu ngày hiện tại sớm hơn ngày nhận, hệ thống vẫn xác thực token nhưng thông báo khách đến trước giờ nhận phòng và yêu cầu đối tác xác nhận lại.',
    '9.1. Nếu khách tạo mã QR mới trước khi mã cũ hết hạn, hệ thống vô hiệu mã cũ bằng cách ghi nhận mã mới trong bộ nhớ đệm.',
  ],
  excFlows: [
    '3.1. Nếu người dùng không phải chủ đơn hoặc đơn chưa thanh toán, máy chủ trả lỗi 403 hoặc 409 và giao diện thông báo không thể tạo mã check-in.',
    '9.1. Nếu chữ ký không khớp, token bị chỉnh sửa hoặc sai định dạng, máy chủ trả lỗi 400 và giao diện đối tác thông báo mã không hợp lệ.',
    '9.2. Nếu token quá 10 phút hoặc đã được quét trước đó, máy chủ trả lỗi 410 và giao diện yêu cầu khách mở lại mã mới.',
    '10.1. Nếu đơn không thuộc dịch vụ của đối tác hoặc đã hủy/hoàn tiền, máy chủ trả lỗi 403 hoặc 409 và từ chối check-in.',
    '8.1. Nếu ứng dụng không được cấp quyền máy ảnh, giao diện thông báo yêu cầu cấp quyền và chuyển sang nhập mã thủ công.',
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
:Mở đơn đã thanh toán, bấm hiện mã check-in;
|Hệ thống VinTravel|
if (Là chủ đơn và đơn đã thanh toán?) then (không)
  :Trả lỗi 403 hoặc 409;
  stop
else (có)
  :Tạo token kèm chữ ký và hạn 10 phút;
  :Sinh ảnh QR;
  :Trả token và QR;
endif
|Người dùng|
:Hiện QR kèm đồng hồ đếm ngược;
|Đối tác|
:Quét mã hoặc nhập mã thủ công;
|Hệ thống VinTravel|
if (Chữ ký đúng, chưa hết hạn, chưa dùng?) then (không)
  :Trả lỗi 400 hoặc 410;
  stop
else (có)
  if (Đơn thuộc dịch vụ và còn hiệu lực?) then (không)
    :Trả lỗi 403 hoặc 409;
    stop
  else (có)
    :Đánh dấu token đã dùng;
    :Ghi nhận check-in kèm thời điểm và đối tác;
    :Trả thông tin khách;
  endif
endif
|Đối tác|
:Thông báo check-in thành công;
|Người dùng|
:Xem trạng thái đơn cập nhật;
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
actor "Đối tác" as Partner
participant "GD_CheckIn" as UI
participant "OrderCheckInController" as Ctrl
participant "OrderCheckInService" as Svc
database "OrderRepository" as OrderDB
participant "Bộ nhớ đệm token" as Cache
participant "QRCodeGenerator" as QR

User -> UI : bấm hiện mã check-in
UI -> Ctrl : POST /orders/{poid}/check-in/pass
Ctrl -> Svc : createPass(order, user)
Svc -> OrderDB : findByPublicId
alt Không phải chủ đơn hoặc chưa thanh toán
  Svc --> UI : 403 hoặc 409
else Hợp lệ
  Svc -> Svc : tạo payload, ký HMAC, Base64, token VT-...
  Svc -> Cache : lưu hết hạn 10 phút
  Svc -> QR : encode(token)
  QR --> Svc : image data URL
  Svc --> UI : token, qr, expiresAt
  UI --> User : hiển thị QR và đếm ngược
end

Partner -> UI : quét mã, gửi token
UI -> Ctrl : POST /partner/check-in(token, serviceId)
Ctrl -> Svc : verify(token, partner)
Svc -> Svc : giải mã và kiểm tra chữ ký
alt Token sai hoặc hết hạn hoặc đã dùng
  Svc --> UI : 400 hoặc 410
else Token hợp lệ
  Svc -> Cache : kiểm tra và đánh dấu đã dùng
  Svc -> OrderDB : findById và kiểm tra dịch vụ, trạng thái, ngày
  alt Đơn không hợp lệ
    Svc --> UI : 403 hoặc 409
  else Hợp lệ
    Svc -> OrderDB : checkInAt, checkedInBy
    Svc --> UI : thông tin khách và kết quả
    UI --> Partner : check-in thành công
    UI --> User : trạng thái đơn cập nhật
  end
end
@enduml`,
};
