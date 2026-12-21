// UC02 – Đăng nhập. Trích từ AuthController/AuthService.login, buildAuth, JwtService,
// JwtAuthFilter, SecurityConfig và LoginPage.jsx.
export default {
  code: 'UC02',
  section: '3.1.4.2',
  heading: '3.1.4.2. Đặc tả use case UC02 – Đăng nhập',
  name: 'UC02 – Đăng nhập',
  summary: 'Xác thực người dùng bằng thư điện tử hoặc số điện thoại kèm mật khẩu, cấp cặp token truy cập và token làm mới, lưu token làm mới đã băm và điều hướng giao diện theo vai trò.',
  primaryActors: 'Khách truy cập, Người dùng, Đối tác, Quản trị viên',
  secondaryActors: 'Hệ thống xác thực (JwtService), Cơ sở dữ liệu, Nhà cung cấp đăng nhập Google',
  pre: 'Tài khoản đã được đăng ký trong bảng người dùng. Nếu đăng nhập bằng số điện thoại thì tài khoản đã có số điện thoại và mã OTP đã được gửi trước đó. Ứng dụng gửi yêu cầu tới máy chủ qua kết nối mạng ổn định.',
  post: 'Nếu xác thực thành công, thời điểm đăng nhập cuối được cập nhật, một bản ghi token làm mới được lưu kèm thời hạn, địa chỉ IP và chuỗi nhận diện thiết bị, nhật ký đăng nhập được ghi nhận và hệ thống trả về token truy cập, token làm mới cùng thông tin người dùng. Giao diện lưu token làm mới và điều hướng theo vai trò. Nếu thất bại thì không cấp token và nhật ký ghi nhận lý do từ chối.',
  mainFlow: [
    ['1. Người dùng mở trang đăng nhập, chọn phương thức đăng nhập bằng thư điện tử hoặc số điện thoại, nhập thông tin định danh và mật khẩu rồi bấm nút đăng nhập.', '2. Giao diện kiểm tra định dạng dữ liệu nhập, sau đó gửi yêu cầu POST /auth/login tới máy chủ.'],
    ['', '3. Bộ điều khiển xác thực tiếp nhận yêu cầu và chuyển cho dịch vụ xác thực xử lý với hai tham số là định danh và mật khẩu.'],
    ['', '4. Dịch vụ xác thực chuẩn hóa định danh, tìm người dùng theo thư điện tử (chuyển về chữ thường) trước, nếu không có thì tìm theo số điện thoại trong bảng người dùng.'],
    ['', '5. Dịch vụ so khớp mật khẩu người dùng nhập với giá trị băm BCrypt đã lưu bằng cơ chế so khớp băm một chiều.'],
    ['', '6. Dịch vụ kiểm tra trạng thái tài khoản phải là đang hoạt động.'],
    ['', '7. Dịch vụ cập nhật thời điểm đăng nhập cuối và ghi nhận xuống bảng người dùng.'],
    ['', '8. Dịch vụ sinh token truy cập theo chuẩn JWT, ký bằng khóa bí mật dành cho truy cập, chứa mã người dùng, mã công khai, vai trò và loại token là truy cập.'],
    ['', '9. Dịch vụ sinh token làm mới theo chuẩn JWT, ký bằng khóa bí mật riêng dành cho làm mới, chứa mã người dùng, mã công khai và loại token là làm mới.'],
    ['', '10. Dịch vụ băm token làm mới bằng SHA-256, lưu vào bảng token làm mới kèm thời điểm hết hạn, địa chỉ IP và chuỗi nhận diện thiết bị của yêu cầu.'],
    ['', '11. Dịch vụ ghi một dòng nhật ký đăng nhập với kết quả thành công.'],
    ['', '12. Máy chủ trả về phản hồi gồm token truy cập, token làm mới, thời hạn của hai token và thông tin người dùng đã được lược bỏ các trường nhạy cảm.'],
    ['13. Giao diện lưu token làm mới vào bộ nhớ cục bộ, lưu token truy cập và thông tin người dùng, sau đó chuyển hướng người dùng theo vai trò.', ''],
    ['14. Với mỗi yêu cầu tiếp theo, giao diện gắn token truy cập vào tiêu đề ủy quyền theo dạng Bearer.', '15. Bộ lọc xác thực kiểm tra chữ ký token, loại token phải là truy cập, người dùng phải tồn tại, đang hoạt động, vai trò và mã công khai trong token phải khớp với dữ liệu người dùng.'],
    ['', '16. Khi hợp lệ, bộ lọc tạo thông tin xác thực gắn quyền tương ứng với vai trò và cho phép yêu cầu đi tiếp tới các điểm cuối được phân quyền.'],
  ],
  altFlows: [
    '4.1. Nếu người dùng chọn đăng nhập bằng mã OTP qua số điện thoại: hệ thống gửi mã OTP gồm 6 chữ số tới số điện thoại (tối đa 5 lần thử trong một khoảng thời hạn), người dùng nhập mã, hệ thống đối chiếu mã đã băm và thời hạn hiệu lực, xóa mã sau khi dùng thành công, đánh dấu đã xác minh số điện thoại, kích hoạt tài khoản nếu đang ở trạng thái chờ và thực hiện lại bước 7 trở đi.',
    '4.2. Nếu người dùng chọn đăng nhập bằng tài khoản Google: giao diện lấy thông tin từ dịch vụ Google, máy chủ xác minh và tạo hoặc cập nhật người dùng, sau đó thực hiện lại bước 7 trở đi. Khi người dùng chưa hoàn tất hồ sơ, giao diện chuyển tới trang hoàn tất hồ sơ.',
    '14.1. Nếu token truy cập đã hết hạn, giao diện gửi token làm mới tới điểm cuối làm mới. Máy chủ kiểm tra chữ ký, loại token, giá trị băm phải còn tồn tại, chưa bị thu hồi và chưa hết hạn, tài khoản còn hoạt động, sau đó cấp token truy cập mới mà không cấp lại token làm mới.',
    '14.2. Nếu người dùng đăng xuất, giao diện gửi token làm mới tới điểm cuối đăng xuất. Máy chủ tìm bản ghi theo giá trị băm và đặt thời điểm thu hồi, sau đó giao diện xóa dữ liệu phiên và quay về trang đăng nhập.',
  ],
  excFlows: [
    '5.1. Nếu không tìm thấy người dùng, mật khẩu chưa được thiết lập hoặc mật khẩu không khớp, dịch vụ ghi nhật ký thất bại với lý do thông tin xác thực không hợp lệ, trả lỗi 401 và giao diện hiển thị thông báo thư điện tử, số điện thoại hoặc mật khẩu không đúng.',
    '6.1. Nếu trạng thái tài khoản không phải đang hoạt động (bị khóa, bị cấm hoặc đang chờ), dịch vụ ghi nhật ký thất bại kèm lý do tương ứng, trả lỗi 403 và giao diện hiển thị thông báo tài khoản đang bị khóa hoặc chưa kích hoạt.',
    '7.1. Nếu token làm mới đã bị thu hồi hoặc hết hạn, hoặc tài khoản đã bị vô hiệu hóa sau khi cấp token, máy chủ từ chối yêu cầu làm mới và giao diện buộc người dùng đăng nhập lại.',
    '4.3. Nếu nhập sai mã OTP quá 5 lần trong khoảng thời hạn cho phép, hệ thống trả lỗi 429 và yêu cầu người dùng xin mã mới.',
    '2.1. Nếu dữ liệu nhập sai định dạng (thư điện tử không hợp lệ, mật khẩu dưới 6 ký tự hoặc số điện thoại sai cấu trúc), giao diện hiển thị lỗi ngay tại trường nhập và không gửi yêu cầu tới máy chủ.',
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
:Nhập thư điện tử hoặc số điện thoại và mật khẩu;
:Bấm nút đăng nhập;
|Hệ thống VinTravel|
if (Dữ liệu nhập đúng định dạng?) then (không)
  :Báo lỗi tại trường nhập;
  stop
else (đúng)
  :Gửi yêu cầu đăng nhập tới máy chủ;
endif
:Tìm người dùng theo thư điện tử, sau đó theo số điện thoại;
if (Tìm thấy và mật khẩu khớp BCrypt?) then (không)
  :Ghi nhật ký thất bại;
  :Trả lỗi 401 thông tin đăng nhập không đúng;
  stop
else (có)
  if (Tài khoản đang hoạt động?) then (không)
    :Ghi nhật ký thất bại;
    :Trả lỗi 403 tài khoản bị khóa;
    stop
  else (có)
    :Cập nhật thời điểm đăng nhập cuối;
    :Sinh token truy cập JWT;
    :Sinh token làm mới JWT;
    :Băm token làm mới và lưu kèm IP, thiết bị, thời hạn;
    :Ghi nhật ký đăng nhập thành công;
    :Trả token và thông tin người dùng;
  endif
endif
|Người dùng|
:Lưu token và thông tin người dùng;
:Chuyển hướng theo vai trò;
|Hệ thống VinTravel|
:Gắn token vào tiêu đề ủy quyền Bearer;
if (Token hợp lệ và người dùng còn hoạt động?) then (có)
  :Cho phép truy cập điểm cuối theo quyền;
  stop
else (không)
  :Từ chối yêu cầu, yêu cầu đăng nhập lại;
  stop
endif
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
participant "GD_DangNhap" as UI
participant "AuthController" as Ctrl
participant "AuthService" as Svc
database "UserRepository" as UserDB
participant "JwtService" as Jwt
database "RefreshTokenRepository" as RefreshDB
database "LoginAuditRepository" as AuditDB
participant "JwtAuthFilter" as Filter

User -> UI : Nhập thư điện tử hoặc SĐT và mật khẩu
UI -> UI : Kiểm tra định dạng dữ liệu nhập
UI -> Ctrl : POST /auth/login
Ctrl -> Svc : login(identifier, password)
Svc -> UserDB : findByEmail hoặc findByPhone
UserDB --> Svc : người dùng

alt Không tìm thấy hoặc sai mật khẩu
  Svc -> AuditDB : lưu nhật ký thất bại
  Svc --> Ctrl : 401 INVALID_CREDENTIALS
  Ctrl --> UI : thông báo thông tin đăng nhập không đúng
  UI --> User : yêu cầu nhập lại
else Tài khoản không hoạt động
  Svc -> AuditDB : lưu nhật ký thất bại
  Svc --> Ctrl : 403 ACCOUNT_DISABLED
  Ctrl --> UI : thông báo tài khoản bị khóa
  UI --> User : kết thúc
else Xác thực thành công
  Svc -> Svc : kiểm tra mật khẩu BCrypt và trạng thái
  Svc -> UserDB : cập nhật lastLoginAt
  Svc -> Jwt : generateAccessToken(userId, publicId, role)
  Jwt --> Svc : access token
  Svc -> Jwt : generateRefreshToken(userId, publicId)
  Jwt --> Svc : refresh token
  Svc -> RefreshDB : lưu băm SHA-256, thời hạn, IP, thiết bị
  Svc -> AuditDB : lưu nhật ký thành công
  Svc --> Ctrl : AuthResponse(token, refresh, ttl, user)
  Ctrl --> UI : 200 phản hồi đăng nhập
  UI -> UI : lưu refresh token, access token, người dùng
  UI --> User : điều hướng theo vai trò
  User -> Filter : yêu cầu tiếp theo kèm Authorization Bearer
  Filter -> Jwt : parseAccess(token)
  Jwt --> Filter : claims
  Filter -> UserDB : kiểm tra người dùng, trạng thái, vai trò, mã công khai
  UserDB --> Filter : người dùng hợp lệ
  Filter --> User : cấp quyền ROLE theo vai trò
end

alt Token truy cập hết hạn
  UI -> Ctrl : POST /auth/refresh
  Ctrl -> Svc : refresh(refreshToken)
  Svc -> Jwt : parseRefresh(token)
  Svc -> RefreshDB : tìm theo băm, kiểm tra thu hồi và hạn
  Svc -> Jwt : generateAccessToken(...)
  Svc --> UI : access token mới
end
@enduml`,
};
