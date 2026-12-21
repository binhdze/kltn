package com.vintravel.modules.bookings;

import com.vintravel.modules.notifications.NotificationEntity;
import com.vintravel.modules.notifications.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class BookingHoldService {
    static final String EXPIRED_REASON = "Đơn tự hủy do quá thời gian giữ chỗ";

    private final OrderRepository orders;
    private final NotificationService notifications;

    @Transactional
    public int expireBatch() {
        LocalDateTime now = LocalDateTime.now();
        int count = 0;
        for (Long id : orders.findExpiredHoldIds(now.minusMinutes(BookingHold.MINUTES), PageRequest.of(0, 150))) {
            OrderEntity order = orders.findByIdForUpdate(id).orElse(null);
            if (order == null || !BookingHold.hasExpired(order, now)) continue;
            cancelExpired(order, now);
            notifications.create(order.getUserId(), NotificationEntity.RecipientRole.user,
                "booking_hold_expired", "Đơn đặt chỗ đã hết hạn",
                "Thời gian giữ chỗ của đơn " + order.getOrderCode() + " đã hết. Bạn có thể đặt lại nếu dịch vụ còn chỗ.",
                "/orders/" + order.getPublicId());
            count++;
        }
        return count;
    }

    static void cancelExpired(OrderEntity order, LocalDateTime now) {
        order.setStatus(OrderEntity.Status.cancelled);
        order.setPaymentStatus(OrderEntity.PaymentStatus.failed);
        order.setCancelledAt(now);
        order.setCancelReason(EXPIRED_REASON);
    }
}
