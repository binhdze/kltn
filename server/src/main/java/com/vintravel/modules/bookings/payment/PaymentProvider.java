package com.vintravel.modules.bookings.payment;

import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.PaymentEntity;

/**
 * Interface cho các payment provider.
 */
public interface PaymentProvider {

    String name();

    ProviderCreateResult createPayment(OrderEntity order, PaymentEntity payment);

    default ProviderCreateResult createPayment(OrderEntity order, PaymentEntity payment, String clientIp) {
        return createPayment(order, payment);
    }
}
