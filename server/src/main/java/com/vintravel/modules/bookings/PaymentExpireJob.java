package com.vintravel.modules.bookings;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentExpireJob {

    private final PaymentService paymentService;
    private final BookingHoldService holds;

    /**
     * Cron: mỗi phút (giây 0).
     * Nếu muốn thưa hơn: 0 0/5 * * * * (5 phút/lần)
     */
    @Scheduled(cron = "0 * * * * *")
    public void expirePendingPayments() {
        try {
            int released = holds.expireBatch();
            if (released > 0) log.info("Released {} expired booking holds", released);
        } catch (Exception e) {
            log.error("Unable to release expired booking holds", e);
        }
        try {
            int n = paymentService.expirePending();
            if (n > 0) {
                log.info("[PaymentExpireJob] expired {} pending payments", n);
            }
        } catch (Exception e) {
            log.error("[PaymentExpireJob] error", e);
        }
    }
}
