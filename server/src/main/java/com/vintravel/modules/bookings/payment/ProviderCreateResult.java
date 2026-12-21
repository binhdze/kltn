package com.vintravel.modules.bookings.payment;

/**
 * Result của việc gọi provider để tạo payment.
 *
 * Tất cả field đều nullable — provider stub sẽ trả null cho field chưa implement.
 * FE sẽ render fallback dựa trên field nào có giá trị.
 *
 * Field mapping:
 *   - qrCodeUrl      → ảnh QR (data:image base64 hoặc https URL)
 *   - checkoutUrl    → URL redirect tới gateway (MoMo/PayOS deeplink)
 *   - providerTxnId  → ID từ phía provider
 *   - bankName       → cho BankTransfer manual
 *   - bankAccount    → số tài khoản
 *   - bankHolder     → tên chủ tài khoản
 *   - transferContent → nội dung CK (thường = orderCode)
 *   - deeplink       → mobile deeplink cho MoMo/PayOS app
 *   - rawResponseJson → raw JSON response từ provider, để debug
 */
public record ProviderCreateResult(
    String qrCodeUrl,
    String checkoutUrl,
    String providerTxnId,
    String bankName,
    String bankAccount,
    String bankHolder,
    String transferContent,
    String deeplink,
    String rawResponseJson
) {
    public String providerName() { return null; } // default; providers override via name()
}
