// UC04 – Nhờ AI hỗ trợ đặt chỗ. Trích từ AiController, AiTravelService, TravelWeatherService
// và smartTravelAssistant.js phía giao diện.
export default {
  code: 'UC04',
  section: '3.1.4.4',
  heading: '3.1.4.4. Đặc tả use case UC04 – Nhờ AI hỗ trợ đặt chỗ',
  name: 'UC04 – Nhờ AI hỗ trợ đặt chỗ',
  summary: 'Người dùng mô tả nhu cầu bằng ngôn ngữ tự nhiên, trợ lý AI đối chiếu với danh mục dịch vụ thật của hệ thống để gợi ý dịch vụ phù hợp và chuẩn bị bản nháp đặt chỗ cần người dùng xác nhận.',
  primaryActors: 'Khách truy cập, Người dùng',
  secondaryActors: 'Mô hình AI Gemini, Dịch vụ thời tiết, Hệ thống danh mục dịch vụ',
  pre: 'Máy chủ cấu hình khóa truy cập cho mô hình AI (trường hợp không cấu hình thì hệ thống chuyển sang chế độ gợi ý nội bộ), danh mục dịch vụ có dữ liệu và kết nối mạng hoạt động.',
  post: 'Người dùng nhận được câu trả lời dạng văn bản, tối đa 5 thẻ gợi ý dịch vụ có thật trong danh mục, có thể kèm bản nháp đặt chỗ và danh sách câu hỏi gợi mở. Bản nháp luôn ở trạng thái cần xác nhận và không tạo đơn hàng nào.',
  mainFlow: [
    ['1. Người dùng mở khung trò chuyện của trợ lý du lịch và nhập câu hỏi, ví dụ tìm khách sạn ở Nha Trang dưới 2 triệu.', '2. Giao diện gửi yêu cầu POST /ai/chat kèm nội dung tối đa 2000 ký tự và tối đa 20 lượt hội thoại trước đó.'],
    ['', '3. Bộ điều khiển kiểm tra dữ liệu đầu vào rồi chuyển cho dịch vụ AI xử lý.'],
    ['', '4. Dịch vụ chuẩn hóa câu hỏi (bỏ dấu, chuyển chữ thường) và kiểm tra đây có phải câu hỏi về thời tiết hay không.'],
    ['', '5. Nếu là câu hỏi thời tiết, dịch vụ trích ngày trong câu (hoặc dùng hôm nay, ngày kia) và gọi dịch vụ thời tiết để trả lời, sau đó bỏ qua phần danh mục.'],
    ['', '6. Nếu không phải câu hỏi thời tiết, dịch vụ tải tối đa 100 dịch vụ đang hoạt động, ưu tiên dịch vụ nổi bật rồi tới mới nhất.'],
    ['', '7. Dịch vụ nhận diện loại dịch vụ người dùng yêu cầu, tìm lượt người dùng gần nhất có chọn dịch vụ, rồi quyết định đây có phải là lượt tiếp nối của một lần đặt chỗ hay không.'],
    ['', '8. Dịch vụ dựng ngữ cảnh gửi mô hình gồm 10 lượt hội thoại gần nhất, ngày hiện tại theo múi giờ Việt Nam và danh mục dịch vụ rút gọn (mã công khai, loại, tên, vị trí, giá, đánh giá, mô tả ngắn).'],
    ['', '9. Dịch vụ gửi yêu cầu tới mô hình Gemini kèm chỉ dẫn hệ thống quy định không được bịa giá hay tình trạng phòng, phải chọn rõ một dịch vụ trước khi tạo bản nháp, mọi bản nháp đều cần xác nhận, và bắt buộc trả về JSON có cấu trúc.'],
    ['', '10. Mô hình trả về JSON gồm câu trả lời, danh sách mã dịch vụ gợi ý, bản nháp đặt chỗ và các câu hỏi gợi mở.'],
    ['', '11. Dịch vụ loại bỏ mã dịch vụ không có thật trong danh mục, lọc theo loại dịch vụ và điểm đến, ngân sách mà người dùng nêu, giới hạn 5 thẻ gợi ý.'],
    ['', '12. Dịch vụ kiểm tra bản nháp: dịch vụ phải tồn tại trong danh mục, với khách sạn người dùng phải chọn đích danh dịch vụ, ngày nhận và trả phòng phải hợp lệ và từ hôm nay trở đi, số khách được giới hạn từ 1 đến 20 và luôn đặt cờ cần xác nhận.'],
    ['', '13. Máy chủ trả về câu trả lời, danh sách thẻ gợi ý, bản nháp đã kiểm tra, các câu hỏi gợi mở và cờ cho biết AI có đang bật hay không.'],
    ['14. Giao diện hiển thị câu trả lời, thẻ dịch vụ và bản nháp. Người dùng có thể bấm chọn một khách sạn để tiếp tục, hoặc bấm xác nhận để chuyển sang màn hình kiểm tra chỗ trống và giá.', ''],
    ['', '15. Khi người dùng xác nhận, hệ thống chuyển sang use case UC05 để kiểm tra tồn và tạo đơn thật.'],
  ],
  altFlows: [
    '4.1. Nếu câu hỏi là về thời tiết: hệ thống trích ngày, gọi dịch vụ dự báo thời tiết và trả lời bằng văn bản, không kèm thẻ dịch vụ hay bản nháp.',
    '12.1. Nếu người dùng chưa chọn đích danh khách sạn, bản nháp bị bỏ và hệ thống trả lời yêu cầu người dùng xem giá, vị trí rồi chọn khách sạn trước.',
    '12.2. Nếu thiếu ngày nhận hoặc trả phòng, hệ thống hỏi lại ngày nhận phòng, ngày trả phòng và số khách.',
    '7.1. Nếu người dùng đã chọn một dịch vụ trước đó và lượt này chỉ bổ sung ngày hoặc số khách, hệ thống dùng lại dịch vụ đã chọn để tiếp tục hoàn thiện bản nháp.',
  ],
  excFlows: [
    '9.1. Nếu mô hình không phản hồi hoặc trả lỗi tạm thời (502, 503, 504), hệ thống thử lại tối đa 3 lần với khoảng nghỉ tăng dần và chuyển sang mô hình dự phòng ở lần thử cuối.',
    '9.2. Nếu vẫn thất bại, hoặc hết hạn mức, sai khóa truy cập hay cấu hình sai, hệ thống chuyển sang bộ gợi ý nội bộ dựa trên danh mục, trả lời kèm lý do dự phòng và không tạo bản nháp nếu thiếu thông tin.',
    '12.3. Nếu ngày người dùng nhập đã qua hoặc ngày trả phòng không sau ngày nhận phòng, hệ thống thông báo ngày không hợp lệ kèm ngày hiện tại và yêu cầu nhập lại.',
    '2.1. Nếu câu hỏi vượt quá 2000 ký tự hoặc lịch sử vượt quá 20 lượt, máy chủ trả lỗi kiểm tra dữ liệu và giao diện yêu cầu rút gọn nội dung.',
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
:Nhập câu hỏi bằng ngôn ngữ tự nhiên;
:Gửi nội dung và lịch sử hội thoại;
|Hệ thống VinTravel|
:Chuẩn hóa câu hỏi;
if (Là câu hỏi thời tiết?) then (có)
  :Trích ngày trong câu;
  :Gọi dịch vụ thời tiết;
  :Trả lời bằng văn bản;
  stop
else (không)
  :Tải tối đa 100 dịch vụ đang hoạt động;
endif
:Nhận diện loại dịch vụ và lượt chọn trước đó;
:Dựng ngữ cảnh kèm danh mục rút gọn;
if (Đã cấu hình khóa AI?) then (không)
  :Chuyển sang gợi ý nội bộ;
else (có)
  :Gửi yêu cầu tới mô hình Gemini;
  if (Mô hình phản hồi?) then (không)
    :Thử lại tối đa 3 lần, dùng mô hình dự phòng;
    :Chuyển sang gợi ý nội bộ kèm lý do;
  else (có)
    :Nhận JSON câu trả lời;
  endif
endif
:Lọc mã dịch vụ theo danh mục, loại, điểm đến, ngân sách;
:Kiểm tra bản nháp, giới hạn 5 thẻ gợi ý;
:Trả câu trả lời, thẻ gợi ý, bản nháp, câu hỏi gợi mở;
|Người dùng|
:Xem câu trả lời và thẻ dịch vụ;
if (Xác nhận đặt chỗ?) then (có)
  :Chuyển sang kiểm tra tồn và giá;
  :Tiếp tục use case UC05;
else (không)
  :Chỉnh sửa nhu cầu và hỏi lại;
endif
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
participant "GD_TroLyAI" as UI
participant "AiController" as Ctrl
participant "AiTravelService" as Svc
database "ServiceRepository" as DB
participant "Mô hình Gemini" as Gemini
participant "TravelWeatherService" as Weather

User -> UI : nhập câu hỏi du lịch
UI -> Ctrl : POST /ai/chat(message, history)
Ctrl -> Svc : chat(message, history)
Svc -> Svc : chuẩn hóa câu hỏi

alt Câu hỏi về thời tiết
  Svc -> Svc : trích ngày
  Svc -> Weather : forecast(ngày)
  Weather --> Svc : dự báo
  Svc --> Ctrl : reply thời tiết
  Ctrl --> UI : văn bản
else Câu hỏi tìm hoặc đặt dịch vụ
  Svc -> DB : findAllByStatus(active, 100, featured, createdAt)
  DB --> Svc : danh mục dịch vụ
  Svc -> Svc : nhận diện loại, lượt chọn trước, dựng ngữ cảnh
  alt Chưa cấu hình khóa AI
    Svc -> Svc : localFallback(AI_PROVIDER_NOT_CONFIGURED)
  else Đã cấu hình
    Svc -> Gemini : POST /interactions(system, input, response_format)
    alt Lỗi tạm thời 502, 503, 504
      Gemini --> Svc : lỗi
      Svc -> Gemini : thử lại lần 2
      Svc -> Gemini : thử lại lần 3 với mô hình dự phòng
    end
    alt Mô hình phản hồi
      Gemini --> Svc : JSON(reply, recommendationIds, bookingDraft, suggestions)
      Svc -> Svc : lọc theo danh mục, loại, điểm đến, ngân sách
      Svc -> Svc : sanitizeDraft, giới hạn 5 gợi ý
    else Thất bại
      Svc -> Svc : localFallback(lý do)
    end
  end
  Svc --> Ctrl : reply, recommendations, bookingDraft, suggestions
  Ctrl --> UI : phản hồi
  UI --> User : hiển thị câu trả lời và thẻ dịch vụ
end

opt Người dùng xác nhận
  User -> UI : xác nhận đặt chỗ
  UI -> UI : chuyển sang UC05
end
@enduml`,
};
