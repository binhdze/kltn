package com.vintravel.modules.auth;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Cleanup pending email registrations đã hết hạn.
 * Mỗi 30 phút xóa các pending có otp_expires_at < now - 24h (cho phép user
 * request lại OTP khi pending cũ vẫn còn "mềm" trong ngày).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PendingRegistrationCleanupJob {

    private final PendingRegistrationRepository repo;

    @Scheduled(fixedDelayString = "PT30M", initialDelayString = "PT5M")
    @Transactional
    public void purge() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(24);
        int deleted = repo.deleteAllExpiredBefore(cutoff);
        if (deleted > 0) {
            log.info("[PendingRegistrationCleanup] removed {} expired rows (cutoff={})", deleted, cutoff);
        }
    }
}
