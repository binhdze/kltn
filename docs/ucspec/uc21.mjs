// UC21 – Quản lý mã giảm giá. Trích từ VoucherController, VoucherService, VoucherRepository
// và giao diện quản trị voucher.
export default {
  code: 'UC21',
  section: '3.1.4.16',
  heading: '3.1.4.16. Đặc tả use case UC21 – Quản lý mã giảm giá',
  name: 'UC21 – Quản lý mã giảm giá',
  summary: 'Quản trị viên tạo, cập nhật, kích hoạt hoặc vô hiệu hóa mã giảm giá; hệ thống kiểm tra điều kiện áp dụng, giới hạn lượt dùng và ghi nhận lượt sử dụng khi đơn hoàn tất.',
  primaryActors: 'Quản trị viên',
  secondaryActors: 'Người dùng áp mã, Hệ thống đơn hàng',
  pre: 'Quản trị viên đã đăng nhập. Các dịch vụ và điểm đến cần giới hạn đã tồn tại trong cơ sở dữ liệu.',
  post: 'Mã giảm giá được lưu với cấu hình giá trị, điều kiện, thời hạn và trạng thái đúng. Lượt dùng chỉ được tăng khi đơn được xác nhận thanh toán, không tăng ở bước xem giá.',
  mainFlow: [
    ['1. Quản trị viên mở trang quản lý mã giảm giá và bấm Tạo mã mới.', '2. Giao diện hiển thị biểu mẫu gồm mã, loại giảm (phần trăm hoặc số tiền cố định), giá trị, tổng lượt dùng, lượt dùng tối đa mỗi người, đơn tối thiểu, giới hạn giảm, ngày bắt đầu, ngày kết thúc, dịch vụ hoặc điểm đến áp dụng.'],
    ['3. Quản trị viên điền thông tin và bấm Lưu.', '4. Giao diện gửi POST /admin/vouchers kèm cấu hình voucher.'],
    ['', '5. Máy chủ kiểm tra quyền quản trị, mã không trùng, giá trị lớn hơn 0, phần trăm không vượt 100, ngày kết thúc sau ngày bắt đầu và số lượt dùng không âm.'],
    ['', '6. Máy chủ tạo bản ghi voucher với lượt dùng hiện tại bằng 0 và trạng thái hoạt động.'],
    ['', '7. Máy chủ trả voucher vừa tạo cho giao diện.'],
    ['8. Giao diện hiển thị mã mới trong danh sách kèm trạng thái hoạt động.', ''],
    ['9. Quản trị viên chọn một mã để chỉnh sửa cấu hình, tạm ngưng hoặc kích hoạt lại; giao diện gửi PUT /admin/vouchers/{id} hoặc thay đổi trạng thái.', '10. Máy chủ kiểm tra dữ liệu, lưu thay đổi và trả kết quả, ghi rõ trạng thái hoạt động hay không.'],
    ['11. Khi người dùng áp mã tại bước xem giá hoặc đặt hàng, hệ thống kiểm tra voucher tồn tại, đang hoạt động, còn hạn, chưa vượt lượt dùng, đáp ứng giá trị đơn tối thiểu, đúng dịch vụ hoặc điểm đến và người dùng chưa vượt lượt dùng cá nhân.', ''],
    ['', '12. Hệ thống tính số tiền giảm theo phần trăm hoặc số cố định, không vượt quá mức giảm tối đa nếu có.'],
    ['', '13. Ở bước đặt hàng xác nhận hoặc thanh toán thành công, hệ thống khóa bản ghi voucher và tăng lượt dùng trong một giao dịch nguyên tử, đồng thời lưu lịch sử sử dụng kèm mã người dùng và mã đơn.'],
    ['14. Quản trị viên xem lại doanh số và số lượt dùng của từng mã trong danh sách.', ''],
  ],
  altFlows: [
    '9.1. Nếu quản trị viên kết thúc sớm chiến dịch, hệ thống đánh dấu voucher không hoạt động thay vì xóa để giữ lịch sử sử dụng.',
    '11.1. Nếu voucher giới hạn theo dịch vụ, hệ thống chỉ áp mã khi đơn chứa đúng dịch vụ hoặc loại dịch vụ được cấu hình.',
    '13.1. Nếu tổng tiền bằng 0 sau giảm giá, đơn được thanh toán luôn và lượt dùng voucher vẫn được ghi nhận ngay lúc tạo đơn.',
  ],
  excFlows: [
    '5.1. Nếu mã đã tồn tại, giá trị không hợp lệ hoặc thời hạn sai, máy chủ trả lỗi 400 và giao diện yêu cầu chỉnh sửa.',
    '11.1. Nếu voucher không tồn tại, hết hạn, đã ngưng hoạt động, hết lượt dùng, không đúng điều kiện đơn tối thiểu hoặc người dùng đã dùng quá giới hạn, hệ thống trả lỗi và giao diện thông báo mã không hợp lệ.',
    '13.1. Nếu voucher đã hết lượt dùng giữa lúc xem giá và lúc đặt hàng, máy chủ trả lỗi 409 và giao diện yêu cầu cập nhật lại mã hoặc tổng tiền.',
    '13.2. Nếu lưu lịch sử sử dụng thất bại, toàn bộ giao dịch tạo đơn bị cuốn ngược để tránh tăng lượt dùng không khớp đơn.',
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
|Quản trị viên|
start
:Mở trang mã giảm giá, bấm tạo hoặc chọn mã;
:Nhập mã, giá trị, điều kiện, thời hạn, lượt dùng;
|Hệ thống VinTravel|
if (Cấu hình hợp lệ và mã chưa trùng?) then (không)
  :Trả lỗi 400;
  stop
else (có)
  :Lưu voucher lượt dùng bằng 0;
  :Trả kết quả;
endif
|Quản trị viên|
:Xem mã trong danh sách, có thể chỉnh sửa hoặc ngưng;
|Người dùng|
:Áp mã khi xem giá hoặc đặt hàng;
|Hệ thống VinTravel|
if (Voucher hoạt động, còn hạn, còn lượt, đúng điều kiện?) then (không)
  :Trả lỗi mã không hợp lệ;
  stop
else (có)
  :Tính số tiền giảm, giới hạn mức tối đa;
endif
if (Đơn được xác nhận thanh toán?) then (có)
  :Khóa voucher, tăng lượt dùng;
  :Lưu lịch sử sử dụng kèm người dùng và đơn;
else (không)
  :Chỉ xem giá, không tăng lượt dùng;
endif
|Quản trị viên|
:Xem lại lượt dùng và doanh số;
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
actor "Quản trị viên" as Admin
actor "Người dùng" as User
participant "GD_Voucher" as UI
participant "VoucherController" as Ctrl
participant "VoucherService" as Svc
database "VoucherRepository" as VDB
participant "OrderService" as Order

Admin -> UI : điền cấu hình voucher, bấm lưu
UI -> Ctrl : POST /admin/vouchers
Ctrl -> Svc : create(config)
Svc -> VDB : existsByCode(code)
alt Trùng hoặc cấu hình sai
  Svc --> UI : 400
else Hợp lệ
  Svc -> VDB : save(voucher, usedCount = 0)
  Svc --> UI : voucher
end

Admin -> UI : chỉnh sửa hoặc ngưng hoạt động
UI -> Ctrl : PUT /admin/vouchers/{id}
Ctrl -> Svc : update(id, config)
Svc -> VDB : save
Svc --> UI : kết quả

User -> UI : nhập mã giảm giá
UI -> Order : POST /checkout/preview(code)
Order -> Svc : apply(code, subtotal, user, service)
Svc -> VDB : findByCodeForUpdate(nếu xác nhận)
alt Không hợp lệ
  Svc --> Order : lỗi mã giảm giá
else Hợp lệ
  Svc -> Svc : tính giảm, giới hạn max
  Svc --> Order : discount
end

opt Xác nhận đặt hàng hoặc thanh toán thành công
  Order -> Svc : consume(code, userId, orderId)
  Svc -> VDB : increment usedCount
  Svc -> VDB : save voucher_usage
end
@enduml`,
};
