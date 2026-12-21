package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.partners.PartnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.Objects;

@RestController
@RequiredArgsConstructor
class OrderDocumentController {
    private final OrderRepository orders;
    private final ServiceRepository services;
    private final PartnerRepository partners;
    private final OrderCheckInService checkIns;

    @GetMapping(value = "/orders/{orderId}/confirmation.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    ResponseEntity<byte[]> download(@PathVariable String orderId) throws IOException {
        var order = orders.findByPublicId(orderId)
            .filter(candidate -> Objects.equals(candidate.getUserId(), CurrentUser.id()))
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn."));
        var service = services.findById(order.getServiceId()).orElse(null);
        var partner = partners.findById(order.getPartnerId()).orElse(null);
        String code = order.getPaymentStatus() == OrderEntity.PaymentStatus.paid
            ? checkIns.issueEmailCode(order.getId()) : null;
        String filename = "VinTravel-" + order.getOrderCode().replaceAll("[^a-zA-Z0-9-]", "") + ".pdf";

        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .cacheControl(CacheControl.noStore())
            .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename).build().toString())
            .body(BookingConfirmationDocument.renderPdf(order, service, partner, code));
    }
}
