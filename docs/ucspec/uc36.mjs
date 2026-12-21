// UC36 – Quản lý giá và tồn phòng theo đêm. Trích từ RoomCalendarService,
// RoomCalendarController, RoomCalendarRepository và OrderService.setNight.
export default {
  code: 'UC36',
  section: '3.1.4.20',
  heading: '3.1.4.20. Đặc tả use case UC36 – Quản lý giá và tồn phòng theo đêm',
  name: 'UC36 – Quản lý giá và tồn phòng theo đêm',
  summary: 'Đối tác thiết lập riêng giá và sức chứa cho từng đêm của một loại phòng; hệ thống lưu cấu hình ghi đè và dùng nó khi tính giá, kiểm tra tồn và tạo đơn.',
  primaryActors: 'Đối tác',
  secondaryActors: 'Hệ thống lịch phòng, Người dùng đặt chỗ',
  pre: 'Đối tác đã đăng nhập và sở hữu khách sạn chứa loại phòng. Phòng đã được tạo với giá và sức chứa cơ bản.',
  post: 'Mỗi đêm được cấu hình lưu bản ghi riêng gồm ngày, sức chứa ghi đè và giá ghi đè. Khi người dùng kiểm tra tồn hoặc đặt phòng, hệ thống ưu tiên giá và sức chứa theo đêm thay vì giá trị cơ bản của phòng.',
  mainFlow: [
    ['1. Đối tác mở trang lịch phòng của một loại phòng và chọn khoảng thời gian cần cấu hình.', '2. Giao diện gọi GET /partner/rooms/{roomId}/calendar?from&to để lấy cấu hình hiện tại và số phòng đã đặt từng đêm.'],
    ['', '3. Máy chủ kiểm tra quyền sở hữu, đọc các bản ghi lịch trong khoảng và kết hợp số phòng đã đặt từ các đơn còn hiệu lực.'],
    ['', '4. Máy chủ trả từng ngày kèm sức chứa hiện tại, giá hiện tại, sức chứa đã đặt và còn lại.'],
    ['5. Đối tác chỉnh sửa giá hoặc sức chứa của một hoặc nhiều đêm rồi bấm Lưu.', '6. Giao diện gửi PUT /partner/rooms/{roomId}/calendar kèm danh sách ngày, giá mới và sức chứa mới.'],
    ['', '7. Máy chủ kiểm tra quyền, định dạng ngày, giá không âm, sức chứa không âm và không nhỏ hơn số phòng đã đặt trong ngày đó.'],
    ['', '8. Máy chủ lưu hoặc cập nhật từng bản ghi lịch theo khóa duy nhất là phòng và ngày, ghi nhận những ngày có giá trị khác với mặc định.'],
    ['', '9. Máy chủ trả lịch đã cập nhật cho giao diện.'],
    ['10. Giao diện hiển thị màu và số liệu mới trên lịch.', ''],
    ['11. Khi người dùng truy vấn GET /services/{servicePublicId}/rooms/{roomId}/availability, hệ thống đọc lịch đã lưu, trừ số phòng đã đặt và trả giá từng đêm.', ''],
    ['', '12. Khi tạo đơn, máy chủ dùng cùng dữ liệu lịch để chốt giá cuối, bảo đảm giá hiển thị và giá thanh toán nhất quán.'],
  ],
  altFlows: [
    '6.1. Nếu đối tác muốn áp một giá cho toàn bộ khoảng thời gian, giao diện gửi yêu cầu cấu hình theo khoảng và máy chủ tạo bản ghi cho từng ngày trong khoảng.',
    '8.1. Nếu đối tác nhập giá hoặc sức chứa bằng giá trị mặc định của phòng, máy chủ có thể xóa bản ghi ghi đè để quay lại dùng cấu hình cơ bản.',
    '3.1. Nếu cấu hình lịch được gọi từ trang xem giá của người dùng, máy chủ chỉ trả ngày từ hôm nay trở đi và ẩn phần đã đặt.',
  ],
  excFlows: [
    '3.1. Nếu đối tác không sở hữu phòng, máy chủ trả lỗi 403 và giao diện thông báo không có quyền cấu hình.',
    '7.1. Nếu ngày sai định dạng, giá hoặc sức chứa âm, máy chủ trả lỗi 400 và giao diện yêu cầu chỉnh sửa.',
    '7.2. Nếu sức chứa mới nhỏ hơn số phòng đã đặt trong ngày đó, máy chủ trả lỗi 409 và giao diện thông báo không thể giảm dưới mức đã bán.',
    '7.3. Nếu khoảng thời gian vượt quá giới hạn cấu hình (ví dụ hơn 365 ngày), máy chủ trả lỗi 400 và giao diện yêu cầu chọn khoảng ngắn hơn.',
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
:Mở lịch phòng, chọn khoảng thời gian;
:Xem giá và sức chứa hiện tại;
:Chỉnh sửa giá hoặc sức chứa từng đêm, bấm lưu;
|Hệ thống VinTravel|
if (Là chủ sở hữu và dữ liệu hợp lệ?) then (không)
  :Trả lỗi 403 hoặc 400;
  stop
else (có)
  if (Sức chứa mới nhỏ hơn số đã đặt?) then (có)
    :Trả lỗi 409;
    stop
  else (không)
    :Lưu bản ghi ghi đè theo từng ngày;
    :Trả lịch cập nhật;
  endif
endif
|Đối tác|
:Xem lịch với giá và tồn mới;
|Người dùng|
:Kiểm tra tồn phòng hoặc đặt phòng;
|Hệ thống VinTravel|
:Đọc ghi đè theo đêm, trừ số đã đặt;
:Chốt giá và tồn cho đơn;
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
participant "GD_LichPhong" as UI
participant "RoomCalendarController" as Ctrl
participant "RoomCalendarService" as Svc
database "RoomCalendarRepository" as CalDB
database "HotelRoomRepository" as RoomDB
database "OrderRepository" as OrderDB

Partner -> UI : mở lịch, chọn khoảng
UI -> Ctrl : GET /partner/rooms/{roomId}/calendar?from&to
Ctrl -> Svc : get(roomId, from, to, partner)
Svc -> RoomDB : kiểm tra quyền sở hữu
Svc -> CalDB : findByRoomAndDateBetween
Svc -> OrderDB : đếm số đã đặt từng ngày
Svc --> UI : lịch kèm giá, sức chứa, đã đặt, còn lại

Partner -> UI : chỉnh sửa giá hoặc sức chứa
UI -> Ctrl : PUT /partner/rooms/{roomId}/calendar
Ctrl -> Svc : setNights(roomId, items, partner)
Svc -> RoomDB : kiểm tra quyền
Svc -> OrderDB : kiểm tra số đã đặt
alt Sức chứa nhỏ hơn số đã đặt hoặc dữ liệu sai
  Svc --> UI : 400 hoặc 409
else Hợp lệ
  loop mỗi ngày
    Svc -> CalDB : upsert(roomId, date, price, capacity)
  end
  Svc --> UI : lịch cập nhật
end

User -> UI : kiểm tra tồn và giá
UI -> Ctrl : GET /services/{spid}/rooms/{roomId}/availability
Ctrl -> Svc : nights(room, from, to)
Svc -> CalDB : đọc ghi đè
Svc -> OrderDB : đếm giữ chỗ
Svc --> User : từng đêm kèm giá và còn lại
@enduml`,
};
