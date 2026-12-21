# VinTravel production checklist

## Bắt buộc trước khi đưa ra Internet

1. Thu hồi và tạo lại toàn bộ khóa từng xuất hiện trong Git: SMTP app password,
   Google OAuth secret và Cloudinary API secret.
2. Không commit `.env`. Production truyền secret bằng biến môi trường hoặc secret
   manager của nền tảng triển khai.
3. Chạy với profile `prod` và đặt `FLYWAY_ENABLED=true`. Database mới phải được
   khởi tạo từ `server/db/schema.sql` trước lần chạy đầu; các thay đổi tiếp theo do
   Flyway quản lý.
4. Đặt domain HTTPS thật trong `CORS_ALLOWED_ORIGINS`, URL callback MoMo/VNPay và
   Google OAuth. Không dùng URL localhost trong production.
5. Bật S3 private bucket hoặc cấu hình Cloudinary bằng secret môi trường. Chặn
   public write và chỉ cho phép định dạng/kích thước file được backend kiểm tra.
   S3 Free Tier có giới hạn và không bảo đảm miễn phí vĩnh viễn: bật AWS Budget
   cảnh báo, lifecycle xóa file tạm và không bật public access.
6. Tạo backup MySQL mỗi ngày bằng `scripts/backup-db.ps1`; định kỳ thử restore trên
   database tạm. Không coi backup là hợp lệ nếu chưa thử phục hồi.
7. Theo dõi `/api/actuator/health`; metrics Prometheus yêu cầu tài khoản có quyền.
8. Chạy GitHub Actions thành công trước khi merge/push bản phát hành.
9. Rate limit mặc định lưu trong RAM và phù hợp một backend instance. Khi chạy
   nhiều instance, chuyển bộ đếm sang Redis/API Gateway để mọi node dùng chung
   giới hạn; không tắt rate limit trên auth, upload và chat.

## Thanh toán

- MoMo và VNPay chỉ được bật khi có merchant credential thật.
- IPN/webhook phải truy cập được từ Internet qua HTTPS.
- Không xác nhận đơn từ nút “Tôi đã thanh toán”; trạng thái `paid` chỉ đến từ
  webhook hợp lệ hoặc thao tác đối soát có audit của admin.
- Đối chiếu `transactionId`, merchant, chữ ký và số tiền. Callback lặp lại phải
  idempotent.

## Mobile push notification

- Tạo EAS project rồi khai báo `EXPO_PUBLIC_EAS_PROJECT_ID` cho mobile.
- Cấu hình FCM (Android) và APNs (iOS) cho bản build thật; Expo Go không đại diện
  đầy đủ cho môi trường production.
- Chỉ bật `PUSH_NOTIFICATIONS_ENABLED=true` sau khi đã test token, deep-link và
  hành vi đăng xuất/hủy đăng ký thiết bị.

## Lệnh kiểm tra phát hành

```powershell
npm ci
npm run lint
npm run build

Push-Location server
mvn test
Pop-Location

Push-Location mobile
npm ci
npx expo export --platform web --output-dir dist-ci
Pop-Location
```
