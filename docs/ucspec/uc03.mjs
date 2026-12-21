// UC03 – Tìm kiếm dịch vụ và xem chi tiết. Trích từ ServiceController (publicSearch,
// publicGet, nearby), ServiceCatalogService, ServiceRepository.search và SearchPage.jsx.
export default {
  code: 'UC03',
  section: '3.1.4.3',
  heading: '3.1.4.3. Đặc tả use case UC03 – Tìm kiếm dịch vụ và xem chi tiết',
  name: 'UC03 – Tìm kiếm dịch vụ và xem chi tiết',
  summary: 'Cho phép khách truy cập tìm kiếm, lọc và phân trang danh sách dịch vụ đang hoạt động, xem dịch vụ gần một vị trí, và mở trang chi tiết của một dịch vụ kèm thông tin nhà cung cấp.',
  primaryActors: 'Khách truy cập, Người dùng',
  secondaryActors: 'Hệ thống danh mục (ServiceCatalogService), Cơ sở dữ liệu dịch vụ, Dịch vụ bản đồ',
  pre: 'Hệ thống đã có ít nhất một dịch vụ ở trạng thái đang hoạt động. Người dùng truy cập được các điểm cuối công khai của danh mục mà không cần đăng nhập.',
  post: 'Người dùng xem được danh sách dịch vụ phù hợp với từ khóa, loại dịch vụ và điểm đến đã chọn, hoặc xem được thông tin chi tiết đầy đủ của dịch vụ đã chọn kèm tên và mã công khai của nhà cung cấp. Không có dữ liệu nào bị thay đổi.',
  mainFlow: [
    ['1. Khách truy cập mở trang tìm kiếm và nhập từ khóa, chọn loại dịch vụ hoặc chọn điểm đến, có thể kèm khoảng giá.', '2. Giao diện gửi yêu cầu GET /services kèm các tham số lọc, số trang và kích thước trang.'],
    ['', '3. Bộ điều khiển dịch vụ giới hạn kích thước trang tối đa 100 phần tử, sắp xếp mặc định theo thời điểm tạo giảm dần và tạo đối tượng phân trang.'],
    ['', '4. Dịch vụ danh mục truy vấn cơ sở dữ liệu với điều kiện bắt buộc là trạng thái đang hoạt động, kết hợp các bộ lọc loại dịch vụ, từ khóa và điểm đến khi có.'],
    ['', '5. Cơ sở dữ liệu trả về trang kết quả tương ứng.'],
    ['', '6. Với mỗi bản ghi, dịch vụ chuyển đổi sang đối tượng truyền dữ liệu công khai và bổ sung tên nhà cung cấp cùng mã công khai của nhà cung cấp để giao diện liên kết tới trang đối tác.'],
    ['', '7. Máy chủ trả về danh sách đã phân trang gồm nội dung, số trang, kích thước và tổng số phần tử.'],
    ['8. Giao diện hiển thị danh sách dịch vụ dưới dạng thẻ, kèm ảnh, giá, đánh giá và vị trí.', ''],
    ['9. Khách truy cập có thể chọn chế độ tìm theo vị trí, giao diện gửi vĩ độ, kinh độ và bán kính.', '10. Máy chủ kiểm tra tọa độ và bán kính hợp lệ (bán kính từ 1 đến 100 km), tính khung bao quanh theo bán kính góc, truy vấn các dịch vụ đang hoạt động nằm trong khung.'],
    ['', '11. Máy chủ tính khoảng cách thực tế theo công thức haversine cho từng dịch vụ, loại bỏ những dịch vụ vượt quá bán kính, sắp xếp theo khoảng cách tăng dần, giới hạn 30 kết quả và trả về kèm khoảng cách.'],
    ['12. Giao diện hiển thị danh sách gần bạn và vẽ các điểm trên bản đồ.', ''],
    ['13. Khách truy cập chọn một dịch vụ, giao diện gửi yêu cầu GET /services/{publicId}.', '14. Máy chủ tìm dịch vụ theo mã số hoặc mã công khai, kiểm tra trạng thái phải là đang hoạt động, sau đó chuyển sang đối tượng công khai kèm thông tin nhà cung cấp.'],
    ['', '15. Máy chủ trả về chi tiết dịch vụ gồm mô tả, tiện ích, ảnh, giá, chính sách hủy và tọa độ.'],
    ['16. Giao diện hiển thị trang chi tiết gồm thông tin dịch vụ, nhà cung cấp, bản đồ vị trí và nút đặt chỗ hoặc lưu yêu thích.', ''],
  ],
  altFlows: [
    '8.1. Nếu khách truy cập chọn dịch vụ nổi bật trên trang chủ: giao diện gọi điểm cuối dịch vụ nổi bật, máy chủ trả về tối đa 10 dịch vụ có cờ nổi bật và đang hoạt động, sắp xếp theo thời điểm tạo giảm dần, sau đó chuyển tới bước 12.',
    '1.1. Nếu khách truy cập đang đăng nhập và bấm lưu yêu thích từ trang chi tiết: hệ thống chuyển sang use case UC09 để thêm dịch vụ vào danh sách yêu thích.',
    '16.1. Nếu dịch vụ là khách sạn, giao diện tải thêm danh sách loại phòng và lịch trống từng đêm của dịch vụ đó trước khi người dùng bấm đặt chỗ.',
  ],
  excFlows: [
    '3.1. Nếu truy vấn cơ sở dữ liệu thất bại, máy chủ trả lỗi 500 và giao diện thông báo không thể tải danh sách dịch vụ, đề nghị thử lại.',
    '10.1. Nếu tọa độ hoặc bán kính không hợp lệ (giá trị không hữu hạn, vĩ độ vượt 90, kinh độ vượt 180 hoặc bán kính ngoài khoảng 1 đến 100 km), máy chủ trả lỗi 400 và giao diện yêu cầu nhập lại.',
    '14.1. Nếu không tìm thấy dịch vụ theo mã, hoặc dịch vụ đã bị ẩn hay không còn hoạt động, máy chủ trả lỗi 404 và giao diện hiển thị thông báo dịch vụ không khả dụng kèm liên kết quay lại trang tìm kiếm.',
    '9.1. Nếu thiết bị không cấp quyền truy cập vị trí, giao diện ẩn chức năng tìm gần bạn và chỉ hiển thị danh sách theo bộ lọc thông thường.',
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
|Khách truy cập|
start
:Nhập từ khóa, chọn loại dịch vụ hoặc điểm đến;
|Hệ thống VinTravel|
:Truy vấn dịch vụ có trạng thái đang hoạt động;
if (Truy vấn thành công?) then (không)
  :Trả lỗi 500;
  |Khách truy cập|
  :Thông báo không tải được danh sách, thử lại;
  stop
else (có)
  :Bổ sung tên và mã nhà cung cấp cho từng dịch vụ;
  :Trả danh sách đã phân trang;
endif
|Khách truy cập|
:Xem danh sách dịch vụ;
if (Tìm theo vị trí?) then (có)
  :Gửi vĩ độ, kinh độ, bán kính;
  |Hệ thống VinTravel|
  if (Tọa độ và bán kính hợp lệ?) then (không)
    :Trả lỗi 400;
    stop
  else (có)
    :Truy vấn theo khung bao quanh;
    :Tính khoảng cách haversine, lọc, sắp xếp, giới hạn 30;
    :Trả danh sách kèm khoảng cách;
  endif
  |Khách truy cập|
  :Xem danh sách gần bạn trên bản đồ;
else (không)
endif
:Chọn một dịch vụ;
|Hệ thống VinTravel|
:Tìm dịch vụ theo mã số hoặc mã công khai;
if (Tồn tại và đang hoạt động?) then (không)
  :Trả lỗi 404;
  |Khách truy cập|
  :Thông báo dịch vụ không khả dụng;
  stop
else (có)
  :Bổ sung thông tin nhà cung cấp;
  :Trả chi tiết dịch vụ;
endif
|Khách truy cập|
:Xem chi tiết, bản đồ, loại phòng nếu là khách sạn;
:Chọn đặt chỗ hoặc lưu yêu thích;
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
actor "Khách truy cập" as Guest
participant "GD_TimKiem" as UI
participant "ServiceController" as Ctrl
participant "ServiceCatalogService" as Svc
database "ServiceRepository" as DB
database "PartnerRepository" as PDB

Guest -> UI : nhập từ khóa, loại, điểm đến
UI -> Ctrl : GET /services?type&q&destinationId&page&size
Ctrl -> Ctrl : giới hạn size tối đa 100, sắp xếp createdAt giảm dần
Ctrl -> Svc : publicSearch(type, q, destinationId, pageable)
Svc -> DB : search(active, type, keyword, destinationId, pageable)
DB --> Svc : trang kết quả
loop mỗi dịch vụ
  Svc -> PDB : findById(partnerId)
  PDB --> Svc : nhà cung cấp
  Svc -> Svc : toPublicDto kèm partnerName, partnerPublicId
end
Svc --> Ctrl : Page<ServiceDTO>
Ctrl --> UI : danh sách đã phân trang
UI --> Guest : hiển thị thẻ dịch vụ

opt Tìm theo vị trí
  Guest -> UI : bật vị trí hiện tại
  UI -> Ctrl : GET /services/nearby?latitude&longitude&radiusKm
  Ctrl -> Svc : nearby(lat, lng, radius)
  alt Tọa độ hoặc bán kính không hợp lệ
    Svc --> Ctrl : 400 INVALID_LOCATION
  else Hợp lệ
    Svc -> DB : findWithinBounds(active, minLat, maxLat, minLng, maxLng)
    DB --> Svc : các dịch vụ trong khung
    Svc -> Svc : tính khoảng cách haversine, lọc, sắp xếp, giới hạn 30
    Svc --> Ctrl : List<NearbyService>
    Ctrl --> UI : danh sách kèm khoảng cách
    UI --> Guest : hiển thị trên bản đồ
  end
end

Guest -> UI : chọn một dịch vụ
UI -> Ctrl : GET /services/{publicId}
Ctrl -> Svc : publicGet(publicId)
Svc -> DB : findById hoặc findByPublicId
alt Không tồn tại hoặc không hoạt động
  Svc --> Ctrl : 404 SERVICE_NOT_FOUND
  Ctrl --> UI : thông báo dịch vụ không khả dụng
else Đang hoạt động
  Svc -> PDB : findById(partnerId)
  Svc --> Ctrl : ServiceDTO chi tiết
  Ctrl --> UI : chi tiết dịch vụ
  UI --> Guest : trang chi tiết, bản đồ, loại phòng
end
@enduml`,
};
