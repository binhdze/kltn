package com.vintravel.modules.catalog.dto;

import com.vintravel.modules.catalog.Voucher;

import java.time.LocalDate;

/**
 * Response cho POST /vouchers/apply và /vouchers/validate.
 *
 * Format:
 * - valid=true  → có đầy đủ discountAmount, subtotal, finalAmount
 * - valid=false → discountAmount=0, message lý do
 */
public record VoucherValidationResponse(
        boolean valid,
        String  code,
        String  discountType,
        Long    discountValue,
        Long    minOrderValue,
        Long    maxDiscount,
        Integer quantity,
        Integer used,
        Integer usageLimitPerUser,
        LocalDate validFrom,
        LocalDate validTo,
        String  status,
        Long    discountAmount,
        Long    subtotal,
        Long    finalAmount,
        String  message
) {

    public static VoucherValidationResponse valid(String code, Voucher v,
                                                  long discountAmount, long subtotal, long finalAmount) {
        return new VoucherValidationResponse(
            true,
            code,
            v.getDiscountType() != null ? v.getDiscountType().name() : null,
            v.getDiscountValue(),
            v.getMinOrderValue(),
            v.getMaxDiscount(),
            v.getQuantity(),
            v.getUsed(),
            v.getQuantity(), // usage_limit_per_user fallback = total quantity
            v.getValidFrom(),
            v.getValidTo(),
            v.getStatus() != null ? v.getStatus().name() : null,
            discountAmount,
            subtotal,
            finalAmount,
            "Áp dụng mã giảm giá thành công"
        );
    }

    public static VoucherValidationResponse invalid(String code, String codeEnum,
                                                     String message, Voucher v,
                                                     long subtotal, long finalAmount) {
        return new VoucherValidationResponse(
            false,
            code,
            v != null && v.getDiscountType() != null ? v.getDiscountType().name() : null,
            v != null ? v.getDiscountValue() : null,
            v != null ? v.getMinOrderValue() : null,
            v != null ? v.getMaxDiscount() : null,
            v != null ? v.getQuantity() : null,
            v != null ? v.getUsed() : null,
            v != null ? v.getQuantity() : null,
            v != null ? v.getValidFrom() : null,
            v != null ? v.getValidTo() : null,
            v != null && v.getStatus() != null ? v.getStatus().name() : null,
            0L,
            subtotal,
            finalAmount,
            message
        );
    }
}
