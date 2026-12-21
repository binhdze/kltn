package com.vintravel.modules.bookings.dto;

import com.vintravel.modules.bookings.PaymentEntity;

import java.time.LocalDateTime;
import java.util.List;

/**
 * PaymentDTO — stub. Sẽ được implement đầy đủ sau.
 */
public record PaymentDTO(
        Long id,
        String transactionId,
        String orderPublicId,
        String orderCode,
        String method,
        String provider,
        String providerTxnId,
        Long amount,
        String currency,
        String status,
        Integer attemptNo,
        String qrCodeUrl,
        String checkoutUrl,
        String bankName,
        String bankAccount,
        String bankHolder,
        String transferContent,
        String rawResponseJson,
        LocalDateTime expiredAt,
        LocalDateTime paidAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<PaymentTransactionDTO> transactions
) {
    public static PaymentDTO from(PaymentEntity p, String orderPublicId, String orderCode,
                                   List<PaymentTransactionDTO> txns) {
        return new PaymentDTO(
                p.getId(),
                p.getTransactionId(),
                orderPublicId,
                orderCode,
                p.getMethod(),
                p.getProvider(),
                p.getProviderTxnId(),
                p.getAmount(),
                p.getCurrency(),
                p.getStatus() != null ? p.getStatus().name() : null,
                p.getAttemptNo(),
                p.getQrCodeUrl(),
                p.getCheckoutUrl(),
                p.getBankName(),
                p.getBankAccount(),
                p.getBankHolder(),
                p.getTransferContent(),
                p.getRawResponseJson(),
                p.getExpiredAt(),
                p.getPaidAt(),
                p.getCreatedAt(),
                p.getUpdatedAt(),
                txns
        );
    }

    public record PaymentTransactionDTO(
            Long id,
            String provider,
            String providerTxnId,
            Long amount,
            String status,
            String rawPayload,
            LocalDateTime processedAt
    ) {}
}
