// UC10 – Nhắn tin với đối tác. Trích từ ChatController, ChatService, ChatMessageRepository
// và màn hình tin nhắn mobile.
export default {
  code: 'UC10',
  section: '3.1.4.10',
  heading: '3.1.4.10. Đặc tả use case UC10 – Nhắn tin với đối tác',
  name: 'UC10 – Nhắn tin với đối tác',
  summary: 'Người dùng và đối tác trao đổi tin nhắn trực tiếp theo từng cuộc hội thoại gắn với dịch vụ hoặc đơn hàng; hệ thống lưu lịch sử, cập nhật số tin chưa đọc và gửi thông báo cho bên nhận.',
  primaryActors: 'Người dùng, Đối tác',
  secondaryActors: 'Hệ thống thông báo',
  pre: 'Cả hai bên đã đăng nhập. Đối tác sở hữu dịch vụ mà người dùng quan tâm hoặc có đơn hàng liên quan.',
  post: 'Tin nhắn được lưu trong cuộc hội thoại, thời điểm cập nhật được làm mới, bên nhận có thông báo và số tin chưa đọc tăng lên cho đến khi đọc.',
  mainFlow: [
    ['1. Người dùng mở trang chi tiết dịch vụ hoặc đơn hàng và bấm Nhắn tin cho đối tác.', '2. Giao diện gửi POST /chats/open kèm mã công khai dịch vụ hoặc mã đơn để mở hoặc tạo cuộc hội thoại.'],
    ['', '3. Máy chủ xác thực bên gửi, tìm đối tác sở hữu dịch vụ và tạo mới hoặc trả về cuộc hội thoại đã tồn tại giữa hai bên cho ngữ cảnh đó.'],
    ['', '4. Máy chủ trả về mã cuộc hội thoại, thông tin hai bên, tiêu đề dịch vụ và lịch sử tin nhắn gần nhất.'],
    ['5. Người dùng nhập nội dung tin nhắn và bấm gửi.', '6. Giao diện gửi POST /chats/{conversationId}/messages kèm nội dung.'],
    ['', '7. Máy chủ kiểm tra bên gửi là thành viên của cuộc hội thoại và nội dung không rỗng, không vượt quá độ dài quy định.'],
    ['', '8. Máy chủ lưu bản ghi tin nhắn với loại người gửi, nội dung và thời điểm, cập nhật thời điểm hoạt động cuối của cuộc hội thoại.'],
    ['', '9. Máy chủ tăng số tin chưa đọc của bên nhận và gửi thông báo đẩy kèm mã cuộc hội thoại.'],
    ['', '10. Máy chủ trả tin nhắn đã lưu cho giao diện.'],
    ['11. Giao diện hiển thị tin nhắn mới trong cuộc hội thoại.', ''],
    ['12. Bên nhận mở cuộc hội thoại, giao diện gọi GET /chats/{conversationId}/messages.', '13. Máy chủ trả lịch sử tin nhắn và đặt lại số tin chưa đọc của bên nhận về 0.'],
    ['14. Bên nhận soạn và gửi phản hồi, quy trình lặp lại từ bước 5.', ''],
  ],
  altFlows: [
    '2.1. Nếu cuộc hội thoại giữa người dùng và đối tác đã tồn tại cho cùng dịch vụ, máy chủ dùng lại và không tạo thêm bản ghi mới.',
    '12.1. Nếu bên nhận mở danh sách cuộc hội thoại, máy chủ trả danh sách kèm tin nhắn cuối và số chưa đọc để người dùng chọn cuộc cần xem.',
    '6.1. Nếu người dùng gửi tin nhắn kèm hình ảnh, giao diện tải ảnh lên trước rồi gửi đường dẫn trong nội dung tin nhắn.',
  ],
  excFlows: [
    '3.1. Nếu dịch vụ không tồn tại hoặc đối tác không hợp lệ, máy chủ trả lỗi 404 và giao diện thông báo không thể liên hệ đối tác.',
    '7.1. Nếu người gửi không phải thành viên cuộc hội thoại, máy chủ trả lỗi 403 và giao diện thông báo không có quyền truy cập cuộc trò chuyện.',
    '7.2. Nếu nội dung để trống hoặc vượt quá độ dài cho phép, máy chủ trả lỗi 400 và giao diện yêu cầu nhập lại.',
    '9.1. Nếu dịch vụ thông báo không khả dụng, tin nhắn vẫn được lưu nhưng thông báo đẩy bị bỏ qua; bên nhận sẽ thấy tin khi mở lại ứng dụng.',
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
:Bấm Nhắn tin cho đối tác;
|Hệ thống VinTravel|
if (Dịch vụ và đối tác hợp lệ?) then (không)
  :Trả lỗi 404;
  stop
else (có)
  :Mở hoặc tạo cuộc hội thoại;
  :Trả lịch sử tin nhắn;
endif
|Người dùng|
:Nhập nội dung, bấm gửi;
|Hệ thống VinTravel|
if (Là thành viên và nội dung hợp lệ?) then (không)
  :Trả lỗi 403 hoặc 400;
  stop
else (có)
  :Lưu tin nhắn;
  :Cập nhật thời điểm hoạt động cuộc hội thoại;
  :Tăng số chưa đọc bên nhận;
  :Gửi thông báo;
endif
|Bên nhận|
:Mở cuộc hội thoại;
|Hệ thống VinTravel|
:Trả tin nhắn, đặt số chưa đọc về 0;
|Bên nhận|
:Soạn phản hồi;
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
participant "GD_TinNhan" as UI
participant "ChatController" as Ctrl
participant "ChatService" as Svc
database "ConversationRepository" as ConvDB
database "MessageRepository" as MsgDB
participant "Thông báo" as Push

User -> UI : bấm Nhắn tin cho đối tác
UI -> Ctrl : POST /chats/open(servicePublicId)
Ctrl -> Svc : open(service, user)
Svc -> ConvDB : findByParticipantsAndService
alt Chưa có
  Svc -> ConvDB : save(conversation)
end
Svc --> Ctrl : cuộc hội thoại và lịch sử
Ctrl --> UI : thông tin trò chuyện

User -> UI : nhập tin nhắn, bấm gửi
UI -> Ctrl : POST /chats/{id}/messages(content)
Ctrl -> Svc : send(conversationId, content, sender)
alt Không phải thành viên hoặc nội dung sai
  Svc --> Ctrl : 403 hoặc 400
else Hợp lệ
  Svc -> MsgDB : save(message)
  Svc -> ConvDB : update lastActivityAt
  Svc -> ConvDB : incrementUnread(recipient)
  Svc -> Push : notify(recipient, conversationId)
  Svc --> Ctrl : tin nhắn đã lưu
  Ctrl --> UI : tin nhắn mới
end

Partner -> UI : mở cuộc hội thoại
UI -> Ctrl : GET /chats/{id}/messages
Ctrl -> MsgDB : findAllByConversation
Ctrl -> ConvDB : resetUnread(recipient)
Ctrl --> UI : lịch sử tin nhắn
UI --> Partner : hiển thị cuộc trò chuyện
Partner -> UI : soạn phản hồi
@enduml`,
};
