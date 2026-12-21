package com.vintravel.modules.bookings;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.qrcode.QRCodeWriter;
import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.partners.PartnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class OrderCheckInService {
    static final ZoneId SERVICE_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final SecureRandom RANDOM = new SecureRandom();
    private final OrderRepository orders;
    private final OrderCheckInRepository checkIns;
    private final PartnerRepository partners;
    @Value("${booking.confirmation-email.check-in-key:${jwt.access-secret}}")
    private String emailKey;

    @Transactional
    public Pass issue(String publicId) {
        OrderEntity order = orders.findByPublicIdForUpdate(publicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn."));
        if (!Objects.equals(order.getUserId(), CurrentUser.id())) {
            throw ApiException.forbidden("NOT_ORDER_OWNER", "Bạn chỉ được mở mã cho đơn của mình.");
        }
        OrderCheckIn record = checkIns.findById(order.getId()).orElseGet(OrderCheckIn::new);
        if (record.getCheckedInAt() != null) return new Pass(null, null, null, record.getCheckedInAt());
        validateOrder(order);
        byte[] random = new byte[16];
        RANDOM.nextBytes(random);
        String code = "VT-" + Base64.getUrlEncoder().withoutPadding().encodeToString(random);
        Instant expires = Instant.now().truncatedTo(ChronoUnit.MICROS).plusSeconds(600);
        record.setOrderId(order.getId());
        record.setTokenDigest(digest(code));
        record.setExpiresAt(expires);
        checkIns.save(record);
        return new Pass(code, "data:image/png;base64," + Base64.getEncoder().encodeToString(qrPng(code)), expires, null);
    }

    @Transactional
    public String issueEmailCode(Long orderId) {
        OrderEntity order = orders.findByIdForUpdate(orderId).orElseThrow(OrderCheckInService::invalidCode);
        LocalDate end = windowEnd(order);
        if (!bookingConfirmed(order) || end == null || !end.isAfter(LocalDate.now(SERVICE_ZONE))) return null;
        OrderCheckIn record = checkIns.findById(orderId).orElseGet(OrderCheckIn::new);
        if (record.getCheckedInAt() != null) return null;
        String code = emailCode(order.getPublicId());
        record.setOrderId(orderId);
        record.setEmailTokenDigest(digest(code));
        checkIns.save(record);
        return code;
    }

    private String emailCode(String publicId) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(emailKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] signed = mac.doFinal(("vintravel-email-check-in:v1:" + publicId).getBytes(StandardCharsets.UTF_8));
            return "VT-" + Base64.getUrlEncoder().withoutPadding().encodeToString(Arrays.copyOf(signed, 16));
        } catch (java.security.GeneralSecurityException error) {
            throw new IllegalStateException("Unable to sign check-in pass", error);
        }
    }

    @Transactional
    public Result redeem(String entered) {
        String code = entered == null ? "" : entered.trim();
        if (!code.matches("VT-[A-Za-z0-9_-]{22}")) throw invalidCode();
        Long partnerId = partners.findByUserId(CurrentUser.id()).map(partner -> partner.getId())
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Chức năng này dành cho đối tác."));
        String token = digest(code);
        Long orderId = checkIns.findOrderIdByDigest(token)
            .or(() -> checkIns.findOrderIdByEmailDigest(token)).orElseThrow(OrderCheckInService::invalidCode);
        OrderEntity order = orders.findByIdForUpdate(orderId).orElseThrow(OrderCheckInService::invalidCode);
        if (!Objects.equals(order.getPartnerId(), partnerId)) throw invalidCode();
        OrderCheckIn record = checkIns.findById(orderId).orElseThrow(OrderCheckInService::invalidCode);
        boolean emailCode = token.equals(record.getEmailTokenDigest());
        if (!emailCode && !token.equals(record.getTokenDigest())) throw invalidCode();
        if (record.getCheckedInAt() != null) return result(order, record, true);

        validateOrder(order);
        Instant now = Instant.now().truncatedTo(ChronoUnit.MICROS);
        if (!emailCode && (record.getExpiresAt() == null || !record.getExpiresAt().isAfter(now))) {
            throw ApiException.badRequest("CHECKIN_EXPIRED", "Mã đã hết hạn. Khách cần mở mã mới.");
        }
        record.setCheckedInAt(now);
        checkIns.save(record);
        return result(order, record, false);
    }

    private static void validateOrder(OrderEntity order) {
        if (order.getPaymentStatus() != OrderEntity.PaymentStatus.paid || !bookingConfirmed(order)) {
            throw ApiException.badRequest("CHECKIN_NOT_READY", "Chỉ check-in cho đơn đã thanh toán và được xác nhận.");
        }
        LocalDate today = LocalDate.now(SERVICE_ZONE);
        LocalDate start = windowStart(order);
        LocalDate end = windowEnd(order);
        boolean inWindow = start != null && end != null && !today.isBefore(start) && today.isBefore(end);
        if (!inWindow) throw ApiException.badRequest("CHECKIN_WRONG_DAY", "Mã check-in mở trong ngày sử dụng dịch vụ hoặc trong kỳ lưu trú.");
    }

    static boolean bookingConfirmed(OrderEntity order) {
        return order.getStatus() == OrderEntity.Status.confirmed || order.getStatus() == OrderEntity.Status.upcoming;
    }

    static LocalDate windowStart(OrderEntity order) {
        return order.getCheckIn() != null ? order.getCheckIn() : order.getServiceDate();
    }

    static LocalDate windowEnd(OrderEntity order) {
        if (order.getCheckIn() != null) return order.getCheckOut();
        return order.getServiceDate() == null ? null : order.getServiceDate().plusDays(1);
    }

    private static Result result(OrderEntity order, OrderCheckIn checkIn, boolean repeated) {
        return new Result(order.getPublicId(), order.getOrderCode(), order.getServiceName(), checkIn.getCheckedInAt(), repeated);
    }

    private static ApiException invalidCode() {
        return ApiException.badRequest("INVALID_CHECKIN_CODE", "Mã check-in không hợp lệ cho đối tác này.");
    }

    private static String digest(String code) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(code.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException(error);
        }
    }

    static byte[] qrPng(String code) {
        try {
            var matrix = new QRCodeWriter().encode(code, BarcodeFormat.QR_CODE, 256, 256);
            var image = new BufferedImage(matrix.getWidth(), matrix.getHeight(), BufferedImage.TYPE_BYTE_BINARY);
            for (int y = 0; y < matrix.getHeight(); y++) {
                for (int x = 0; x < matrix.getWidth(); x++) image.setRGB(x, y, matrix.get(x, y) ? 0xff000000 : 0xffffffff);
            }
            var output = new ByteArrayOutputStream();
            ImageIO.write(image, "png", output);
            return output.toByteArray();
        } catch (Exception error) {
            throw new IllegalStateException("Unable to encode check-in QR", error);
        }
    }

    public record Pass(String code, String qrImage, Instant expiresAt, Instant checkedInAt) {}
    public record Result(String orderId, String orderCode, String serviceName, Instant checkedInAt, boolean alreadyCheckedIn) {}
}
