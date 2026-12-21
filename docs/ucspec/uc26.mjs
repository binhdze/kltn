// UC26 – Quản lý loại phòng và sức chứa. Trích từ HotelRoomService, HotelRoomController,
// HotelRoomRepository và giao diệnpartner quản lý phòng.
export default {
  code: 'UC26',
  section: '3.1.4.18',
  heading: '3.1.4.18. Đặc tả use case UC26 – Quản lý loại phòng và sức chứa',
  name: 'UC26 – Quản lý loại phòng và sức chứa',
  summary: 'Đối tác khai báo các loại phòng của khách sạn, sức chứa mặc định, tiện ích và hình ảnh; hệ thống dùng dữ liệu này làm cơ sở tính tồn phòng và giá cho từng đêm.',
  primaryActors: 'Đối tác',
  secondaryActors: 'Quản trị viên kiểm duyệt, Hệ thống lịch phòng',
  pre: 'Đối tác đã đăng nhập và sở hữu khách sạn cần quản lý. Khách sạn tồn tại trong danh mục.',
  post: 'Loại phòng được tạo hoặc cập nhật với sức chứa và giá cơ bản đúng; các truy vấn tồn phòng và đặt chỗ sau đó dùng sức chứa mới làm mức mặc định cho những đêm không có cấu hình ghi đè.',
  mainFlow: [
    ['1. Đối tác mở trang quản lý khách sạn, chọn khách sạn và bấm Thêm loại phòng.', '2. Giao diện hiển thị biểu mẫu gồm tên loại phòng, mô tả, sức chứa tối đa mỗi phòng, số giường, giá cơ bản mỗi đêm, tiện ích và ảnh.'],
    ['3. Đối tác điền thông tin và bấm Lưu.', '4. Giao diện gửi POST /partner/services/{serviceId}/rooms kèm dữ liệu phòng.'],
    ['', '5. Máy chủ xác thực vai trò đối tác và quyền sở hữu khách sạn, kiểm tra tên phòng không rỗng, sức chứa lớn hơn 0, giá không âm và tiện ích hợp lệ.'],
    ['', '6. Máy chủ tạo bản ghi loại phòng với mã định danh và mã công khai riêng, giá cơ bản và sức chứa mặc định.'],
    ['', '7. Máy chủ trả loại phòng vừa tạo cho giao diện.'],
    ['8. Giao diện hiển thị loại phòng mới trong danh sách cùng sức chứa và giá mỗi đêm.', ''],
    ['9. Đối tác chọn một loại phòng để chỉnh sửa tên, mô tả, sức chứa, tiện ích hoặc ảnh rồi bấm Lưu; giao diện gửi PUT /partner/rooms/{roomId}.', '10. Máy chủ kiểm tra quyền và dữ liệu, lưu thay đổi, trả loại phòng cập nhật.'],
    ['', '11. Nếu có đơn đang giữ chỗ hoặc lịch đã được đặt, hệ thống giữ lại số đã đặt và chỉ dùng sức chứa mới cho các ngày chưa có đơn, đồng thời ghi nhận cảnh báo nếu sức chứa mới nhỏ hơn số đã đặt.'],
    ['12. Đối tác có thể tạm ngưng hoặc xóa loại phòng nếu không có đơn liên quan; giao diện gửi thay đổi trạng thái hoặc DELETE /partner/rooms/{roomId}.', '13. Máy chủ kiểm tra không có đơn còn hiệu lực và ngưng hiển thị loại phòng đó trên trang chi tiết.'],
    ['14. Khách truy cập mở chi tiết khách sạn thấy danh sách loại phòng kèm sức chứa và giá cơ bản cập nhật.', ''],
  ],
  altFlows: [
    '4.1. Nếu đối tác cần tạo nhiều loại phòng cùng lúc, giao diện gửi danh sách và máy chủ lưu từng bản ghi trong cùng giao dịch.',
    '9.1. Nếu chỉ đổi ảnh, giao diện tải ảnh mới lên rồi gửi danh sách đường dẫn trong yêu cầu cập nhật.',
    '11.1. Nếu sức chứa được đặt riêng cho某些 đêm trong lịch phòng, giá trị ghi đè đó được ưu tiên hơn sức chứa mặc định của loại phòng.',
  ],
  excFlows: [
    '5.1. Nếu đối tác không sở hữu khách sạn, máy chủ trả lỗi 403 và giao diện thông báo không có quyền quản lý.',
    '5.2. Nếu sức chứa không lớn hơn 0, giá âm hoặc dữ liệu thiếu, máy chủ trả lỗi 400 và giao diện yêu cầu nhập lại.',
    '13.1. Nếu loại phòng đã có đơn còn hiệu lực hoặc đang giữ chỗ, máy chủ trả lỗi 409 và giao diện thông báo không thể xóa, đề nghị chỉ ngưng hiển thị.',
    '10.1. Nếu dịch vụ khách sạn đang bị quản trị viên khóa hoặc chờ duyệt, thao tác chỉnh sửa bị từ chối cho đến khi dịch vụ hoạt động trở lại.',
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
:Chọn khách sạn, thêm hoặc chọn loại phòng;
:Nhập tên, sức chứa, giá, tiện ích, ảnh;
|Hệ thống VinTravel|
if (Là chủ sở hữu và dữ liệu hợp lệ?) then (không)
  :Trả lỗi 403 hoặc 400;
  stop
else (có)
  :Lưu hoặc cập nhật loại phòng;
  :Áp sức chứa mới cho các đêm không ghi đè;
  :Trả kết quả;
endif
|Đối tác|
:Xem danh sách loại phòng;
if (Cần ngưng hoặc xóa?) then (có)
  |Hệ thống VinTravel|
  if (Có đơn còn hiệu lực?) then (có)
    :Trả lỗi 409;
    stop
  else (không)
    :Ngưng hiển thị hoặc xóa;
  endif
endif
|Khách truy cập|
:Xem chi tiết khách sạn với sức chứa và giá mới;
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
actor "Khách truy cập" as Guest
participant "GD_QuanLyPhong" as UI
participant "HotelRoomController" as Ctrl
participant "HotelRoomService" as Svc
database "ServiceRepository" as ServiceDB
database "HotelRoomRepository" as RoomDB
database "RoomCalendarRepository" as CalDB
database "OrderRepository" as OrderDB

Partner -> UI : nhập thông tin loại phòng
UI -> Ctrl : POST /partner/services/{serviceId}/rooms
Ctrl -> Svc : create(serviceId, request, partner)
Svc -> ServiceDB : findById và kiểm tra chủ sở hữu
alt Không đúng chủ hoặc dữ liệu sai
  Svc --> UI : 403 hoặc 400
else Hợp lệ
  Svc -> RoomDB : save(room, capacity, basePrice)
  Svc --> UI : loại phòng mới
end

Partner -> UI : chỉnh sửa sức chứa hoặc tiện ích
UI -> Ctrl : PUT /partner/rooms/{roomId}
Ctrl -> Svc : update(roomId, request, partner)
Svc -> RoomDB : findById
Svc -> CalDB : kiểm tra ghi đè theo đêm
Svc -> OrderDB : kiểm tra số đã đặt trong tương lai
alt Có đơn vượt sức chứa mới
  Svc --> UI : cảnh báo nhưng vẫn lưu
else Bình thường
  Svc -> RoomDB : save
end

opt Ngưng hoặc xóa phòng
  Svc -> OrderDB : existsActiveOrder(roomId)
  alt Có đơn
    Svc --> UI : 409
  else Không
    Svc -> RoomDB : active = false hoặc delete
  end
end

Guest -> UI : mở chi tiết khách sạn
UI -> RoomDB : findByServiceAndActive
UI --> Guest : danh sách phòng, sức chứa, giá
@enduml`,
};
