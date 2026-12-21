package com.vintravel.modules.bookings;

import com.fasterxml.jackson.annotation.JsonAlias;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.dto.OrderDTO;
import com.vintravel.modules.catalog.HotelRoom;
import com.vintravel.modules.catalog.HotelRoomRepository;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.catalog.Voucher;
import com.vintravel.modules.catalog.VoucherRepository;
import com.vintravel.modules.catalog.VoucherService;
import com.vintravel.modules.catalog.dto.ApplyVoucherRequest;
import com.vintravel.modules.notifications.NotificationEntity;
import com.vintravel.modules.notifications.NotificationService;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.settings.SiteSettingService;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {

    static final int MAX_QUANTITY_PER_ORDER = 100;

    private static final List<OrderEntity.Status> ACTIVE_ROOM_STATUSES = List.of(
        OrderEntity.Status.pending,
        OrderEntity.Status.confirmed,
        OrderEntity.Status.upcoming,
        OrderEntity.Status.completion_requested
    );

    private final OrderRepository orderRepo;
    private final ServiceRepository serviceRepo;
    private final HotelRoomRepository roomRepo;
    private final com.vintravel.modules.catalog.RoomCalendarService calendar;
    private final VoucherRepository voucherRepo;
    private final VoucherService voucherService;
    private final UserRepository userRepo;
    private final PartnerRepository partnerRepo;
    private final NotificationService notificationService;
    private final SiteSettingService siteSettings;
    private final RefundService refundService;
    private final OrderConfirmationQueue confirmations;
    private final PaymentRepository paymentRepo;
    private final OrderCheckInRepository orderCheckIns;

    // ==================== Public / User ====================

    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public OrderEntity create(CreateOrderRequest req) {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        User user = userRepo.findById(uid)
            .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy người dùng"));

        if (req.servicePublicId() == null || req.servicePublicId().isBlank()) {
            throw ApiException.badRequest("MISSING_SERVICE", "Thiếu mã dịch vụ cần đặt");
        }
        // Khóa dịch vụ để kiểm tra tồn kho và ghi đơn là một thao tác nguyên tử.
        ServiceEntity svc = serviceRepo.findByPublicIdForUpdate(req.servicePublicId())
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy dịch vụ"));
        if (svc.getStatus() != ServiceEntity.Status.active) {
            throw ApiException.badRequest("SERVICE_INACTIVE", "Dịch vụ không khả dụng");
        }

        // Tính giá từ DB — KHÔNG tin giá FE gửi. Nếu có chọn phòng → giá phòng, mặc định giá service.
        Long unitPrice = svc.getPrice();
        if (unitPrice == null || unitPrice < 0) {
            throw ApiException.badRequest("INVALID_PRICE", "Dịch vụ chưa có giá hợp lệ");
        }
        HotelRoom room = null;
        int quantity = req.quantity() != null && req.quantity() > 0 ? req.quantity() : 1;
        if (quantity > MAX_QUANTITY_PER_ORDER) {
            throw ApiException.badRequest("QUANTITY_TOO_LARGE", "Mỗi đơn chỉ được đặt tối đa 100 suất/phòng");
        }
        int guests = req.guestsCount() != null ? req.guestsCount() : quantity;
        if (guests <= 0 || guests > MAX_QUANTITY_PER_ORDER * 10) {
            throw ApiException.badRequest("INVALID_GUESTS", "Số khách không hợp lệ");
        }
        if (req.serviceDate() != null && req.serviceDate().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("PAST_DATE", "Không thể đặt dịch vụ cho ngày đã qua");
        }

        TicketFare.Quote fare = null;
        if (TicketFare.isTransport(svc)) checkTransportAvailability(svc, req.serviceDate(), quantity);
        if (TicketFare.appliesTo(svc)) {
            fare = TicketFare.quote(svc, req.cabinClass(), quantity, req.adultsCount(), req.childrenCount());
            unitPrice = fare.adultPrice();
        }
        if (svc.getType() == ServiceEntity.ServiceType.hotel && req.roomId() == null) {
            throw ApiException.badRequest("ROOM_REQUIRED", "Vui lòng chọn loại phòng trước khi đặt khách sạn");
        }
        if (req.roomId() != null) {
            if (svc.getType() != ServiceEntity.ServiceType.hotel) {
                throw ApiException.badRequest("UNEXPECTED_ROOM", "Chỉ dịch vụ khách sạn mới có loại phòng");
            }
            // Khóa hàng phòng trong transaction để hai request đồng thời không thể
            // cùng vượt quá số lượng phòng còn lại.
            room = roomRepo.findByIdForUpdate(req.roomId())
                .orElseThrow(() -> ApiException.notFound("ROOM_NOT_FOUND", "Không tìm thấy phòng"));
            if (!room.getServiceId().equals(svc.getId())) {
                throw ApiException.badRequest("ROOM_NOT_BELONG", "Phòng không thuộc dịch vụ này");
            }
            // Check tổng số phòng cấu hình.
            if (room.getAvailable() == null || room.getAvailable() <= 0) {
                throw ApiException.badRequest("ROOM_UNAVAILABLE", "Phòng này hiện đã hết phòng trống");
            }
            if (req.checkIn() == null || req.checkOut() == null) {
                throw ApiException.badRequest("DATES_REQUIRED", "Vui lòng chọn ngày nhận và trả phòng");
            }
            if (!req.checkOut().isAfter(req.checkIn())) {
                throw ApiException.badRequest("INVALID_DATES", "Ngày trả phòng phải sau ngày nhận phòng");
            }
            if (req.checkIn().isBefore(LocalDate.now())) {
                throw ApiException.badRequest("PAST_DATE", "Không thể đặt phòng cho ngày đã qua");
            }
            if (room.getMaxGuests() != null && guests > room.getMaxGuests() * quantity) {
                throw ApiException.badRequest("ROOM_CAPACITY_EXCEEDED",
                    "Số khách vượt quá sức chứa của loại phòng đã chọn");
            }

        }

        Long subtotal;
        int nights = 1;
        try {
            if (fare != null) {
                subtotal = fare.subtotal();
            } else if (room == null) {
                subtotal = Math.multiplyExact(unitPrice, (long) quantity);
            } else {
                subtotal = calendar.quote(room, req.checkIn(), req.checkOut(), quantity);
                nights = (int) java.time.temporal.ChronoUnit.DAYS.between(req.checkIn(), req.checkOut());
                unitPrice = Math.round((double) subtotal / nights / quantity);
            }
        } catch (ArithmeticException exception) {
            throw ApiException.badRequest("AMOUNT_TOO_LARGE", "Giá trị đơn hàng vượt quá giới hạn");
        }

        // A voucher is redeemed when payment clears, or immediately for a fully discounted order.
        Long discount = 0L;
        Voucher voucher = null;
        String voucherCode = req.voucherCode() != null ? req.voucherCode().trim().toUpperCase() : null;
        if (voucherCode != null && !voucherCode.isBlank()) {
            voucher = voucherRepo.findByCodeForUpdate(voucherCode)
                .orElseThrow(() -> ApiException.notFound("VOUCHER_NOT_FOUND", "Không tìm thấy voucher"));
            var validatedVoucher = voucherService.apply(new ApplyVoucherRequest(voucherCode, svc.getPublicId(), subtotal, quantity));
            if (!validatedVoucher.valid()) {
                throw ApiException.badRequest(validatedVoucher.code(), validatedVoucher.message());
            }
            discount = validatedVoucher.discountAmount();
        }
        Long total = Math.max(0L, subtotal - discount);
        if (req.expectedTotalPrice() != null && !total.equals(req.expectedTotalPrice())) {
            throw ApiException.conflict("PRICE_CHANGED", "Giá đặt chỗ vừa thay đổi. Vui lòng kiểm tra giá mới trước khi tiếp tục.");
        }

        OrderEntity order = new OrderEntity();
        order.setPublicId(UUID.randomUUID().toString());
        order.setOrderCode(generateOrderCode());
        order.setUserId(uid);
        order.setPartnerId(svc.getPartnerId());
        order.setServiceId(svc.getId());
        order.setServiceType(OrderEntity.ServiceType.valueOf(svc.getType().name()));
        order.setRoomId(room != null ? room.getId() : null);
        order.setVoucherId(voucher != null ? voucher.getId() : null);
        order.setServiceName(svc.getName());
        order.setServiceImage(firstImage(svc.getImagesJson()));
        order.setGuestName(req.guestName() != null ? req.guestName() : user.getFullName());
        order.setGuestEmail(req.guestEmail() != null ? req.guestEmail() : user.getEmail());
        order.setGuestPhone(req.guestPhone() != null ? req.guestPhone() : user.getPhone());
        // guestAddress: ưu tiên input; fallback user.address; cuối cùng là null
        if (req.guestAddress() != null && !req.guestAddress().isBlank()) {
            order.setGuestAddress(req.guestAddress());
        } else {
            order.setGuestAddress(user.getAddress());
        }
        order.setGuestsCount(guests);
        order.setAdultsCount(fare != null ? Integer.valueOf(fare.adults()) : req.adultsCount());
        order.setChildrenCount(fare != null ? Integer.valueOf(fare.children()) : req.childrenCount());
        order.setCabinClass(fare != null ? fare.cabinClass() : null);
        order.setServiceDate(req.serviceDate());
        order.setCheckIn(req.checkIn());
        order.setCheckOut(req.checkOut());
        order.setNights(nights);
        // Snapshot room type name để không phải JOIN sau này
        order.setRoomTypeName(room != null ? room.getRoomType() : null);
        order.setUnitPrice(unitPrice);
        order.setQuantity(quantity);
        order.setSubtotal(subtotal);
        order.setDiscountAmount(discount);
        order.setTotalPrice(total);
        order.setStatus(OrderEntity.Status.pending);
        boolean noPaymentDue = total == 0;
        order.setPaymentStatus(noPaymentDue ? OrderEntity.PaymentStatus.paid : OrderEntity.PaymentStatus.pending);
        order.setPaymentMethod(noPaymentDue ? "no_payment_due" : req.paymentMethod());
        OrderEntity saved = orderRepo.save(order);

        if (noPaymentDue && voucher != null) {
            voucherService.recordUsage(voucher.getId(), uid, saved.getId(), discount);
        }

        notifyPartner(saved, "new_order", "Đơn hàng mới " + saved.getOrderCode(),
            "Bạn có đơn đặt dịch vụ mới từ " + order.getGuestName(), "/partner/bookings/" + saved.getPublicId());
        if (!Boolean.FALSE.equals(siteSettings.adminSection("notifications").get("newOrder"))) {
            notifyAdmins(saved, "new_order", "Đơn hàng mới " + saved.getOrderCode(),
                "Đơn đặt " + saved.getServiceName() + " đang chờ xác nhận.");
        }

        return saved;
    }

    void checkTransportAvailability(ServiceEntity service, LocalDate date, int quantity) {
        if (date == null) throw ApiException.badRequest("SERVICE_DATE_REQUIRED", "Vui lòng chọn ngày khởi hành");
        if (date.isBefore(LocalDate.now())) throw ApiException.badRequest("PAST_DATE", "Không thể đặt dịch vụ cho ngày đã qua");
        Integer seats = service.getSeatsAvailable();
        if (seats == null || seats <= 0) throw ApiException.badRequest("SERVICE_SOLD_OUT", "Chuyến này hiện đã hết chỗ");
        long reserved = orderRepo.sumReservedQuantityForServiceDate(
            service.getId(), date, LocalDateTime.now().minusMinutes(BookingHold.MINUTES), ACTIVE_ROOM_STATUSES);
        long remaining = Math.max(0L, seats.longValue() - reserved);
        if (quantity > remaining) throw ApiException.badRequest("SERVICE_SOLD_OUT", "Chuyến này chỉ còn " + remaining + " chỗ");
    }

    public List<OrderDTO> myOrders() {
        Long uid = CurrentUser.id();
        List<OrderEntity> list = orderRepo.findAllByUserIdOrderByCreatedAtDesc(uid);
        return enrich(list);
    }

    public OrderEntity getByPublicId(String publicId) {
        OrderEntity o = orderRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        Long uid = CurrentUser.id();
        String role = CurrentUser.role();
        if (role != null && role.equals("admin")) return o;
        if (uid != null && (o.getUserId().equals(uid) || isOwnerPartner(o, uid))) return o;
        throw ApiException.forbidden("FORBIDDEN", "Không có quyền xem đơn này");
    }

    /** Trả về DTO có user/partner/room đầy đủ cho 1 đơn (admin/partner/user). */
    public OrderDTO getDetailByPublicId(String publicId) {
        OrderEntity o = getByPublicId(publicId);
        OrderDTO dto = OrderDTO.from(o);
        dto = enrichUser(dto, o.getUserId());
        dto = enrichPartner(dto, o.getPartnerId());
        // Lấy servicePublicId để FE có thể navigate /review/{orderPublicId} mà vẫn
        // biết publicId của dịch vụ (cần cho API POST /reviews).
        try {
            com.vintravel.modules.catalog.ServiceEntity svc =
                serviceRepo.findById(o.getServiceId()).orElse(null);
            if (svc != null) {
                dto = dto.withService(svc.getPublicId());
            }
        } catch (Exception ignored) {}
        return dto;
    }

    @Transactional
    public OrderEntity cancel(String publicId, String reason) {
        Long uid = CurrentUser.id();
        OrderEntity o = orderRepo.findByPublicIdForUpdate(publicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        if (!o.getUserId().equals(uid)) {
            throw ApiException.forbidden("FORBIDDEN", "Chỉ chủ đơn mới được hủy");
        }
        return cancelLocked(o, reason, "Khách hàng");
    }

    private OrderEntity cancelLocked(OrderEntity o, String reason, String actor) {
        if (o.getStatus() == OrderEntity.Status.completed
            || o.getStatus() == OrderEntity.Status.cancelled
            || o.getStatus() == OrderEntity.Status.completion_requested) {
            throw ApiException.badRequest("CANNOT_CANCEL", "Không thể hủy đơn ở trạng thái " + o.getStatus());
        }
        if (orderCheckIns.findById(o.getId()).map(checkIn -> checkIn.getCheckedInAt() != null).orElse(false)) {
            throw ApiException.badRequest("CANNOT_CANCEL_AFTER_CHECKIN", "Đơn đã check-in. Hãy dùng chức năng hỗ trợ hoặc hoàn tiền.");
        }
        o.setStatus(OrderEntity.Status.cancelled);
        o.setCancelledAt(LocalDateTime.now());
        o.setCancelReason(reason);
        OrderEntity saved = orderRepo.save(o);
        if (saved.getPaymentStatus() == OrderEntity.PaymentStatus.paid && saved.getTotalPrice() > 0) {
            refundService.requestForPaidCancellation(saved, reason);
        }
        notifyPartner(saved, "order_cancelled", "Đơn " + saved.getOrderCode() + " đã bị hủy",
            actor + " đã hủy đặt chỗ. Lý do: " + (reason == null || reason.isBlank() ? "Không cung cấp" : reason),
            "/partner/bookings/" + saved.getPublicId());
        return saved;
    }

    /**
     * User bấm "Tôi đã thanh toán".
     *
     * Idempotent: nếu đã submitted/paid/completed thì trả về nguyên trạng (không tạo thêm transaction).
     * Không được tự ý set paid — admin/partner mới có quyền set paid qua verify endpoint.
     *
     * State machine:
     *   pending  → submitted
     *   submitted → submitted (no-op, idempotent)
     *   paid     → paid (no-op)
     *   cancelled → lỗi
     */
    @Transactional
    public OrderEntity submitPayment(String publicId) {
        Long uid = CurrentUser.id();
        OrderEntity o = orderRepo.findByPublicIdForUpdate(publicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        if (uid == null || !o.getUserId().equals(uid)) {
            throw ApiException.forbidden("FORBIDDEN", "Chỉ chủ đơn mới được xác nhận");
        }
        if (o.getStatus() == OrderEntity.Status.cancelled
            || o.getStatus() == OrderEntity.Status.completed) {
            throw ApiException.badRequest("CANNOT_SUBMIT",
                "Không thể gửi xác nhận cho đơn ở trạng thái " + o.getStatus());
        }
        // Idempotent: nếu đã submitted/paid thì return như cũ (không update, không log noise)
        if (o.getPaymentStatus() == OrderEntity.PaymentStatus.submitted
            || o.getPaymentStatus() == OrderEntity.PaymentStatus.paid) {
            return o;
        }
        BookingHold.requireOpen(o, LocalDateTime.now());
        o.setPaymentStatus(OrderEntity.PaymentStatus.submitted);
        OrderEntity saved = orderRepo.save(o);
        notifyAdmins(saved, "payment_submitted", "Khách báo đã chuyển khoản cho đơn " + saved.getOrderCode(),
            "Kiểm tra giao dịch và xác nhận đặt chỗ nếu đã nhận đủ tiền.");
        return saved;
    }

    // ==================== Partner ====================

    public List<OrderDTO> partnerList() {
        Long pid = currentPartnerId();
        List<OrderEntity> list = orderRepo.findAllByPartnerIdOrderByCreatedAtDesc(pid);
        return enrich(list);
    }

    /**
     * DEPRECATED: Xác nhận đơn do Admin thực hiện — Partner không có quyền này nữa.
     * Giữ endpoint để không break FE cũ, nhưng trả 403.
     */
    @Transactional
    public OrderEntity partnerConfirm(String publicId) {
        throw ApiException.forbidden("NOT_ALLOWED",
            "Chỉ Admin mới có thể xác nhận đơn. Vui lòng chờ Admin xử lý.");
    }

    /**
     * Partner yêu cầu hoàn thành đơn — chỉ chuyển sang completion_requested,
     * KHÔNG tự động complete. Admin sẽ duyệt qua endpoint adminComplete.
     *
     * Chỉ áp dụng cho đơn đã PAID + đã CONFIRMED.
     */
    @Transactional
    public OrderEntity partnerRequestCompletion(String publicId) {
        OrderEntity o = partnerOwnOrder(publicId);
        if (o.getStatus() != OrderEntity.Status.confirmed
            && o.getStatus() != OrderEntity.Status.upcoming) {
            throw ApiException.badRequest("INVALID_STATE",
                "Chỉ đơn đã xác nhận (confirmed) mới có thể yêu cầu hoàn thành. Trạng thái hiện tại: " + o.getStatus());
        }
        if (o.getPaymentStatus() != OrderEntity.PaymentStatus.paid) {
            throw ApiException.badRequest("NOT_PAID",
                "Chỉ đơn đã thanh toán mới có thể yêu cầu hoàn thành");
        }
        o.setStatus(OrderEntity.Status.completion_requested);
        OrderEntity saved = orderRepo.save(o);

        // Lấy tên Partner để dùng trong thông báo cho Admin
        String partnerName = partnerRepo.findById(o.getPartnerId())
            .map(Partner::getCompanyName).orElse("Đối tác");

        notifyAdmins(saved, "completion_requested",
            "Yêu cầu hoàn thành đơn " + saved.getOrderCode(),
            "Đối tác " + partnerName + " yêu cầu xác nhận hoàn thành đơn " + saved.getOrderCode()
                + " (" + (o.getServiceType() != null ? o.getServiceType().name() : "") + ")");

        return saved;
    }

    // ==================== Admin ====================

    public List<OrderDTO> adminList() {
        List<OrderEntity> list = orderRepo.findAll();
        // sort by createdAt DESC để đơn mới lên đầu
        list.sort((a, b) -> {
            LocalDateTime ca = a.getCreatedAt() != null ? a.getCreatedAt() : LocalDateTime.MIN;
            LocalDateTime cb = b.getCreatedAt() != null ? b.getCreatedAt() : LocalDateTime.MIN;
            return cb.compareTo(ca);
        });
        return enrich(list);
    }

    /**
     * Admin lọc đơn theo nhiều tiêu chí. Tất cả optional, null = bỏ qua.
     */
    public List<OrderDTO> adminListFiltered(String startIso, String endIso,
                                             Long partnerId, String paymentMethod,
                                             String serviceType, String status) {
        List<OrderEntity> list = orderRepo.findAll();
        LocalDateTime from = null, to = null;
        if (startIso != null && !startIso.isBlank()) from = LocalDate.parse(startIso).atStartOfDay();
        if (endIso != null && !endIso.isBlank()) to = LocalDate.parse(endIso).atTime(23, 59, 59);
        final LocalDateTime fFrom = from, fTo = to;
        list = list.stream().filter(o -> {
            if (fFrom != null && (o.getCreatedAt() == null || o.getCreatedAt().isBefore(fFrom))) return false;
            if (fTo != null && (o.getCreatedAt() == null || o.getCreatedAt().isAfter(fTo))) return false;
            if (partnerId != null && !partnerId.equals(o.getPartnerId())) return false;
            if (paymentMethod != null && !paymentMethod.isBlank()
                && !paymentMethod.equalsIgnoreCase(o.getPaymentMethod())) return false;
            if (serviceType != null && !serviceType.isBlank()
                && (o.getServiceType() == null || !o.getServiceType().name().equalsIgnoreCase(serviceType))) return false;
            if (status != null && !status.isBlank()
                && (o.getStatus() == null || !o.getStatus().name().equalsIgnoreCase(status))) return false;
            return true;
        }).collect(Collectors.toList());
        list.sort((a, b) -> {
            LocalDateTime ca = a.getCreatedAt() != null ? a.getCreatedAt() : LocalDateTime.MIN;
            LocalDateTime cb = b.getCreatedAt() != null ? b.getCreatedAt() : LocalDateTime.MIN;
            return cb.compareTo(ca);
        });
        return enrich(list);
    }

    /**
     * Partner lọc đơn của mình theo date/payment method/status.
     */
    public List<OrderDTO> partnerListFiltered(String startIso, String endIso,
                                               String paymentMethod, String status) {
        Long pid = currentPartnerId();
        List<OrderEntity> list = orderRepo.findAllByPartnerIdOrderByCreatedAtDesc(pid);
        LocalDateTime from = null, to = null;
        if (startIso != null && !startIso.isBlank()) from = LocalDate.parse(startIso).atStartOfDay();
        if (endIso != null && !endIso.isBlank()) to = LocalDate.parse(endIso).atTime(23, 59, 59);
        final LocalDateTime fFrom = from, fTo = to;
        list = list.stream().filter(o -> {
            if (fFrom != null && (o.getCreatedAt() == null || o.getCreatedAt().isBefore(fFrom))) return false;
            if (fTo != null && (o.getCreatedAt() == null || o.getCreatedAt().isAfter(fTo))) return false;
            if (paymentMethod != null && !paymentMethod.isBlank()
                && !paymentMethod.equalsIgnoreCase(o.getPaymentMethod())) return false;
            if (status != null && !status.isBlank()
                && (o.getStatus() == null || !o.getStatus().name().equalsIgnoreCase(status))) return false;
            return true;
        }).collect(Collectors.toList());
        return enrich(list);
    }

    @Transactional
    public OrderEntity adminUpdate(String publicId, OrderEntity body) {
        OrderEntity o = orderRepo.findByPublicIdForUpdate(publicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        if (body.getPaymentStatus() != null && body.getPaymentStatus() != o.getPaymentStatus()) {
            throw ApiException.badRequest("USE_PAYMENT_VERIFICATION", "Hãy dùng chức năng xác minh hoặc hoàn tiền để cập nhật thanh toán.");
        }
        OrderEntity.Status target = body.getStatus();
        if (target == null || target == o.getStatus()) return o;
        if (target == OrderEntity.Status.cancelled) return cancelLocked(o, body.getCancelReason(), "Quản trị viên");
        if (target == OrderEntity.Status.confirmed && o.getStatus() == OrderEntity.Status.pending) {
            BookingHold.requireOpen(o, LocalDateTime.now());
        } else if (target != OrderEntity.Status.upcoming || o.getStatus() != OrderEntity.Status.confirmed) {
            throw ApiException.badRequest("INVALID_ORDER_TRANSITION", "Không thể chuyển trạng thái đơn theo yêu cầu.");
        }
        o.setStatus(target);
        OrderEntity saved = orderRepo.save(o);
        confirmations.enqueue(saved);
        return saved;
    }

    @Transactional
    public void adminDelete(String publicId) {
        OrderEntity o = orderRepo.findByPublicIdForUpdate(publicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        if (o.getStatus() != OrderEntity.Status.pending || o.getPaymentStatus() != OrderEntity.PaymentStatus.pending
            || paymentRepo.existsByOrderId(o.getId())) {
            throw ApiException.badRequest("ORDER_DELETE_BLOCKED", "Chỉ có thể xóa đơn chờ xử lý chưa có giao dịch.");
        }
        orderRepo.delete(o);
    }

    // ==================== helpers ====================

    private Long currentPartnerId() {
        Long uid = CurrentUser.id();
        return partnerRepo.findByUserId(uid)
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Tài khoản chưa đăng ký đối tác"))
            .getId();
    }

    private OrderEntity partnerOwnOrder(String publicId) {
        Long pid = currentPartnerId();
        OrderEntity o = orderRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Không tìm thấy đơn hàng"));
        if (!o.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
        }
        return o;
    }

    private boolean isOwnerPartner(OrderEntity o, Long uid) {
        return partnerRepo.findByUserId(uid)
            .map(p -> p.getId().equals(o.getPartnerId()))
            .orElse(false);
    }

    private String generateOrderCode() {
        String date = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        return "ORD-" + date + "-" + (System.currentTimeMillis() % 1000000L);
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

    // ==================== DTO enrichment ====================

    /**
     * Batch-enrich 1 list dàn → DTO có userName/userEmail/partnerName.
     * Tránh N+1 query: collect userId/partnerId unique, lookup 1 lần rồi map.
     */
    private List<OrderDTO> enrich(List<OrderEntity> orders) {
        List<OrderDTO> dtos = orders.stream().map(OrderDTO::from).collect(Collectors.toList());
        // Collect ids
        java.util.Set<Long> userIds = orders.stream().map(OrderEntity::getUserId)
            .filter(java.util.Objects::nonNull).collect(Collectors.toSet());
        java.util.Set<Long> partnerIds = orders.stream().map(OrderEntity::getPartnerId)
            .filter(java.util.Objects::nonNull).collect(Collectors.toSet());
        java.util.Set<Long> serviceIds = orders.stream().map(OrderEntity::getServiceId)
            .filter(java.util.Objects::nonNull).collect(Collectors.toSet());
        Map<Long, User> userMap = new HashMap<>();
        for (Long uid : userIds) {
            userRepo.findById(uid).ifPresent(u -> userMap.put(uid, u));
        }
        Map<Long, Partner> partnerMap = new HashMap<>();
        for (Long pid : partnerIds) {
            partnerRepo.findById(pid).ifPresent(p -> partnerMap.put(pid, p));
        }
        // Lookup servicePublicId (cần cho FE review flow).
        Map<Long, String> servicePublicIdMap = new HashMap<>();
        for (Long sid : serviceIds) {
            serviceRepo.findById(sid).ifPresent(s -> servicePublicIdMap.put(sid, s.getPublicId()));
        }
        // Apply
        return dtos.stream().map(dto -> {
            User u = userMap.get(dto.userId());
            if (u != null) {
                dto = dto.withUser(u.getFullName(), u.getEmail(), u.getPhone(), u.getAvatarUrl());
            }
            Partner p = partnerMap.get(dto.partnerId());
            if (p != null) {
                dto = dto.withPartner(p.getCompanyName());
            }
            String svcPid = servicePublicIdMap.get(dto.serviceId());
            if (svcPid != null) {
                dto = dto.withService(svcPid);
            }
            return dto;
        }).collect(Collectors.toList());
    }

    private OrderDTO enrichUser(OrderDTO dto, Long userId) {
        if (userId == null) return dto;
        User u = userRepo.findById(userId).orElse(null);
        if (u == null) return dto;
        return dto.withUser(u.getFullName(), u.getEmail(), u.getPhone(), u.getAvatarUrl());
    }

    private OrderDTO enrichPartner(OrderDTO dto, Long partnerId) {
        if (partnerId == null) return dto;
        Partner p = partnerRepo.findById(partnerId).orElse(null);
        if (p == null) return dto;
        return dto.withPartner(p.getCompanyName());
    }

    private void notifyPartner(OrderEntity o, String type, String title, String body, String link) {
        Partner p = partnerRepo.findById(o.getPartnerId()).orElse(null);
        if (p == null) return;
        notificationService.create(p.getUserId(), NotificationEntity.RecipientRole.partner,
            type, title, body, link);
    }

    private void notifyAdmins(OrderEntity order, String type, String title, String body) {
        String link = "/admin/orders/" + order.getPublicId();
        for (User admin : userRepo.findAllByRoleAndStatus(User.Role.admin, User.Status.active)) {
            notificationService.create(admin.getId(), NotificationEntity.RecipientRole.admin,
                type, title, body, link);
        }
    }

    public record CreateOrderRequest(
        @JsonAlias("servicePublicId") String servicePublicId,
        @JsonAlias("roomId") Long roomId,
        @JsonAlias("voucherCode") String voucherCode,
        @JsonAlias("guestsCount") Integer guestsCount,
        Integer quantity,
        @JsonAlias("adultsCount") Integer adultsCount,
        @JsonAlias("childrenCount") Integer childrenCount,
        @JsonAlias("serviceDate") LocalDate serviceDate,
        @JsonAlias("checkIn") LocalDate checkIn,
        @JsonAlias("checkOut") LocalDate checkOut,
        @JsonAlias("guestName") String guestName,
        @JsonAlias("guestEmail") String guestEmail,
        @JsonAlias("guestPhone") String guestPhone,
        @JsonAlias("guestAddress") String guestAddress,
        @JsonAlias("paymentMethod") String paymentMethod,
        @JsonAlias({"cabinClass", "cabin"}) String cabinClass,
        @JsonAlias("expectedTotalPrice") Long expectedTotalPrice
    ) {}
}
