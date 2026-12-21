package com.vintravel.common.mail;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

/**
 * Dịch vụ gửi email.
 * Hiện hỗ trợ: email OTP quên mật khẩu, email OTP xác minh đăng ký tài khoản.
 * Cấu hình SMTP trong application.yml (spring.mail.*).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.from:noreply@vintravel.com}")
    private String fromAddress;

    @Value("${mail.from.name:VinTravel}")
    private String fromName;

    /**
     * Email nhận thông báo đơn đăng ký đối tác (admin team).
     * Có thể cấu hình qua property <code>partner.registration.notify-email</code>.
     * Nếu rỗng thì dùng mặc định {@code partner.support@vintravel.com}.
     */
    @Value("${partner.registration.notify-email:partner.support@vintravel.com}")
    private String partnerRegistrationNotifyEmail;

    /**
     * Gửi email chứa mã OTP đặt lại mật khẩu.
     *
     * @param to      địa chỉ email người nhận
     * @param otp     mã OTP 6 chữ số
     * @param expires phút để OTP hết hạn
     */
    public void sendPasswordResetOtp(String to, String otp, int expires) {
        String subject = fromName + " — Mã xác nhận đặt lại mật khẩu";
        String html = buildPasswordResetHtml(otp, expires);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gửi email chứa mã OTP xác minh đăng ký tài khoản mới.
     *
     * @param to      địa chỉ email người đăng ký
     * @param otp     mã OTP 6 chữ số
     * @param expires số phút OTP còn hiệu lực
     */
    public void sendRegistrationOtp(String to, String otp, int expires) {
        String subject = fromName + " — Xác minh email đăng ký tài khoản";
        String html = buildRegistrationOtpHtml(otp, expires);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gửi email thuần túy HTML.
     */
    public void sendHtmlEmail(String to, String subject, String htmlContent) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromAddress, fromName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("[Email] Sent to={} subject={}", to, subject);
        } catch (MessagingException e) {
            log.error("[Email] Failed to send to={}: {}", to, e.getMessage());
            throw new IllegalStateException("Không thể tạo email", e);
        } catch (Exception e) {
            log.error("[Email] Unexpected error sending to={}: {}", to, e.getMessage());
            throw new IllegalStateException("Không thể gửi email qua SMTP", e);
        }
    }

    public void sendBookingConfirmation(String to, String subject, String plain, String html,
                                        byte[] qr, byte[] pdf, String filename) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED, "UTF-8");
            helper.setFrom(fromAddress, fromName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(plain, html);
            if (qr != null) helper.addInline("vintravel-checkin", new ByteArrayResource(qr), "image/png");
            helper.addAttachment(filename, new ByteArrayResource(pdf), "application/pdf");
            mailSender.send(message);
        } catch (MessagingException | java.io.UnsupportedEncodingException error) {
            throw new IllegalStateException("Không thể tạo email xác nhận đặt chỗ", error);
        }
    }

    // ======================== HTML templates ========================

    private String buildPasswordResetHtml(String otp, int expiresMinutes) {
        return """
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mã xác nhận đặt lại mật khẩu</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%%" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#FF6B35,#FF8C42);padding:32px 40px;text-align:center;">
              <div style="display:inline-block;background:#fff;border-radius:12px;padding:12px 20px;">
                <span style="font-size:28px;font-weight:bold;color:#FF6B35;">V</span>
              </div>
              <h1 style="color:#fff;margin:16px 0 0;font-size:22px;font-weight:700;">VinTravel</h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 40px 32px;">
              <h2 style="margin:0 0 8px;font-size:20px;color:#1a1a2e;font-weight:700;">
                Xác nhận đặt lại mật khẩu
              </h2>
              <p style="margin:0 0 24px;font-size:15px;color:#555;line-height:1.6;">
                Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản VinTravel của bạn.
                Vui lòng sử dụng mã bên dưới để tiếp tục:
              </p>

              <!-- OTP Box -->
              <div style="background:#f8f9fc;border:2px dashed #e0e4f0;border-radius:12px;padding:24px;text-align:center;margin-bottom:24px;">
                <div style="font-size:36px;font-weight:900;letter-spacing:10px;color:#FF6B35;user-select:all;">
                  %s
                </div>
                <p style="margin:12px 0 0;font-size:13px;color:#888;">
                  Mã có hiệu lực trong <strong>%d phút</strong>
                </p>
              </div>

              <div style="background:#fff8f4;border-left:4px solid #FF6B35;border-radius:4px;padding:12px 16px;margin-bottom:24px;">
                <p style="margin:0;font-size:13px;color:#555;line-height:1.6;">
                  ⚠️ <strong>Nếu bạn không yêu cầu đặt lại mật khẩu</strong>, vui lòng bỏ qua email này.
                  Tài khoản của bạn vẫn an toàn.
                </p>
              </div>

              <p style="margin:0;font-size:13px;color:#aaa;line-height:1.6;">
                Liên hệ <strong>1900 1234</strong> hoặc <strong>support@vintravel.com</strong>
                nếu cần hỗ trợ.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f4f6f9;padding:20px 40px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#aaa;">
                © 2026 VinTravel. Mọi quyền được bảo lưu.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
""".formatted(otp, expiresMinutes);
    }

    /**
     * Gửi email thông báo đối tác được duyệt đăng ký thành công.
     *
     * @param to          email người đại diện đối tác (sẽ bị skip nếu null/rỗng)
     * @param companyName tên doanh nghiệp
     */
    @Async
    public void sendPartnerApproved(String to, String companyName) {
        if (to == null || to.isBlank()) {
            log.warn("[Email] skip sendPartnerApproved: representative email is empty");
            return;
        }
        String subject = fromName + " — Đối tác của bạn đã được duyệt ✅";
        String html = buildPartnerApprovedHtml(companyName);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gửi email thông báo đối tác bị từ chối đăng ký, kèm lý do do admin nhập.
     *
     * @param to          email người đại diện đối tác (sẽ bị skip nếu null/rỗng)
     * @param companyName tên doanh nghiệp
     * @param reason      lý do từ chối (admin nhập ở dashboard). Có thể null.
     */
    @Async
    public void sendPartnerRejected(String to, String companyName, String reason) {
        if (to == null || to.isBlank()) {
            log.warn("[Email] skip sendPartnerRejected: representative email is empty");
            return;
        }
        String subject = fromName + " — Yêu cầu đăng ký đối tác bị từ chối";
        String html = buildPartnerRejectedHtml(companyName, reason);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gửi email xác nhận cho partner ngay sau khi họ submit đơn đăng ký.
     * Tone cam thân thiện: "Chúng tôi đã nhận đơn, đang chờ admin duyệt".
     *
     * @param to          email người đại diện (sẽ bị skip nếu null/rỗng)
     * @param companyName tên doanh nghiệp
     * @param publicId    mã đơn đăng ký để tra cứu
     */
    @Async
    public void sendPartnerRegistrationReceived(String to, String companyName, String publicId) {
        if (to == null || to.isBlank()) return;
        String subject = fromName + " — Đã nhận đơn đăng ký đối tác ⏳";
        String html = buildRegistrationReceivedHtml(companyName, publicId);
        sendHtmlEmail(to, subject, html);
    }

    /**
     * Gửi email nội bộ cho admin team khi có đơn đăng ký mới.
     * Best-effort, fail thì log warn.
     */
    @Async
    public void notifyAdminNewPartnerRegistration(String companyName, String taxCode,
                                                   String representativeName,
                                                   String representativePhone,
                                                   String representativeEmail,
                                                   String accountEmail,
                                                   String publicId) {
        if (partnerRegistrationNotifyEmail == null || partnerRegistrationNotifyEmail.isBlank()) {
            return;
        }
        String subject = fromName + " — [Đơn mới] Đối tác " + companyName + " vừa đăng ký";
        String html = buildAdminNewRegistrationHtml(companyName, taxCode,
            representativeName, representativePhone, representativeEmail, accountEmail, publicId);
        sendHtmlEmail(partnerRegistrationNotifyEmail, subject, html);
    }

    /**
     * Template email xác minh đăng ký tài khoản — dùng tone cam thân thiện để welcome user mới.
     */
    private String buildRegistrationOtpHtml(String otp, int expiresMinutes) {
        return """
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Xác minh email đăng ký tài khoản</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%%" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#FF6B35,#FF8C42);padding:32px 40px;text-align:center;">
              <div style="display:inline-block;background:#fff;border-radius:12px;padding:12px 20px;">
                <span style="font-size:28px;font-weight:bold;color:#FF6B35;">V</span>
              </div>
              <h1 style="color:#fff;margin:16px 0 0;font-size:22px;font-weight:700;">VinTravel</h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 40px 32px;">
              <h2 style="margin:0 0 8px;font-size:20px;color:#1a1a2e;font-weight:700;">
                Xác minh email của bạn
              </h2>
              <p style="margin:0 0 24px;font-size:15px;color:#555;line-height:1.6;">
                Cảm ơn bạn đã đăng ký tài khoản <strong>VinTravel</strong>!
                Để hoàn tất đăng ký và kích hoạt tài khoản, vui lòng sử dụng mã xác nhận bên dưới:
              </p>

              <!-- OTP Box -->
              <div style="background:#fff8f4;border:2px dashed #ffb994;border-radius:12px;padding:24px;text-align:center;margin-bottom:24px;">
                <div style="font-size:36px;font-weight:900;letter-spacing:10px;color:#FF6B35;user-select:all;">
                  %s
                </div>
                <p style="margin:12px 0 0;font-size:13px;color:#888;">
                  Mã có hiệu lực trong <strong>%d phút</strong>
                </p>
              </div>

              <div style="background:#fff8f4;border-left:4px solid #FF6B35;border-radius:4px;padding:12px 16px;margin-bottom:24px;">
                <p style="margin:0;font-size:13px;color:#555;line-height:1.6;">
                  🔒 <strong>Lưu ý bảo mật:</strong> Mã này chỉ dùng để xác minh email.
                  VinTravel <strong>không bao giờ</strong> yêu cầu bạn cung cấp mã này qua điện thoại.
                </p>
              </div>

              <p style="margin:0;font-size:13px;color:#aaa;line-height:1.6;">
                Nếu bạn không thực hiện đăng ký tài khoản này, vui lòng bỏ qua email này.
                Hỗ trợ: <strong>1900 1234</strong> hoặc <strong>support@vintravel.com</strong>.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f4f6f9;padding:20px 40px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#aaa;">
                © 2026 VinTravel. Mọi quyền được bảo lưu.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
""".formatted(otp, expiresMinutes);
    }

    /**
     * Template "Đối tác được duyệt" — tone xanh lá, thông báo chúc mừng đối tác vừa onboard.
     */
    private String buildPartnerApprovedHtml(String companyName) {
        String name = companyName == null || companyName.isBlank() ? "Quý đối tác" : companyName;
        return """
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Đối tác đã được duyệt</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%%" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#10B981,#059669);padding:32px 40px;text-align:center;">
              <div style="display:inline-block;background:#fff;border-radius:12px;padding:12px 20px;">
                <span style="font-size:28px;font-weight:bold;color:#10B981;">V</span>
              </div>
              <h1 style="color:#fff;margin:16px 0 0;font-size:22px;font-weight:700;">VinTravel</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 40px 32px;">
              <h2 style="margin:0 0 8px;font-size:20px;color:#1a1a2e;font-weight:700;">
                Chúc mừng! Đối tác đã được duyệt 🎉
              </h2>
              <p style="margin:0 0 16px;font-size:15px;color:#555;line-height:1.6;">
                Xin chào <strong>%s</strong>,
              </p>
              <p style="margin:0 0 16px;font-size:15px;color:#555;line-height:1.6;">
                Yêu cầu đăng ký đối tác của Quý đơn vị đã được <strong>Ban quản trị VinTravel</strong>
                xét duyệt thành công. Tài khoản đối tác hiện đã được kích hoạt và có thể
                đăng nhập vào hệ thống để bắt đầu đăng tải dịch vụ, quản lý booking và
                nhận doanh thu từ VinTravel.
              </p>
              <div style="background:#ecfdf5;border-left:4px solid #10B981;border-radius:4px;padding:12px 16px;margin-bottom:24px;">
                <p style="margin:0;font-size:13px;color:#065f46;line-height:1.6;">
                  💡 <strong>Bước tiếp theo:</strong> đăng nhập bằng email đã đăng ký,
                  hoàn thiện hồ sơ đối tác và đăng dịch vụ đầu tiên của bạn.
                </p>
              </div>
              <p style="margin:0;font-size:13px;color:#aaa;line-height:1.6;">
                Mọi thắc mắc vui lòng liên hệ <strong>1900 1234</strong> hoặc
                <strong>partner.support@vintravel.com</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f4f6f9;padding:20px 40px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#aaa;">
                © 2026 VinTravel. Mọi quyền được bảo lưu.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
""".formatted(name);
    }

    /**
     * Template "Đối tác bị từ chối" — tone đỏ trầm, kèm ô lý do. Hướng dẫn đối tác cập nhật lại.
     */
    private String buildPartnerRejectedHtml(String companyName, String reason) {
        String name = companyName == null || companyName.isBlank() ? "Quý đối tác" : companyName;
        String r = (reason == null || reason.isBlank())
            ? "Chưa cung cấp"
            : reason.replace("<", "&lt;").replace(">", "&gt;");
        return """
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Đăng ký đối tác bị từ chối</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%%" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#EF4444,#B91C1C);padding:32px 40px;text-align:center;">
              <div style="display:inline-block;background:#fff;border-radius:12px;padding:12px 20px;">
                <span style="font-size:28px;font-weight:bold;color:#EF4444;">V</span>
              </div>
              <h1 style="color:#fff;margin:16px 0 0;font-size:22px;font-weight:700;">VinTravel</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 40px 32px;">
              <h2 style="margin:0 0 8px;font-size:20px;color:#1a1a2e;font-weight:700;">
                Yêu cầu đăng ký đối tác chưa được duyệt
              </h2>
              <p style="margin:0 0 16px;font-size:15px;color:#555;line-height:1.6;">
                Xin chào <strong>%s</strong>,
              </p>
              <p style="margin:0 0 16px;font-size:15px;color:#555;line-height:1.6;">
                Rất tiếc, sau khi xét duyệt hồ sơ, Ban quản trị VinTravel chưa thể phê duyệt
                yêu cầu đăng ký đối tác của Quý đơn vị ở thời điểm hiện tại. Vui lòng tham
                khảo lý do bên dưới và hoàn thiện hồ sơ để gửi lại yêu cầu.
              </p>
              <div style="background:#fef2f2;border:2px dashed #fca5a5;border-radius:12px;padding:20px;margin-bottom:24px;">
                <p style="margin:0 0 8px;font-size:13px;color:#991b1b;font-weight:700;text-transform:uppercase;letter-spacing:.5px;">
                  Lý do từ chối
                </p>
                <p style="margin:0;font-size:15px;color:#1a1a2e;line-height:1.6;white-space:pre-line;">
                  %s
                </p>
              </div>
              <div style="background:#fff8f4;border-left:4px solid #FF6B35;border-radius:4px;padding:12px 16px;margin-bottom:24px;">
                <p style="margin:0;font-size:13px;color:#555;line-height:1.6;">
                  📝 <strong>Bạn có thể làm gì tiếp theo?</strong><br />
                  • Bổ sung, chỉnh sửa thông tin hồ sơ theo lý do phía trên.<br />
                  • Đăng nhập lại và gửi yêu cầu đăng ký mới.<br />
                  • Liên hệ đội ngũ hỗ trợ đối tác nếu cần hướng dẫn chi tiết.
                </p>
              </div>
              <p style="margin:0;font-size:13px;color:#aaa;line-height:1.6;">
                Hỗ trợ: <strong>1900 1234</strong> hoặc
                <strong>partner.support@vintravel.com</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f4f6f9;padding:20px 40px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#aaa;">
                © 2026 VinTravel. Mọi quyền được bảo lưu.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
""".formatted(name, r);
    }

    /**
     * Template "Đã nhận đơn đăng ký" — tone cam thân thiện, gửi cho partner ngay sau khi submit.
     */
    private String buildRegistrationReceivedHtml(String companyName, String publicId) {
        String name = companyName == null || companyName.isBlank() ? "Quý đối tác" : companyName;
        return """
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Đã nhận đơn đăng ký đối tác</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%%" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#FF6B35,#FF8C42);padding:32px 40px;text-align:center;">
              <div style="display:inline-block;background:#fff;border-radius:12px;padding:12px 20px;">
                <span style="font-size:28px;font-weight:bold;color:#FF6B35;">V</span>
              </div>
              <h1 style="color:#fff;margin:16px 0 0;font-size:22px;font-weight:700;">VinTravel</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 40px 32px;">
              <h2 style="margin:0 0 8px;font-size:20px;color:#1a1a2e;font-weight:700;">
                Đã nhận đơn đăng ký của bạn ⏳
              </h2>
              <p style="margin:0 0 16px;font-size:15px;color:#555;line-height:1.6;">
                Xin chào <strong>%s</strong>,
              </p>
              <p style="margin:0 0 16px;font-size:15px;color:#555;line-height:1.6;">
                Cảm ơn Quý đơn vị đã đăng ký trở thành đối tác của <strong>VinTravel</strong>.
                Hồ sơ của Quý đơn vị đã được tiếp nhận thành công và đang trong quá trình
                <strong>xét duyệt bởi Ban quản trị</strong>.
              </p>
              <div style="background:#fff8f4;border:2px dashed #ffb994;border-radius:12px;padding:20px;margin-bottom:24px;">
                <p style="margin:0 0 8px;font-size:13px;color:#FF6B35;font-weight:700;text-transform:uppercase;letter-spacing:.5px;">
                  Mã đơn đăng ký
                </p>
                <p style="margin:0;font-family:monospace;font-size:14px;color:#1a1a2e;word-break:break-all;">
                  %s
                </p>
              </div>
              <p style="margin:0 0 12px;font-size:15px;color:#555;line-height:1.6;">
                ⏱️ <strong>Thời gian phản hồi dự kiến:</strong> 24–48 giờ làm việc.
              </p>
              <p style="margin:0 0 16px;font-size:15px;color:#555;line-height:1.6;">
                Khi đơn được xét duyệt, hệ thống sẽ tự động gửi email thông báo kèm hướng dẫn
                đăng nhập và đăng tải dịch vụ đầu tiên.
              </p>
              <div style="background:#f4f6f9;border-radius:8px;padding:14px 16px;margin-bottom:24px;">
                <p style="margin:0;font-size:13px;color:#555;line-height:1.6;">
                  💡 Mọi thắc mắc vui lòng liên hệ <strong>1900 1234</strong> hoặc
                  <strong>partner.support@vintravel.com</strong> và cung cấp <strong>mã đơn</strong>
                  phía trên để được hỗ trợ nhanh nhất.
                </p>
              </div>
              <p style="margin:0;font-size:13px;color:#aaa;line-height:1.6;">
                Trân trọng,<br /><strong>Đội ngũ VinTravel</strong>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#f4f6f9;padding:20px 40px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#aaa;">
                © 2026 VinTravel. Mọi quyền được bảo lưu.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
""".formatted(name, publicId);
    }

    /**
     * Template thông báo nội bộ cho admin team khi có đơn đăng ký mới.
     * Tone trung tính, nhấn mạnh "cần duyệt trong 24h".
     */
    private String buildAdminNewRegistrationHtml(String companyName, String taxCode,
                                                  String representativeName,
                                                  String representativePhone,
                                                  String representativeEmail,
                                                  String accountEmail,
                                                  String publicId) {
        String c = companyName == null ? "—" : companyName;
        String t = (taxCode == null || taxCode.isBlank()) ? "—" : taxCode;
        String rn = representativeName == null ? "—" : representativeName;
        String rp = representativePhone == null ? "—" : representativePhone;
        String re = representativeEmail == null ? "—" : representativeEmail;
        String ae = accountEmail == null ? "—" : accountEmail;
        String pid = publicId == null ? "—" : publicId;
        return """
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Có đơn đăng ký đối tác mới</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
  <table width="100%%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%%" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
          <tr>
            <td style="background:#1a1a2e;padding:24px 40px;text-align:center;">
              <h1 style="color:#fff;margin:0;font-size:18px;font-weight:700;">🔔 VinTravel Admin Alert</h1>
              <p style="color:rgba(255,255,255,.7);margin:6px 0 0;font-size:13px;">Có đơn đăng ký đối tác mới cần duyệt</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <h2 style="margin:0 0 16px;font-size:18px;color:#1a1a2e;">%s</h2>
              <table style="width:100%%;border-collapse:collapse;">
                <tr>
                  <td style="padding:8px 12px;background:#f8f9fc;font-size:13px;color:#666;width:140px;border-bottom:1px solid #eef0f5;">Mã số thuế</td>
                  <td style="padding:8px 12px;font-size:14px;color:#1a1a2e;border-bottom:1px solid #eef0f5;font-family:monospace;">%s</td>
                </tr>
                <tr>
                  <td style="padding:8px 12px;background:#f8f9fc;font-size:13px;color:#666;border-bottom:1px solid #eef0f5;">Người đại diện</td>
                  <td style="padding:8px 12px;font-size:14px;color:#1a1a2e;border-bottom:1px solid #eef0f5;">%s</td>
                </tr>
                <tr>
                  <td style="padding:8px 12px;background:#f8f9fc;font-size:13px;color:#666;border-bottom:1px solid #eef0f5;">SĐT đại diện</td>
                  <td style="padding:8px 12px;font-size:14px;color:#1a1a2e;border-bottom:1px solid #eef0f5;">%s</td>
                </tr>
                <tr>
                  <td style="padding:8px 12px;background:#f8f9fc;font-size:13px;color:#666;border-bottom:1px solid #eef0f5;">Email đại diện</td>
                  <td style="padding:8px 12px;font-size:14px;color:#1a1a2e;border-bottom:1px solid #eef0f5;">%s</td>
                </tr>
                <tr>
                  <td style="padding:8px 12px;background:#f8f9fc;font-size:13px;color:#666;border-bottom:1px solid #eef0f5;">Email đăng nhập</td>
                  <td style="padding:8px 12px;font-size:14px;color:#1a1a2e;border-bottom:1px solid #eef0f5;">%s</td>
                </tr>
                <tr>
                  <td style="padding:8px 12px;background:#f8f9fc;font-size:13px;color:#666;">Mã đơn</td>
                  <td style="padding:8px 12px;font-size:12px;color:#1a1a2e;font-family:monospace;word-break:break-all;">%s</td>
                </tr>
              </table>
              <div style="text-align:center;margin-top:24px;">
                <a href="http://localhost:5173/admin/partner-registrations"
                   style="display:inline-block;background:linear-gradient(135deg,#FF6B35,#FF8C42);color:#fff;text-decoration:none;padding:12px 32px;border-radius:8px;font-weight:700;font-size:14px;">
                  Mở trang duyệt đối tác →
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background:#f4f6f9;padding:16px 40px;text-align:center;">
              <p style="margin:0;font-size:11px;color:#aaa;">
                © 2026 VinTravel Admin Notification
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
""".formatted(c, t, rn, rp, re, ae, pid);
    }
}
