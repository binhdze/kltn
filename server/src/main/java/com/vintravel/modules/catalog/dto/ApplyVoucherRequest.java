package com.vintravel.modules.catalog.dto;

/**
 * Request cho POST /vouchers/apply và /vouchers/validate.
 *
 * Lưu ý: FE gửi subtotal để validate min_order. BE SẼ TÍNH LẠI subtotal từ DB
 * nếu cần (qua servicePublicId/quantity). Nhưng với tour/activity/transport
 * pricing phức tạp (adult+child), FE được phép gửi subtotal (đã được BE
 * safeguard tại OrderService.create).
 *
 * - servicePublicId: optional — để BE check voucher có áp dụng cho dịch vụ
 * - subtotal: FE-submitted — để BE check minOrderValue
 */
public record ApplyVoucherRequest(
        String code,
        String servicePublicId,
        Long   subtotal,
        Integer quantity
) {}
