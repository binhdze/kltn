// UC19 – Quản lý tài khoản. Trích từ UserSelfController, UserAdminService,
// AuthService.logout và UserRepository.
export default {
  code: 'UC19',
  section: '3.1.4.14',
  heading: '3.1.4.14. Đặc tả use case UC19 – Quản lý tài khoản',
  name: 'UC19 – Quản lý tài khoản',
  summary: 'Người dùng tự cập nhật thông tin hồ sơ và đổi mật khẩu; quản trị viên tra cứu danh sách tài khoản, thay đổi trạng thái hoạt động, phân quyền và thu hồi phiên đăng nhập.',
  primaryActors: 'Người dùng, Quản trị viên',
  secondaryActors: 'Hệ thống xác thực',
  pre: 'Người dùng hoặc quản trị viên đã đăng nhập hợp lệ. Mật khẩu cũ được biết khi đổi mật khẩu.',
  post: 'Thông tin hồ sơ hoặc trạng thái tài khoản được cập nhật trong cơ sở dữ liệu. Đổi mật khẩu làm mất hiệu lực các refresh token cũ. Khóa tài khoản khiến refresh token bị thu hồi và access token bị từ chối ở yêu cầu tiếp theo.',
  mainFlow: [
    ['1. Người dùng mở trang hồ sơ cá nhân, chỉnh sửa họ tên, số điện thoại, ngày sinh hoặc ảnh đại diện rồi bấm Lưu.', '2. Giao diện gửi PUT /users/me kèm các trường được chỉnh sửa.'],
    ['', '3. Máy chủ xác thực người dùng, kiểm tra định dạng các trường và kiểm tra số điện thoại không được người khác sử dụng.'],
    ['', '4. Máy chủ cập nhật bản ghi người dùng và trả hồ sơ mới cho giao diện.'],
    ['5. Người dùng thấy thông tin mới trên trang hồ sơ.', ''],
    ['6. Người dùng mở mục đổi mật khẩu, nhập mật khẩu cũ và mật khẩu mới rồi bấm xác nhận.', '7. Giao diện gửi POST /users/me/change-password.'],
    ['', '8. Máy chủ so khớp mật khẩu cũ với giá trị đã băm, kiểm tra mật khẩu mới đáp ứng độ dài tối thiểu, lưu băm mới và xóa hoặc đánh dấu không còn hiệu lực các refresh token của người dùng.'],
    ['', '9. Máy chủ trả thông báo đổi mật khẩu thành công và bắt người dùng đăng nhập lại.'],
    ['10. Quản trị viên mở trang quản lý tài khoản, tìm kiếm hoặc lọc người dùng theo vai trò và trạng thái.', '11. Giao diện gọi GET /admin/users kèm bộ lọc và phân trang; máy chủ trả danh sách kèm trạng thái hoạt động và vai trò.'],
    ['12. Quản trị viên chọn một tài khoản để xem chi tiết, thay đổi vai trò hoặc khóa/mở khóa tài khoản, giao diện gọi PUT /admin/users/{id} hoặc POST /admin/users/{id}/toggle-status.'],
    ['', '13. Máy chủ kiểm tra quyền quản trị, cập nhật vai trò hoặc trạng thái, và nếu khóa tài khoản thì thu hồi mọi refresh token của người đó.'],
    ['', '14. Máy chủ ghi nhật ký thay đổi kèm mã quản trị viên và trả kết quả.'],
    ['15. Giao diện cập nhật danh sách và hiển thị trạng thái mới.', ''],
  ],
  altFlows: [
    '3.1. Nếu người dùng chỉ thay đổi ảnh đại diện, giao diện tải ảnh lên trước rồi gửi đường dẫn trong yêu cầu cập nhật hồ sơ.',
    '8.1. Nếu người dùng quên mật khẩu, hệ thống chuyển sang quy trình yêu cầu đặt lại mật khẩu qua email/OTP thay vì luồng đổi mật khẩu có mật khẩu cũ.',
    '12.1. Nếu quản trị viên chỉ đổi vai trò từ người dùng sang đối tác, hệ thống giữ nguyên trạng thái hoạt động nhưng yêu cầu người dùng đăng nhập lại để access token phản ánh vai trò mới.',
  ],
  excFlows: [
    '3.2. Nếu số điện thoại đã được người khác dùng, máy chủ trả lỗi 409 và giao diện thông báo số điện thoại đã tồn tại.',
    '8.2. Nếu mật khẩu cũ sai hoặc mật khẩu mới quá ngắn, máy chủ trả lỗi 400 và giao diện yêu cầu nhập lại.',
    '12.2. Nếu quản trị viên cố khóa chính tài khoản của mình hoặc nâng quyền vượt quá phạm vi cho phép, máy chủ trả lỗi 403 và giao diện từ chối thao tác.',
    '13.1. Nếu tài khoản đã bị khóa từ trước và yêu cầu mở khóa được gửi, máy chủ chỉ tạo lại refresh token mới khi người dùng đăng nhập thành công.',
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
:Chỉnh sửa hồ sơ, bấm lưu;
|Hệ thống VinTravel|
if (Dữ liệu hợp lệ và số điện thoại duy nhất?) then (không)
  :Trả lỗi 400 hoặc 409;
  stop
else (có)
  :Cập nhật hồ sơ;
endif
|Người dùng|
:Nhập mật khẩu cũ và mới;
|Hệ thống VinTravel|
if (Mật khẩu cũ đúng và mới hợp lệ?) then (không)
  :Trả lỗi 400;
  stop
else (có)
  :Lưu mật khẩu băm mới;
  :Thu hồi refresh token cũ;
  :Yêu cầu đăng nhập lại;
endif
|Quản trị viên|
:Tìm kiếm tài khoản;
:Chọn thay đổi vai trò hoặc khóa/mở khóa;
|Hệ thống VinTravel|
if (Có quyền và thao tác hợp lệ?) then (không)
  :Trả lỗi 403;
  stop
else (có)
  :Cập nhật vai trò hoặc trạng thái;
  if (Khóa tài khoản?) then (có)
    :Thu hồi refresh token;
  endif
  :Ghi nhật ký thay đổi;
endif
|Quản trị viên|
:Xem danh sách cập nhật;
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
actor "Quản trị viên" as Admin
participant "GD_TaiKhoan" as UI
participant "UserSelfController" as USC
participant "UserAdminService" as UAS
participant "AuthService" as Auth
database "UserRepository" as UserDB
database "RefreshTokenRepository" as TokenDB

User -> UI : chỉnh sửa hồ sơ, bấm lưu
UI -> USC : PUT /users/me
USC -> UserDB : kiểm tra số điện thoại
alt Trùng số điện thoại
  USC --> UI : 409
else Hợp lệ
  USC -> UserDB : save(profile)
end

User -> UI : nhập mật khẩu cũ và mới
UI -> USC : POST /users/me/change-password
USC -> Auth : changePassword(old, new, user)
Auth -> UserDB : so khớp băm mật khẩu cũ
alt Sai mật khẩu hoặc mới ngắn
  Auth --> UI : 400
else Đúng
  Auth -> UserDB : lưu băm mới
  Auth -> TokenDB : revokeByUser(userId)
  Auth --> UI : buộc đăng nhập lại
end

Admin -> UI : mở danh sách tài khoản
UI -> UAS : GET /admin/users?filters
UAS -> UserDB : findAll(pageable)
UAS --> UI : danh sách

Admin -> UI : đổi vai trò hoặc khóa tài khoản
UI -> UAS : PUT /admin/users/{id} hoặc toggle-status
UAS -> UserDB : findById
alt Không hợp lệ
  UAS --> UI : 403 hoặc 404
else Hợp lệ
  UAS -> UserDB : save(role/status)
  UAS -> TokenDB : revokeByUser(userId)
  UAS -> UAS : ghi nhật ký thay đổi
  UAS --> UI : kết quả
end
@enduml`,
};
