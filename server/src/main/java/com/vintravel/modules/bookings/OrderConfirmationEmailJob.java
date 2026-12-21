package com.vintravel.modules.bookings;

import com.vintravel.common.mail.EmailService;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.concurrent.atomic.AtomicBoolean;

@Component
@RequiredArgsConstructor
@Slf4j
class OrderConfirmationEmailJob {
    private final OrderConfirmationQueue queue;
    private final OrderRepository orders;
    private final OrderCheckInService checkIns;
    private final ServiceRepository services;
    private final PartnerRepository partners;
    private final UserRepository users;
    private final EmailService mail;
    private final AtomicBoolean delivering = new AtomicBoolean();

    @Value("${booking.confirmation-email.enabled:true}")
    private boolean enabled;

    @Async
    @Scheduled(fixedDelayString = "${booking.confirmation-email.poll-ms:15000}", initialDelay = 10000)
    public void deliverPending() {
        if (!enabled || !delivering.compareAndSet(false, true)) return;
        try {
            for (Long id : queue.due()) {
                if (queue.claim(id)) deliver(id);
            }
        } finally {
            delivering.set(false);
        }
    }

    void deliver(Long id) {
        try {
            OrderEntity order = orders.findById(id).orElse(null);
            if (order == null || !OrderCheckInService.bookingConfirmed(order)
                || order.getPaymentStatus() == OrderEntity.PaymentStatus.refunded) {
                queue.stop(id);
                return;
            }
            LocalDate end = OrderCheckInService.windowEnd(order);
            if (end != null && !end.isAfter(LocalDate.now(OrderCheckInService.SERVICE_ZONE))) {
                queue.stop(id);
                return;
            }
            String email = validAddress(order.getGuestEmail());
            if (email == null && order.getUserId() != null) {
                email = users.findById(order.getUserId()).map(User::getEmail).map(this::validAddress).orElse(null);
            }
            if (email == null) {
                queue.stop(id);
                return;
            }
            String code = checkIns.issueEmailCode(id);
            var service = order.getServiceId() == null ? null : services.findById(order.getServiceId()).orElse(null);
            var partner = order.getPartnerId() == null ? null : partners.findById(order.getPartnerId()).orElse(null);
            var document = BookingConfirmationDocument.render(order, service, partner, code);
            String filename = "VinTravel-" + order.getOrderCode().replaceAll("[^a-zA-Z0-9-]", "") + "-check-in.pdf";
            mail.sendBookingConfirmation(email, document.subject(), document.plain(), document.html(),
                document.qr(), document.pdf(), filename);
            queue.delivered(id);
        } catch (Exception error) {
            log.warn("Booking confirmation delivery failed for order {} ({})", id, error.getClass().getSimpleName());
            queue.retry(id);
        }
    }

    private String validAddress(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            InternetAddress address = new InternetAddress(value.trim(), true);
            address.validate();
            return address.getAddress();
        } catch (AddressException error) {
            return null;
        }
    }
}
