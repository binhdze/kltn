3.1.4.4. Đặc tả use case UC04 – Nhờ AI hỗ trợ đặt chỗ

- Tên use case: UC04 – Nhờ AI hỗ trợ đặt chỗ.
- Mô tả sơ lược: Người dùng mô tả nhu cầu bằng ngôn ngữ tự nhiên, trợ lý AI đối chiếu với danh mục dịch vụ thật của hệ thống để gợi ý dịch vụ phù hợp và chuẩn bị bản nháp đặt chỗ cần người dùng xác nhận.
- Actor chính: Khách truy cập, Người dùng.
- Actor phụ: Mô hình AI, Dịch vụ thời tiết, Hệ thống danh mục dịch vụ.
- Tiền điều kiện: Danh mục dịch vụ có dữ liệu và kết nối mạng hoạt động. Trợ lý AI đã được bật, nếu chưa cấu hình thì hệ thống chuyển sang chế độ gợi ý nội bộ.
- Hậu điều kiện: Người dùng nhận câu trả lời dạng văn bản, tối đa 5 thẻ gợi ý dịch vụ có thật trong danh mục, có thể kèm bản nháp đặt chỗ và câu hỏi gợi mở. Bản nháp luôn ở trạng thái cần xác nhận và không tạo đơn hàng nào.

a) Luồng sự kiện chính

1. **[Actor]** Mở khung trò chuyện của trợ lý du lịch và nhập câu hỏi bằng ngôn ngữ tự nhiên.
2. **[System]** Kiểm tra nội dung, tối đa 2000 ký tự, và lịch sử hội thoại, tối đa 20 lượt trước đó.
3. **[System]** Nhận diện câu hỏi. Nếu là câu hỏi thời tiết thì trả lời bằng dự báo thời tiết, không kèm thẻ dịch vụ hay bản nháp.
4. **[System]** Nếu không phải câu hỏi thời tiết, tải danh mục dịch vụ đang hoạt động, ưu tiên dịch vụ nổi bật, và dựng ngữ cảnh gồm hội thoại gần nhất, ngày hiện tại và danh mục rút gọn.
5. **[System]** Gửi yêu cầu tới mô hình AI kèm chỉ dẫn không bịa giá hay tình trạng phòng, phải chọn rõ một dịch vụ trước khi tạo bản nháp và mọi bản nháp đều cần xác nhận.
6. **[System]** Nhận câu trả lời, danh sách mã dịch vụ gợi ý, bản nháp đặt chỗ và câu hỏi gợi mở.
7. **[System]** Loại bỏ mã dịch vụ không có thật, lọc theo loại dịch vụ, điểm đến và ngân sách người dùng nêu, giới hạn 5 thẻ gợi ý.
8. **[System]** Kiểm tra bản nháp. Dịch vụ phải tồn tại, ngày nhận và trả phòng hợp lệ, số khách từ 1 đến 20, và bản nháp luôn được đánh dấu cần xác nhận.
9. **[System]** Trả về câu trả lời, thẻ gợi ý, bản nháp và các câu hỏi gợi mở.
10. **[Actor]** Xem câu trả lời, thẻ dịch vụ và bản nháp, có thể chọn một khách sạn hoặc xác nhận để tiếp tục.
11. **[System]** Khi người dùng xác nhận, chuyển sang use case UC05 để kiểm tra tồn và tạo đơn thật.

b) Luồng sự kiện thay thế

- 3.1. Nếu câu hỏi là về thời tiết, hệ thống trích ngày trong câu hoặc dùng hôm nay, tra dự báo và trả lời bằng văn bản, không kèm thẻ dịch vụ hay bản nháp.
- 4.1. Nếu người dùng đã chọn một dịch vụ trước đó và lượt này chỉ bổ sung ngày hoặc số khách, hệ thống dùng lại dịch vụ đã chọn để hoàn thiện bản nháp.
- 8.1. Nếu người dùng chưa chọn đích danh khách sạn, hệ thống bỏ bản nháp và yêu cầu người dùng xem giá, vị trí rồi chọn khách sạn trước.
- 8.2. Nếu thiếu ngày nhận hoặc trả phòng, hệ thống hỏi lại ngày nhận phòng, ngày trả phòng và số khách.

c) Luồng sự kiện ngoại lệ

- 2.1. Nếu câu hỏi vượt quá 2000 ký tự hoặc lịch sử vượt quá 20 lượt, hệ thống báo lỗi và yêu cầu rút gọn nội dung.
- 5.1. Nếu mô hình không phản hồi hoặc lỗi tạm thời, hệ thống thử lại tối đa 3 lần, lần cuối dùng mô hình dự phòng.
- 5.2. Nếu vẫn thất bại, hết hạn mức hoặc cấu hình sai, hệ thống chuyển sang gợi ý nội bộ dựa trên danh mục, trả lời kèm lý do dự phòng và không tạo bản nháp nếu thiếu thông tin.
- 8.3. Nếu ngày đã qua hoặc ngày trả phòng không sau ngày nhận phòng, hệ thống thông báo ngày không hợp lệ kèm ngày hiện tại và yêu cầu nhập lại.

d) Sơ đồ activity

![Sơ đồ activity UC04 – Nhờ AI hỗ trợ đặt chỗ](./uc04_activity.svg)

[Download sơ đồ activity](./uc04_activity.png)

e) Sơ đồ sequence

![Sơ đồ sequence UC04 – Nhờ AI hỗ trợ đặt chỗ](./uc04_sequence.svg)

[Download sơ đồ sequence](./uc04_sequence.png)
