package com.vintravel.modules.bookings;

import com.google.zxing.BinaryBitmap;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
import com.vintravel.common.api.ApiException;
import com.vintravel.common.mail.EmailService;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.users.UserRepository;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import javax.imageio.ImageIO;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;
import java.util.Properties;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class OrderConfirmationEmailTest {
    @Test
    void sendsVietnameseConfirmationWithInlineQrAndPdfAttachment() throws Exception {
        var queue = mock(OrderConfirmationQueue.class);
        var orders = mock(OrderRepository.class);
        var checkIns = mock(OrderCheckInService.class);
        var services = mock(ServiceRepository.class);
        var partners = mock(PartnerRepository.class);
        var mail = mock(JavaMailSender.class);
        var email = new EmailService(mail);
        ReflectionTestUtils.setField(email, "fromAddress", "booking@example.test");
        ReflectionTestUtils.setField(email, "fromName", "VinTravel");
        MimeMessage message = new MimeMessage(Session.getInstance(new Properties()));
        when(mail.createMimeMessage()).thenReturn(message);
        doAnswer(call -> {
            ((MimeMessage) call.getArgument(0)).saveChanges();
            return null;
        }).when(mail).send(any(MimeMessage.class));
        var booking = order(LocalDate.now(OrderCheckInService.SERVICE_ZONE).plusDays(2));
        var train = new ServiceEntity();
        train.setOriginStation("Ga Hà Nội");
        train.setDestinationStation("Ga Đà Nẵng");
        train.setDepartureTime(LocalTime.of(9, 15));
        train.setPickupInfo("Đến quầy hướng dẫn trước giờ khởi hành.");
        String code = "VT-abcdefghijklmnopqrstuv";
        when(orders.findById(10L)).thenReturn(Optional.of(booking));
        when(services.findById(2L)).thenReturn(Optional.of(train));
        when(checkIns.issueEmailCode(10L)).thenReturn(code);

        new OrderConfirmationEmailJob(queue, orders, checkIns, services, partners, mock(UserRepository.class), email).deliver(10L);

        verify(mail).send(message);
        verify(queue).delivered(10L);
        assertThat(message.getAllRecipients()[0].toString()).isEqualTo("guest@example.test");
        assertThat(message.getSubject()).contains("VT-DEMO", "đã được xác nhận");
        MimeMultipart parts = (MimeMultipart) message.getContent();
        MimeMultipart related = (MimeMultipart) parts.getBodyPart(0).getContent();
        MimeMultipart alternatives = (MimeMultipart) related.getBodyPart(0).getContent();
        assertThat(alternatives.getBodyPart(1).getContent().toString()).contains("cid:vintravel-checkin", "Ga Hà Nội");
        var image = ImageIO.read(related.getBodyPart(1).getInputStream());
        int w = image.getWidth(), h = image.getHeight();
        var qr = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(w, h, image.getRGB(0, 0, w, h, null, 0, w))));
        assertThat(new QRCodeReader().decode(qr).getText()).isEqualTo(code);
        assertThat(parts.getBodyPart(1).getFileName()).isEqualTo("VinTravel-VT-DEMO-check-in.pdf");
        byte[] attachment = parts.getBodyPart(1).getInputStream().readAllBytes();
        try (var pdf = Loader.loadPDF(attachment)) {
            assertThat(new PDFTextStripper().getText(pdf)).contains("Phiếu đặt chỗ và check-in", "Giường nằm VIP",
                "Ga Hà Nội", "09:15", "Đã thanh toán", "672.000", code);
            String png = System.getProperty("booking.confirmation.test.png");
            if (png != null) ImageIO.write(new org.apache.pdfbox.rendering.PDFRenderer(pdf).renderImageWithDPI(0, 115), "png", new File(png));
        }
    }

    @Test
    void emailedQrSurvivesDynamicQrAndCanOnlyBeRedeemedOnce() {
        var orders = mock(OrderRepository.class);
        var checkIns = mock(OrderCheckInRepository.class);
        var partners = mock(PartnerRepository.class);
        var service = new OrderCheckInService(orders, checkIns, partners);
        ReflectionTestUtils.setField(service, "emailKey", "example-unit-test-secret");
        var booking = order(LocalDate.now(OrderCheckInService.SERVICE_ZONE));
        var state = new AtomicReference<OrderCheckIn>();
        when(orders.findByPublicIdForUpdate("demo-uuid")).thenReturn(Optional.of(booking));
        when(orders.findByIdForUpdate(10L)).thenReturn(Optional.of(booking));
        when(checkIns.findById(10L)).thenAnswer(call -> Optional.ofNullable(state.get()));
        when(checkIns.save(any())).thenAnswer(call -> {
            OrderCheckIn record = call.getArgument(0);
            state.set(record);
            return record;
        });

        String emailCode = service.issueEmailCode(10L);
        when(checkIns.findOrderIdByEmailDigest(state.get().getEmailTokenDigest())).thenReturn(Optional.of(10L));
        Partner partner = new Partner();
        partner.setId(5L);
        when(partners.findByUserId(50L)).thenReturn(Optional.of(partner));
        Partner otherPartner = new Partner();
        otherPartner.setId(6L);
        when(partners.findByUserId(60L)).thenReturn(Optional.of(otherPartner));
        try (var current = mockStatic(CurrentUser.class)) {
            current.when(CurrentUser::id).thenReturn(20L);
            assertThat(service.issue("demo-uuid").code()).isNotEqualTo(emailCode);
            current.when(CurrentUser::id).thenReturn(60L);
            assertThatThrownBy(() -> service.redeem(emailCode)).isInstanceOf(ApiException.class);
            current.when(CurrentUser::id).thenReturn(50L);
            booking.setPaymentStatus(OrderEntity.PaymentStatus.pending);
            assertThatThrownBy(() -> service.redeem(emailCode)).isInstanceOf(ApiException.class);
            booking.setPaymentStatus(OrderEntity.PaymentStatus.paid);
            booking.setServiceDate(booking.getServiceDate().plusDays(1));
            assertThatThrownBy(() -> service.redeem(emailCode)).isInstanceOf(ApiException.class);
            booking.setServiceDate(LocalDate.now(OrderCheckInService.SERVICE_ZONE));
            assertThat(service.redeem(emailCode).alreadyCheckedIn()).isFalse();
            assertThat(service.redeem(emailCode).alreadyCheckedIn()).isTrue();
        }
    }

    private static OrderEntity order(LocalDate date) {
        var booking = new OrderEntity();
        booking.setId(10L);
        booking.setPublicId("demo-uuid");
        booking.setOrderCode("VT-DEMO");
        booking.setPartnerId(5L);
        booking.setUserId(20L);
        booking.setServiceId(2L);
        booking.setServiceName("Tàu SE7 từ Hà Nội đi Đà Nẵng");
        booking.setServiceDate(date);
        booking.setGuestName("Nguyễn Văn An");
        booking.setGuestEmail("guest@example.test");
        booking.setGuestsCount(1);
        booking.setCabinClass("Giường nằm VIP");
        booking.setTotalPrice(672_000L);
        booking.setStatus(OrderEntity.Status.confirmed);
        booking.setPaymentStatus(OrderEntity.PaymentStatus.paid);
        return booking;
    }
}
