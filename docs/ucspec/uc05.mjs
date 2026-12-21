// UC05 – Đặt phòng và kiểm tra tồn chỗ. Trích từ OrderController (availability, preview),
// OrderService.create, RoomCalendarService (nights, quote) và BookingHold.
export default {
  code: 'UC05',
  section: '3.1.4.5',
  heading: '3.1.4.5. Đặc tả use case UC05 – Đặt phòng và kiểm tra tồn chỗ',
  name: 'UC05 – Đặt phòng và kiểm tra tồn chỗ',
  summary: 'Người dùng chọn phòng và khoảng ngày lưu trú, hệ thống kiểm tra tồn còn lại của từng đêm, tính lại giá từ cơ sở dữ liệu và tạo đơn đặt chỗ ở trạng thái chờ giữ chỗ trong thời hạn quy định.',
  primaryActors: 'Người dùng',
  secondaryActors: 'Đối tác cung cấp dịch vụ, Hệ thống lịch phòng, Hệ thống giữ chỗ tự động',
  pre: 'Người dùng đã đăng nhập. Dịch vụ ở trạng thái đang hoạt động và phòng thuộc đúng dịch vụ đó. Ngày nhận và trả phòng hợp lệ, không nằm trong quá khứ.',
  post: 'Nếu hợp lệ, một đơn hàng được tạo ở trạng thái chờ với số đêm, đơn giá, tạm tính, giảm giá và tổng tiền đã được máy chủ tính lại, đồng thời đối tác và quản trị viên nhận thông báo đơn mới. Tồn phòng của từng đêm bị giữ trong thời hạn giữ chỗ (30 phút) kể từ lúc tạo đơn. Nếu không hợp lệ thì không tạo đơn và không giữ chỗ.',
  mainFlow: [
    ['1. Người dùng mở trang chi tiết khách sạn, chọn loại phòng và nhập ngày nhận, ngày trả phòng cùng số phòng, số khách.', '2. Giao diện gọi GET /services/{servicePublicId}/rooms/{roomId}/availability kèm ngày nhận và trả.'],
    ['', '3. Bộ điều khiển đơn kiểm tra dịch vụ tồn tại và đang hoạt động, phòng tồn tại và thuộc đúng dịch vụ đó.'],
    ['', '4. Hệ thống lịch phòng kiểm tra khoảng ngày từ 1 đến 180 đêm, đọc các thiết lập ghi đè theo đêm của phòng và các đơn đang giữ chỗ trong khoảng ngày.'],
    ['', '5. Với mỗi đêm, hệ thống lấy sức chứa cơ bản của phòng (hoặc mức nhỏ hơn nếu có ghi đè), đếm số phòng đã đặt bởi các đơn còn hiệu lực, tính số phòng còn lại và giá của đêm đó (giá ghi đè nếu có, ngược lại là giá phòng).'],
    ['', '6. Máy chủ trả về lịch từng đêm gồm ngày, sức chứa, đã đặt, còn lại và giá mỗi đêm.'],
    ['7. Giao diện hiển thị lịch trống và giá tương ứng từng đêm cho người dùng đối chiếu.', ''],
    ['8. Người dùng bấm tiếp tục, giao diện gọi POST /checkout/preview để máy chủ tính lại giá và kiểm tra mã giảm giá.', '9. Bộ điều khiển nhận diện dạng yêu cầu một mục hoặc giỏ hàng nhiều mục, tìm phòng và dịch vụ, kiểm tra ngày hợp lệ, sức chứa của phòng và tính tổng tiền theo từng đêm nhân số phòng.'],
    ['', '10. Nếu có mã giảm giá, hệ thống kiểm tra mã và tính số tiền giảm, nhưng không tăng lượt dùng và không lưu lịch sử sử dụng ở bước này.'],
    ['', '11. Máy chủ trả về đơn giá, tạm tính, số tiền giảm, tổng tiền và thông tin mã giảm giá để giao diện hiển thị.'],
    ['12. Người dùng nhập thông tin khách và bấm đặt phòng, giao diện gửi POST /orders kèm mã dịch vụ, mã phòng, ngày, số lượng, số khách và mã giảm giá.', '13. Máy chủ yêu cầu người dùng đã đăng nhập, khóa bản ghi dịch vụ để kiểm tra tồn và ghi đơn là một thao tác nguyên tử, kiểm tra dịch vụ đang hoạt động và giá hợp lệ.'],
    ['', '14. Với khách sạn, máy chủ khóa bản ghi phòng, kiểm tra phòng thuộc dịch vụ, còn phòng, ngày hợp lệ, không ở quá khứ và số khách không vượt sức chứa nhân số phòng.'],
    ['', '15. Máy chủ tính lại tạm tính theo lịch từng đêm (mỗi đêm phải còn đủ số phòng), cập nhật số đêm và đơn giá trung bình.'],
    ['', '16. Nếu có mã giảm giá, máy chủ khóa voucher, kiểm tra lại điều kiện và tính số tiền giảm lần cuối.'],
    ['', '17. Máy chủ so khớp tổng tiền với tổng tiền mà giao diện dự kiến. Nếu khác, yêu cầu người dùng kiểm tra lại giá.'],
    ['', '18. Máy chủ tạo đơn với mã đơn duy nhất, thông tin khách, ảnh và tên dịch vụ, tên loại phòng, các giá trị tài chính, trạng thái chờ và trạng thái thanh toán chờ (hoặc đã thanh toán nếu tổng tiền bằng 0).'],
    ['', '19. Máy chủ gửi thông báo đơn mới cho đối tác và cho quản trị viên nếu cấu hình cho phép.'],
    ['20. Giao diện chuyển người dùng sang màn hình thanh toán với mã đơn vừa tạo.', ''],
  ],
  altFlows: [
    '9.1. Nếu người dùng thanh toán giỏ hàng gồm nhiều dịch vụ, máy chủ tính giá từng mục, cộng tạm tính và áp mã giảm giá một lần trên tổng, sau đó trả về danh sách mục cùng tổng tiền.',
    '18.1. Nếu tổng tiền bằng 0 do mã giảm giá phủ toàn bộ, đơn được tạo với trạng thái thanh toán đã thanh toán, phương thức thanh toán ghi nhận không cần thanh toán và lượt dùng voucher được ghi nhận ngay.',
    '4.1. Nếu dịch vụ là chuyến bay, tàu hoặc xe, hệ thống kiểm tra số chỗ còn lại theo ngày khởi hành (tổng chỗ trừ số đã giữ bởi các đơn còn hiệu lực trong 30 phút gần nhất) và tính giá vé theo hạng ghế, số người lớn và trẻ em thay cho giá phòng.',
  ],
  excFlows: [
    '3.1. Nếu dịch vụ không tồn tại hoặc không hoạt động, hoặc phòng không thuộc dịch vụ, máy chủ trả lỗi 400 hoặc 404 và giao diện thông báo dịch vụ không khả dụng.',
    '4.1. Nếu khoảng ngày sai (thiếu ngày, ngày trả không sau ngày nhận hoặc vượt quá 180 đêm), máy chủ trả lỗi 400 với thông báo tương ứng.',
    '15.1. Nếu một trong các đêm không còn đủ phòng, máy chủ trả lỗi kèm ngày thiếu phòng và số phòng còn lại, giao diện thông báo không còn phòng và đề nghị đổi ngày.',
    '14.1. Nếu số khách vượt sức chứa của loại phòng đã chọn nhân số phòng, máy chủ trả lỗi 400 và giao diện yêu cầu giảm số khách hoặc tăng số phòng.',
    '17.1. Nếu tổng tiền đã thay đổi so với giá giao diện hiển thị (do đổi giá đêm hoặc voucher), máy chủ trả lỗi 409 và giao diện buộc người dùng xem lại giá mới trước khi đặt tiếp.',
    '13.1. Nếu người dùng chưa đăng nhập hoặc phiên đã hết hạn, máy chủ trả lỗi 401 và giao diện chuyển tới trang đăng nhập.',
    '13.2. Nếu số lượng vượt 100 suất hoặc số khách vượt 1000, máy chủ trả lỗi 400 và giao diện yêu cầu giảm số lượng.',
    '8.1. Nếu quá 30 phút mà người dùng chưa thanh toán, đơn hết thời hạn giữ chỗ và chỗ được nhả lại cho hệ thống; khi người dùng thao tác tiếp, máy chủ báo đơn đã hết thời gian giữ chỗ và yêu cầu đặt lại.',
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
:Chọn loại phòng, ngày nhận và trả, số phòng, số khách;
|Hệ thống VinTravel|
:Kiểm tra dịch vụ đang hoạt động và phòng thuộc dịch vụ;
if (Khoảng ngày hợp lệ?) then (không)
  :Trả lỗi 400;
  |Người dùng|
  :Nhập lại ngày;
  stop
else (có)
  :Đọc ghi đè từng đêm và các đơn đang giữ chỗ;
  :Tính sức chứa, đã đặt, còn lại, giá từng đêm;
  :Trả lịch trống;
endif
|Người dùng|
:Xem lịch trống và giá;
:Bấm tiếp tục;
|Hệ thống VinTravel|
:Tính lại giá từ cơ sở dữ liệu;
:Áp mã giảm giá nếu có;
:Trả đơn giá, tạm tính, giảm giá, tổng tiền;
|Người dùng|
:Nhập thông tin khách, bấm đặt phòng;
|Hệ thống VinTravel|
if (Đã đăng nhập?) then (không)
  :Trả lỗi 401;
  stop
else (có)
  :Khóa dịch vụ và kiểm tra tồn;
endif
if (Là khách sạn?) then (có)
  :Khóa bản ghi phòng;
  if (Còn phòng và ngày hợp lệ?) then (không)
    :Trả lỗi hết phòng hoặc ngày sai;
    stop
  else (có)
    :Tính tạm tính từng đêm, số đêm, đơn giá;
  endif
else (không)
  :Kiểm tra chỗ chuyến đi, tính giá vé;
endif
if (Có mã giảm giá?) then (có)
  :Khóa voucher, kiểm tra, tính giảm giá;
else (không)
endif
if (Tổng tiền khớp giá dự kiến?) then (không)
  :Trả lỗi 409 giá đã thay đổi;
  stop
else (có)
  :Tạo đơn trạng thái chờ;
  :Gửi thông báo cho đối tác và quản trị viên;
  :Trả đơn hàng mới;
endif
|Người dùng|
:Chuyển sang thanh toán;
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
participant "GD_DatPhong" as UI
participant "OrderController" as Ctrl
participant "OrderService" as Svc
participant "RoomCalendarService" as Cal
database "HotelRoomRepository" as RoomDB
database "OrderRepository" as OrderDB
database "VoucherService" as Voucher

User -> UI : chọn phòng, ngày nhận và trả, số phòng
UI -> Ctrl : GET /services/{spid}/rooms/{roomId}/availability
Ctrl -> RoomDB : findById(roomId)
Ctrl -> Cal : nights(room, from, to)
Cal -> RoomDB : đọc ghi đè theo đêm
Cal -> OrderDB : findRoomReservations(roomId, from, to)
OrderDB --> Cal : các đơn đang giữ chỗ
Cal --> Ctrl : danh sách Night(capacity, reserved, remaining, price)
Ctrl --> UI : lịch trống từng đêm
UI --> User : hiển thị lịch và giá

UI -> Ctrl : POST /checkout/preview
Ctrl -> Svc : kiểm tra phòng, ngày, sức chứa
Ctrl -> Cal : quote(room, checkIn, checkOut, quantity)
Cal --> Ctrl : tạm tính
Ctrl -> Voucher : apply(code, subtotal)
Voucher --> Ctrl : số tiền giảm
Ctrl --> UI : đơn giá, tạm tính, tổng tiền

User -> UI : nhập thông tin khách, bấm đặt
UI -> Ctrl : POST /orders
Ctrl -> Svc : create(request)
Svc -> Svc : yêu cầu đăng nhập
Svc -> RoomDB : findByPublicIdForUpdate(service)
Svc -> RoomDB : findByIdForUpdate(roomId)
alt Không còn phòng hoặc ngày không hợp lệ
  Svc --> Ctrl : 400 ROOM_UNAVAILABLE hoặc INVALID_DATES
  Ctrl --> UI : thông báo
else Hợp lệ
  Svc -> Cal : quote(room, checkIn, checkOut, quantity)
  Cal --> Svc : tạm tính, số đêm
  Svc -> Voucher : apply(...)
  Voucher --> Svc : giảm giá
  alt Tổng tiền khác giá dự kiến
    Svc --> Ctrl : 409 PRICE_CHANGED
    Ctrl --> UI : yêu cầu xem lại giá
  else Khớp
    Svc -> OrderDB : save(order pending)
    Svc -> Svc : thông báo đối tác và quản trị
    Svc --> Ctrl : đơn hàng
    Ctrl --> UI : 201 đơn hàng
    UI --> User : chuyển sang thanh toán
  end
end
@enduml`,
};
