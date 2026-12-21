package com.vintravel.modules.bookings.payment;

import com.vintravel.common.api.ApiException;
import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.PaymentEntity;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Chuyển khoản thủ công dựa trên tài khoản thụ hưởng đã cấu hình.
 */
@Slf4j
@Component
public class BankTransferProvider implements PaymentProvider {

    @Value("${payment.bank.bank-name:VIETCOMBANK}")
    private String bankName;

    @Value("${payment.bank.account-number:0123456789}")
    private String accountNumber;

    @Value("${payment.bank.account-holder:CONG TY TNHH VINTRAVEL}")
    private String accountHolder;

    @Value("${payment.bank.bin:970436}")
    private String bin;

    @Override
    public String name() { return "bank_manual"; }

    @Override
    public ProviderCreateResult createPayment(OrderEntity order, PaymentEntity payment) {
        if (bankName.isBlank() || !accountNumber.matches("[0-9]{4,30}") || accountHolder.isBlank()) {
            throw ApiException.serviceUnavailable("BANK_NOT_CONFIGURED",
                "Chưa cấu hình tài khoản nhận chuyển khoản. Vui lòng chọn phương thức khác.");
        }
        String content = order.getOrderCode();
        String qr = bin.matches("[0-9]{6}") ? UriComponentsBuilder
            .fromUriString("https://img.vietqr.io/image/" + bin + "-" + accountNumber + "-compact2.png")
            .queryParam("amount", "{amount}").queryParam("addInfo", "{content}").queryParam("accountName", "{holder}")
            .encode().buildAndExpand(payment.getAmount(), content, accountHolder).toUriString() : null;
        return new ProviderCreateResult(
                qr, null, null,
                bankName, accountNumber, accountHolder,
                content,
                null,        // deeplink
                null         // rawResponseJson
        );
    }
}
