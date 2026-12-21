# VinTravel AI Assistant

## Khả năng

- Trả lời hội thoại và kiến thức du lịch bằng mô hình AI thật.
- Dùng tối đa 10 lượt hội thoại gần nhất để hiểu ngữ cảnh.
- Đọc danh mục dịch vụ đang active trong VinTravel; không tự bịa giá hoặc mã dịch vụ.
- Trả lời câu hỏi du lịch bên ngoài ứng dụng; có thể bật Google Search khi cần thông tin thời gian thực.
- Chuẩn bị bản nháp đặt phòng/tour/vé, sau đó chuyển người dùng tới checkout để kiểm tra và xác nhận.
- Không tự tạo đơn, không tự thanh toán và không bỏ qua kiểm tra phòng trống.
- Tự chuyển sang bộ gợi ý nội bộ khi nhà cung cấp AI chưa cấu hình hoặc tạm thời lỗi.

## Cấu hình local

Thêm vào `.env` ở root project:

```properties
GEMINI_API_KEY=AIza...
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.5-flash
GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta
GEMINI_WEB_SEARCH_ENABLED=false
RATE_LIMIT_AI_PER_MINUTE=20
```

Tạo key tại [Google AI Studio](https://aistudio.google.com/app/apikey), sau đó khởi động lại backend. Không đặt khóa trong biến `VITE_` hoặc `EXPO_PUBLIC_`, không commit `.env` lên Git.

`GEMINI_WEB_SEARCH_ENABLED=false` là cấu hình khuyên dùng khi demo để tiết kiệm quota. Chỉ bật khi cần thời tiết, visa hoặc quy định mới; Gemini Free Tier có giới hạn lượt gọi và Google Search riêng.

Nếu model chính trả lỗi quá tải 502/503/504, backend tự thử lại và chuyển sang `GEMINI_FALLBACK_MODEL` trước khi dùng gợi ý nội bộ.

## Luồng đặt chỗ an toàn

1. Người dùng nói nhu cầu, ví dụ: “Đặt giúp phòng Nha Trang cho 2 người từ 20/12 đến 22/12”.
2. AI đối chiếu dịch vụ VinTravel và hỏi thông tin còn thiếu.
3. AI trả `bookingDraft` với `needsConfirmation=true`.
4. Web/mobile hiển thị dịch vụ, ngày, số khách và nút xác nhận.
5. Người dùng kiểm tra phòng trống, giá backend tính lại và chủ động xác nhận checkout.
6. Chỉ backend mới tạo đơn; thanh toán vẫn yêu cầu thao tác riêng của người dùng.
