package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.dto.OrderDTO;
import com.vintravel.modules.catalog.*;
import com.vintravel.modules.catalog.dto.ApplyVoucherRequest;
import com.vintravel.modules.catalog.dto.VoucherValidationResponse;
import com.vintravel.modules.payouts.SettlementService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class OrderController {

    private final OrderService service;
    private final OrderRepository orderRepo;
    private final ServiceRepository serviceRepo;
    private final HotelRoomRepository roomRepo;
    private final RoomCalendarService calendar;
    private final VoucherRepository voucherRepo;
    private final VoucherService voucherService;
    private final SettlementService settlementService;
    private final com.vintravel.modules.users.UserRepository userRepo;

    // ============ User ============
    @PostMapping("/orders")
    public OrderEntity create(@RequestBody OrderService.CreateOrderRequest body) {
        return service.create(body);
    }

    @GetMapping("/orders/me")
    public List<OrderDTO> myOrders() {
        return service.myOrders();
    }

    @GetMapping("/orders/{publicId}")
    public OrderDTO get(@PathVariable String publicId) {
        return service.getDetailByPublicId(publicId);
    }

    /**
     * Lịch số phòng còn lại theo từng đêm. Ngày trả phòng không chiếm tồn.
     * Endpoint public để khách xem lịch trước khi đăng nhập/checkout.
     */
    @GetMapping("/services/{servicePublicId}/rooms/{roomId}/availability")
    public Map<String, Object> roomAvailability(
            @PathVariable String servicePublicId,
            @PathVariable Long roomId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        ServiceEntity serviceEntity = serviceRepo.findByPublicId(servicePublicId)
            .filter(s -> s.getStatus() == ServiceEntity.Status.active)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        HotelRoom room = roomRepo.findById(roomId)
            .orElseThrow(() -> ApiException.notFound("ROOM_NOT_FOUND", "Không tìm thấy phòng"));
        if (!room.getServiceId().equals(serviceEntity.getId())) {
            throw ApiException.badRequest("ROOM_NOT_BELONG", "Phòng không thuộc dịch vụ này");
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("servicePublicId", servicePublicId);
        response.put("roomId", roomId);
        response.put("roomType", room.getRoomType());
        response.put("capacity", room.getAvailable());
        response.put("days", calendar.nights(room, from, to).stream().map(night ->
            Map.of("date", night.date(), "capacity", night.capacity(), "reserved", night.reserved(),
                "remaining", night.remaining(), "nightlyPrice", night.nightlyPrice())).toList());
        return response;
    }

    @PostMapping("/orders/{publicId}/cancel")
    public OrderEntity cancel(@PathVariable String publicId,
                              @RequestBody(required = false) Map<String, String> body) {
        return service.cancel(publicId, body == null ? null : body.get("reason"));
    }

    /**
     * User bấm "Tôi đã thanh toán" — chỉ chuyển sang SUBMITTED, idempotent.
     */
    @PostMapping("/orders/{publicId}/payment-submitted")
    public OrderEntity paymentSubmitted(@PathVariable String publicId) {
        return service.submitPayment(publicId);
    }

    // ============ Checkout Preview ============

    /**
     * Preview checkout — BE tính lại giá dựa trên DB + voucher validation.
     * FE chỉ render kết quả, KHÔNG tự quyết định giá.
     *
     * Hỗ trợ 2 shape request body:
     *
     *   1. Single-item (Book Now flow):
     *      {
     *        servicePublicId, roomId?, quantity?, voucherCode?,
     *        checkIn?, checkOut?, serviceDate?
     *      }
     *
     *   2. Cart flow (multiple items, sum total):
     *      {
     *        items: [
     *          { servicePublicId, roomId?, quantity, serviceDate?, checkIn?, checkOut? },
     *          ...
     *        ],
     *        voucherCode?
     *      }
     *
     * Response (single):
     *   { service, room?, quantity, unitPrice, subtotal, discountAmount, totalPrice, voucher?, finalAmount }
     *
     * Response (cart):
     *   { items: [...], subtotal, discountAmount, totalPrice, finalAmount, voucher? }
     */
    @PostMapping("/checkout/preview")
    public Map<String, Object> preview(@RequestBody Map<String, Object> body) {
        // ===================== CART SHAPE =====================
        Object itemsRaw = body.get("items");
        if (itemsRaw instanceof List<?> rawList && !rawList.isEmpty()) {
            return previewCart(rawList, pickString(body, "voucherCode", "voucher_code"));
        }
        // ===================== SINGLE-ITEM SHAPE =====================
        return previewSingle(body);
    }

    @GetMapping("/services/{servicePublicId}/flight-fares")
    public List<TicketFare.Option> flightFares(@PathVariable String servicePublicId) {
        ServiceEntity flight = serviceRepo.findByPublicId(servicePublicId)
            .filter(item -> item.getType() == ServiceEntity.ServiceType.flight && item.getStatus() == ServiceEntity.Status.active)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy chuyến bay"));
        return TicketFare.flightOptions(flight);
    }

    @GetMapping("/services/{servicePublicId}/train-fares")
    public List<TicketFare.Option> trainFares(@PathVariable String servicePublicId) {
        ServiceEntity train = serviceRepo.findByPublicId(servicePublicId)
            .filter(item -> item.getType() == ServiceEntity.ServiceType.train && item.getStatus() == ServiceEntity.Status.active)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy chuyến tàu"));
        return TicketFare.transportOptions(train);
    }
    /**
     * Cart preview — duyệt từng item, lookup giá từ DB, cộng subtotal,
     * áp voucher 1 lần trên tổng (voucher apply là cho cả order).
     */
    @SuppressWarnings("unchecked")
    private Map<String, Object> previewCart(List<?> rawItems, Object voucherCodeRaw) {
        java.util.LinkedHashMap<String, Object> resp = new java.util.LinkedHashMap<>();
        java.util.List<Map<String, Object>> items = new java.util.ArrayList<>();
        long subtotal = 0L;

        for (Object obj : rawItems) {
            if (!(obj instanceof Map)) continue;
            Map<String, Object> item = new LinkedHashMap<>((Map<String, Object>) obj);
            item.remove("voucherCode");
            item.remove("voucher_code");
            Map<String, Object> lineItem = previewSingle(item);
            try {
                subtotal = Math.addExact(subtotal, (long) lineItem.get("subtotal"));
            } catch (ArithmeticException error) {
                throw ApiException.badRequest("AMOUNT_TOO_LARGE", "Giá trị giỏ hàng vượt quá giới hạn");
            }
            lineItem.put("serviceDate", pickString(item, "serviceDate", "service_date"));
            lineItem.put("checkIn", pickString(item, "checkIn", "check_in"));
            lineItem.put("checkOut", pickString(item, "checkOut", "check_out"));
            items.add(lineItem);
        }

        long discountAmount = 0L;
        VoucherValidationResponse voucherInfo = null;
        String voucherCode = voucherCodeRaw != null ? voucherCodeRaw.toString().trim().toUpperCase() : null;
        if (voucherCode != null && !voucherCode.isBlank()) {
            // Voucher áp cho cart: chọn servicePublicId đầu tiên làm đại diện
            String firstServicePublicId = pickString((Map<String, Object>) rawItems.get(0), "servicePublicId", "service_public_id");
            voucherInfo = voucherService.apply(new ApplyVoucherRequest(
                voucherCode, firstServicePublicId, subtotal, 1));
            if (voucherInfo.valid()) {
                discountAmount = voucherInfo.discountAmount() != null ? voucherInfo.discountAmount() : 0L;
            } else {
                discountAmount = 0L;
            }
        }

        long totalPrice = Math.max(0L, subtotal - discountAmount);
        resp.put("items", items);
        resp.put("subtotal", subtotal);
        resp.put("discountAmount", discountAmount);
        resp.put("totalPrice", totalPrice);
        resp.put("finalAmount", totalPrice);
        resp.put("voucher", voucherInfo);
        return resp;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> previewSingle(Map<String, Object> body) {
        // FE có thể gửi camelCase (servicePublicId) hoặc snake_case (service_public_id)
        // do httpClient interceptor tự convert. Chấp nhận cả 2.
        String servicePublicId = pickString(body, "servicePublicId", "service_public_id");
        if (servicePublicId == null || servicePublicId.isBlank()) {
            throw ApiException.badRequest("MISSING_SERVICE", "Thiếu servicePublicId");
        }

        ServiceEntity svc = serviceRepo.findByPublicId(servicePublicId)
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (svc.getStatus() != ServiceEntity.Status.active) {
            throw ApiException.badRequest("SERVICE_INACTIVE", "Dịch vụ không khả dụng");
        }

        Long unitPrice = svc.getPrice();
        if (unitPrice == null || unitPrice < 0) {
            throw ApiException.badRequest("INVALID_PRICE", "Dịch vụ chưa có giá hợp lệ");
        }
        HotelRoom room = null;
        Object roomIdRaw = body.get("roomId") != null ? body.get("roomId") : body.get("room_id");
        if (roomIdRaw != null) {
            if (svc.getType() != ServiceEntity.ServiceType.hotel) {
                throw ApiException.badRequest("UNEXPECTED_ROOM", "Chỉ dịch vụ khách sạn mới có loại phòng");
            }
            Long roomId = roomIdRaw instanceof Number n ? n.longValue() : Long.parseLong(roomIdRaw.toString());
            room = roomRepo.findById(roomId)
                .orElseThrow(() -> ApiException.notFound("ROOM_NOT_FOUND", "Không tìm thấy phòng"));
            if (!room.getServiceId().equals(svc.getId())) {
                throw ApiException.badRequest("ROOM_NOT_BELONG", "Phòng không thuộc dịch vụ này");
            }
            unitPrice = room.getPrice();
        }
        if (svc.getType() == ServiceEntity.ServiceType.hotel && room == null) {
            throw ApiException.badRequest("ROOM_REQUIRED", "Vui lòng chọn loại phòng trước khi đặt khách sạn");
        }

        int quantity = 1;
        Object qtyRaw = body.get("quantity") != null ? body.get("quantity") : body.get("guests_count");
        if (qtyRaw instanceof Number n) quantity = n.intValue();
        if (quantity <= 0) quantity = 1;
        if (quantity > OrderService.MAX_QUANTITY_PER_ORDER) {
            throw ApiException.badRequest("QUANTITY_TOO_LARGE", "Mỗi đơn chỉ được đặt tối đa 100 suất/phòng");
        }
        LocalDate date = parseDate(body, "serviceDate", "service_date");
        if (date != null && date.isBefore(LocalDate.now())) {
            throw ApiException.badRequest("PAST_DATE", "Không thể đặt dịch vụ cho ngày đã qua");
        }
        TicketFare.Quote fare = null;
        if (TicketFare.isTransport(svc)) service.checkTransportAvailability(svc, date, quantity);
        if (TicketFare.appliesTo(svc)) {
            fare = TicketFare.quote(svc, pickString(body, "cabinClass", "cabin_class", "cabin"), quantity,
                pickInt(body, "adultsCount", "adults_count"), pickInt(body, "childrenCount", "children_count"));
            unitPrice = fare.adultPrice();
        }
        long subtotal;
        try {
            subtotal = fare != null ? fare.subtotal()
                : room == null ? Math.multiplyExact(unitPrice, (long) quantity) : quoteRoom(body, room, quantity);
        } catch (ArithmeticException error) {
            throw ApiException.badRequest("AMOUNT_TOO_LARGE", "Giá trị đơn hàng vượt quá giới hạn");
        }
        long discountAmount = 0L;
        long totalPrice = subtotal;

        VoucherValidationResponse voucherInfo = null;
        String voucherCode = pickString(body, "voucherCode", "voucher_code");
        if (voucherCode != null && !voucherCode.isBlank()) {
            voucherCode = voucherCode.trim().toUpperCase();
            voucherInfo = voucherService.apply(new ApplyVoucherRequest(
                voucherCode, servicePublicId, subtotal, quantity));
            // Luôn lấy discount từ BE — không tin FE gửi total/finalAmount
            if (voucherInfo.valid()) {
                discountAmount = voucherInfo.discountAmount() != null ? voucherInfo.discountAmount() : 0L;
            } else {
                discountAmount = 0L;
            }
        }

        totalPrice = Math.max(0L, subtotal - discountAmount);

        // Map.of has a limit of 10 entries — use HashMap for bigger payloads
        java.util.LinkedHashMap<String, Object> resp = new java.util.LinkedHashMap<>();
        Map<String, Object> serviceInfo = new java.util.LinkedHashMap<>();
        serviceInfo.put("publicId", svc.getPublicId());
        serviceInfo.put("name", svc.getName());
        serviceInfo.put("type", svc.getType().name());
        serviceInfo.put("image", firstImage(svc.getImagesJson()));
        serviceInfo.put("status", svc.getStatus().name());
        resp.put("service", serviceInfo);
        if (room != null) {
            resp.put("room", Map.of(
                "id", room.getId(),
                "type", room.getRoomType(),
                "maxGuests", room.getMaxGuests(),
                "price", room.getPrice()
            ));
        }
        resp.put("quantity", quantity);
        resp.put("unitPrice", unitPrice);
        if (fare != null) {
            resp.put("cabinClass", fare.cabinClass());
            resp.put("childUnitPrice", fare.childPrice());
        }
        resp.put("subtotal", subtotal);
        resp.put("discountAmount", discountAmount);
        resp.put("totalPrice", totalPrice);
        resp.put("finalAmount", totalPrice);
        resp.put("voucher", voucherInfo);
        return resp;
    }

    private String firstImage(String json) {
        if (json == null || json.isBlank()) return null;
        try {
            int idx = json.indexOf("\"", json.indexOf("["));
            int end = json.indexOf("\"", idx + 1);
            if (idx >= 0 && end > idx) return json.substring(idx + 1, end);
        } catch (Exception ignored) {}
        return null;
    }

    private long quoteRoom(Map<String, Object> body, HotelRoom room, int quantity) {
        LocalDate checkIn = parseDate(body, "checkIn", "check_in");
        LocalDate checkOut = parseDate(body, "checkOut", "check_out");
        if (checkIn == null || checkOut == null) {
            throw ApiException.badRequest("DATES_REQUIRED", "Vui lòng chọn ngày nhận và trả phòng");
        }
        if (checkIn.isBefore(LocalDate.now())) throw ApiException.badRequest("PAST_DATE", "Không thể đặt phòng cho ngày đã qua");
        if (!checkOut.isAfter(checkIn)) throw ApiException.badRequest("INVALID_DATES", "Ngày trả phòng phải sau ngày nhận phòng");
        Integer guests = pickInt(body, "guestsCount", "guests_count");
        if (guests != null && (guests < 1 || (room.getMaxGuests() != null && guests > (long) room.getMaxGuests() * quantity))) {
            throw ApiException.badRequest("ROOM_CAPACITY_EXCEEDED", "Số khách vượt quá sức chứa của loại phòng đã chọn");
        }
        return calendar.quote(room, checkIn, checkOut, quantity);
    }

    private static LocalDate parseDate(Map<String, Object> body, String... keys) {
        String value = pickString(body, keys);
        if (value == null) return null;
        try {
            return LocalDate.parse(value);
        } catch (java.time.format.DateTimeParseException error) {
            throw ApiException.badRequest("INVALID_DATES", "Ngày đặt chỗ không hợp lệ");
        }
    }

    private static Integer pickInt(Map<String, Object> body, String... keys) {
        String value = pickString(body, keys);
        if (value == null) return null;
        try {
            return Integer.valueOf(value);
        } catch (NumberFormatException error) {
            throw ApiException.badRequest("INVALID_QUANTITY", "Số lượng đặt chỗ không hợp lệ");
        }
    }

    // ============ Partner ============
    @GetMapping("/partner/orders")
    public List<OrderDTO> partnerList(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String paymentMethod,
            @RequestParam(required = false) String status) {
        if (startDate != null || endDate != null || paymentMethod != null || status != null) {
            return service.partnerListFiltered(startDate, endDate, paymentMethod, status);
        }
        return service.partnerList();
    }

    /**
     * DEPRECATED: Partner không còn quyền xác nhận đơn. Chỉ Admin mới xác nhận.
     * Endpoint giữ để tương thích ngược — sẽ trả 403.
     */
    @PostMapping("/partner/orders/{publicId}/confirm")
    public OrderEntity partnerConfirm(@PathVariable String publicId) {
        return service.partnerConfirm(publicId);
    }

    /**
     * Partner yêu cầu hoàn thành đơn (chỉ chuyển sang completion_requested).
     * Admin sẽ duyệt qua endpoint admin/orders/{id}/complete để trigger settlement.
     */
    @PostMapping("/partner/orders/{publicId}/request-completion")
    public OrderEntity partnerRequestCompletion(@PathVariable String publicId) {
        return service.partnerRequestCompletion(publicId);
    }

    // ============ Admin ============
    @GetMapping("/admin/orders")
    public List<OrderDTO> adminList(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) Long partnerId,
            @RequestParam(required = false) String paymentMethod,
            @RequestParam(required = false) String serviceType,
            @RequestParam(required = false) String status) {
        if (startDate != null || endDate != null || partnerId != null
                || paymentMethod != null || serviceType != null || status != null) {
            return service.adminListFiltered(startDate, endDate, partnerId, paymentMethod, serviceType, status);
        }
        return service.adminList();
    }

    @PutMapping("/admin/orders/{publicId}")
    public OrderEntity adminUpdate(@PathVariable String publicId,
                                   @RequestBody OrderEntity body) {
        return service.adminUpdate(publicId, body);
    }

    @DeleteMapping("/admin/orders/{publicId}")
    public Map<String, Boolean> adminDelete(@PathVariable String publicId) {
        service.adminDelete(publicId);
        return Map.of("success", true);
    }

    /**
     * Admin hoàn thành đơn hàng — trigger settlement cho Partner.
     *
     * Flow:
     *   - Order.status = COMPLETED (nếu chưa)
     *   - Tính platformFee + partnerReceive từ settings "payment.platformFeePercent"
     *   - Insert PartnerWalletTransaction(type=ORDER_SETTLEMENT)
     *   - Update PartnerWallet.balance
     *   - All in 1 @Transactional (rollback nếu 1 step fail)
     *   - Idempotent (existsByOrderIdAndType check)
     */
    @PostMapping("/admin/orders/{publicId}/complete")
    public Map<String, Object> adminComplete(@PathVariable String publicId) {
        SettlementService.SettlementResult r = settlementService.completeOrder(publicId);
        Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("success", true);
        Map<String, Object> data = new java.util.LinkedHashMap<>();
        data.put("order", r.order());
        data.put("grossAmount", r.grossAmount());
        data.put("platformFee", r.platformFee());
        data.put("partnerAmount", r.partnerAmount());
        data.put("balanceBefore", r.balanceBefore());
        data.put("balanceAfter", r.balanceAfter());
        result.put("data", data);
        return result;
    }

    /**
     * Helper: lấy giá trị String từ Map, hỗ trợ nhiều tên khoá (camelCase và snake_case).
     * FE httpClient interceptor tự convert camelCase → snake_case trên request body,
     * nên cần fallback cho cả 2 dạng để BE robust với cả camelCase và snake_case.
     */
    private static String pickString(Map<String, Object> map, String... keys) {
        if (map == null) return null;
        for (String key : keys) {
            Object v = map.get(key);
            if (v != null && !v.toString().isBlank()) return v.toString();
        }
        return null;
    }
}
