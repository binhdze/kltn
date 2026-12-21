// UC09 – Lưu hoặc bỏ mục yêu thích. Trích từ FavoriteController, FavoriteService và FavoriteRepository.
export default {
  code: 'UC09',
  section: '3.1.4.9',
  heading: '3.1.4.9. Đặc tả use case UC09 – Lưu hoặc bỏ mục yêu thích',
  name: 'UC09 – Lưu hoặc bỏ mục yêu thích',
  summary: 'Người dùng đã đăng nhập thêm một dịch vụ vào danh sách yêu thích hoặc gỡ dịch vụ đó ra; hệ thống duy nhất theo cặp người dùng và dịch vụ, đồng bộ trạng thái cho giao diện.',
  primaryActors: 'Người dùng',
  secondaryActors: 'Hệ thống danh mục dịch vụ',
  pre: 'Người dùng đã đăng nhập và dịch vụ cần thao tác tồn tại, đang hoạt động.',
  post: 'Mối quan hệ yêu thích giữa người dùng và dịch vụ được thêm hoặc xóa; danh sách yêu thích của người dùng phản ánh đúng thao tác, không có bản ghi trùng.',
  mainFlow: [
    ['1. Người dùng mở trang chi tiết dịch vụ hoặc danh sách kết quả tìm kiếm và bấm biểu tượng trái tim.', '2. Giao diện gọi POST /favorites/{servicePublicId} để thêm hoặc DELETE /favorites/{servicePublicId} để gỡ.'],
    ['', '3. Máy chủ xác thực người dùng từ token, tìm dịch vụ theo mã công khai và kiểm tra dịch vụ đang hoạt động.'],
    ['', '4. Với thao tác thêm: máy chủ kiểm tra cặp người dùng và dịch vụ đã tồn tại chưa. Nếu chưa có thì tạo bản ghi yêu thích mới kèm thời điểm thêm. Nếu đã có thì giữ nguyên bản ghi.'],
    ['', '5. Với thao tác gỡ: máy chủ tìm bản ghi theo cặp người dùng và dịch vụ, xóa bản ghi nếu tồn tại.'],
    ['', '6. Máy chủ trả về kết quả thao tác kèm trạng thái hiện tại là đã lưu hoặc chưa lưu.'],
    ['7. Giao diện đổi màu biểu tượng và cập nhật số lượt yêu thích hiển thị cho người dùng.', ''],
    ['8. Khi người dùng mở trang danh sách yêu thích, giao diện gọi GET /favorites/mine.', '9. Máy chủ trả về danh sách dịch vụ đã lưu kèm thông tin tóm tắt và trạng thái hoạt động để người dùng truy cập lại.'],
  ],
  altFlows: [
    '2.1. Nếu người dùng bấm biểu tượng yêu thích từ thẻ dịch vụ trong kết quả tìm kiếm, giao diện thực hiện cùng điểm cuối và chỉ cập nhật thẻ đó, không rời khỏi trang tìm kiếm.',
    '4.1. Nếu dịch vụ đã có trong danh sách yêu thích và người dùng bấm thêm lần nữa, hệ thống không tạo bản ghi trùng mà vẫn trả trạng thái đã lưu.',
    '5.1. Nếu người dùng bấm gỡ khi bản ghi không tồn tại, hệ thống vẫn trả trạng thái chưa lưu để giao diện đồng bộ.',
  ],
  excFlows: [
    '3.1. Nếu người dùng chưa đăng nhập hoặc token hết hạn, máy chủ trả lỗi 401 và giao diện mở trang đăng nhập với địa chỉ quay lại là trang dịch vụ.',
    '3.2. Nếu dịch vụ không tồn tại hoặc đã bị ẩn, máy chủ trả lỗi 404 và giao diện thông báo dịch vụ không khả dụng.',
    '4.2. Nếu lưu bản ghi thất bại do lỗi cơ sở dữ liệu, máy chủ trả lỗi 500 và giao diện thông báo không thể lưu lúc này, giữ nguyên trạng thái biểu tượng.',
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
:Bấm biểu tượng yêu thích trên dịch vụ;
|Hệ thống VinTravel|
if (Đã đăng nhập?) then (không)
  :Trả lỗi 401;
  stop
else (có)
  :Tìm dịch vụ theo mã công khai;
endif
if (Dịch vụ tồn tại và hoạt động?) then (không)
  :Trả lỗi 404;
  stop
else (có)
endif
if (Thao tác là thêm?) then (có)
  if (Đã tồn tại bản ghi?) then (không)
    :Tạo bản ghi yêu thích;
  else (có)
    :Giữ nguyên bản ghi;
  endif
else (không)
  if (Có bản ghi?) then (có)
    :Xóa bản ghi yêu thích;
  else (không)
    :Không thay đổi;
  endif
endif
:Trả trạng thái đã lưu hoặc chưa lưu;
|Người dùng|
:Cập nhật biểu tượng và số lượt yêu thích;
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
participant "GD_ChiTietDichVu" as UI
participant "FavoriteController" as Ctrl
participant "FavoriteService" as Svc
database "ServiceRepository" as ServiceDB
database "FavoriteRepository" as FavDB

User -> UI : bấm biểu tượng yêu thích
alt Thêm vào yêu thích
  UI -> Ctrl : POST /favorites/{servicePublicId}
  Ctrl -> Svc : add(user, publicId)
else Bỏ yêu thích
  UI -> Ctrl : DELETE /favorites/{servicePublicId}
  Ctrl -> Svc : remove(user, publicId)
end
Svc -> ServiceDB : findByPublicId
alt Không tìm thấy hoặc không hoạt động
  Svc --> Ctrl : 404
else Tồn tại
  alt Thêm
    Svc -> FavDB : findByUserAndService
    alt Chưa có
      Svc -> FavDB : save(favorite)
    end
  else Gỡ
    Svc -> FavDB : deleteByUserAndService
  end
  Svc --> Ctrl : trạng thái đã lưu hoặc chưa lưu
  Ctrl --> UI : kết quả
  UI --> User : đổi màu biểu tượng
end

opt Xem danh sách yêu thích
  User -> UI : mở trang Yêu thích
  UI -> Ctrl : GET /favorites/mine
  Ctrl -> Svc : mine(user)
  Svc -> FavDB : findAllByUser
  Svc --> UI : danh sách dịch vụ
  UI --> User : hiển thị danh sách
end
@enduml`,
};
