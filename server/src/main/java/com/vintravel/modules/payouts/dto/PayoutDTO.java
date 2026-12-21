package com.vintravel.modules.payouts.dto;

import com.vintravel.modules.payouts.PayoutRequestEntity;

import java.time.LocalDateTime;

public record PayoutDTO(
    Long id,
    String publicId,
    Long partnerId,
    String partnerPublicId,
    String partnerName,
    String partnerEmail,
    String partnerCompanyName,
    Long amount,
    String method,
    String bankName,
    String accountNumber,
    String accountHolder,
    String note,
    String status,
    String transactionId,
    String adminNote,
    Long processedBy,
    LocalDateTime processedAt,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public static PayoutDTO from(PayoutRequestEntity p) {
        return new PayoutDTO(
            p.getId(),
            p.getPublicId(),
            p.getPartnerId(),
            null,                  // partnerPublicId
            p.getPartnerName(),
            p.getPartnerEmail(),
            null,                  // partnerCompanyName — from partner join
            p.getAmount(),
            p.getMethod(),
            p.getBankName(),
            p.getAccountNumber(),
            p.getAccountHolder(),
            p.getNote(),
            p.getStatus() != null ? p.getStatus().name() : null,
            p.getTransactionId(),
            p.getAdminNote(),
            p.getProcessedBy(),
            p.getProcessedAt(),
            p.getCreatedAt(),
            p.getUpdatedAt()
        );
    }

    public PayoutDTO withPartner(String publicId, String name, String email, String companyName) {
        return new PayoutDTO(
            this.id, this.publicId, this.partnerId, publicId,
            name != null ? name : this.partnerName,
            email != null ? email : this.partnerEmail,
            companyName != null ? companyName : this.partnerCompanyName,
            this.amount, this.method, this.bankName, this.accountNumber,
            this.accountHolder, this.note, this.status, this.transactionId,
            this.adminNote, this.processedBy, this.processedAt,
            this.createdAt, this.updatedAt
        );
    }
}
