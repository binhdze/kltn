package com.vintravel.modules.bookings;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import com.fasterxml.jackson.annotation.JsonGetter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "orders")
@Getter @Setter
public class OrderEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true, length = 36)
    private String publicId;

    @Column(name = "order_code", nullable = false, unique = true, length = 30)
    private String orderCode;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "partner_id", nullable = false)
    private Long partnerId;

    @Column(name = "service_id", nullable = false)
    private Long serviceId;

    @Enumerated(EnumType.STRING)
    @Column(name = "service_type", nullable = false, length = 16)
    private ServiceType serviceType;

    @Column(name = "room_id")
    private Long roomId;

    @Column(name = "voucher_id")
    private Long voucherId;

    @Column(name = "service_name", nullable = false, length = 255)
    private String serviceName;

    @Column(name = "service_image", length = 500)
    private String serviceImage;

    @Column(name = "guest_name", nullable = false, length = 120)
    private String guestName;

    @Column(name = "guest_email", length = 160)
    private String guestEmail;

    @Column(name = "guest_phone", length = 20)
    private String guestPhone;

    @Column(name = "guests_count", nullable = false)
    private Integer guestsCount = 1;

    @Column(name = "service_date")
    private LocalDate serviceDate;

    @Column(name = "check_in")
    private LocalDate checkIn;

    @Column(name = "check_out")
    private LocalDate checkOut;

    /**
     * Số đêm (hotel). Lưu riêng để FE hiển thị rõ ràng "x đêm × y đ/phòng".
     * Mặc định 1 nếu không phải hotel (tour/activity tính theo lượt).
     */
    @Column(name = "nights")
    private Integer nights = 1;

    /**
     * Snapshot tên loại phòng lúc đặt (vd: "Deluxe King").
     * Lưu riêng để tránh phải JOIN hotel_rooms và không bị đổi khi admin edit phòng.
     */
    @Column(name = "room_type_name", length = 120)
    private String roomTypeName;

    @Column(name = "cabin_class", length = 100)
    private String cabinClass;

    /**
     * Số vé người lớn (cho tour/activity). Nếu null thì fallback = guestsCount - childrenCount.
     */
    @Column(name = "adults_count")
    private Integer adultsCount;

    /**
     * Số vé trẻ em (cho tour/activity).
     */
    @Column(name = "children_count")
    private Integer childrenCount;

    /**
     * Địa chỉ khách (nhập lúc đặt hoặc snapshot từ user). Không bắt buộc.
     */
    @Column(name = "guest_address", length = 255)
    private String guestAddress;

    @Column(name = "unit_price", nullable = false)
    private Long unitPrice;

    @Column(nullable = false)
    private Integer quantity = 1;

    @Column(nullable = false)
    private Long subtotal;

    @Column(name = "discount_amount")
    private Long discountAmount = 0L;

    @Column(name = "total_price", nullable = false)
    private Long totalPrice;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status = Status.pending;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 16)
    private PaymentStatus paymentStatus = PaymentStatus.pending;

    @Column(name = "payment_method", length = 40)
    private String paymentMethod;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @Column(name = "cancel_reason", columnDefinition = "TEXT")
    private String cancelReason;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @JsonGetter("hold_expires_at")
    public java.time.Instant holdExpiresAt() {
        return BookingHold.expiresAt(status, paymentStatus, createdAt);
    }

    public enum ServiceType    { hotel, tour, activity, combo, flight, train, bus }
    /**
     * Status flow:
     *   pending → confirmed (admin confirm) → upcoming (auto, optional) → completion_requested (partner) → completed (admin approve, triggers settlement)
     *                              ↘ cancelled (user/admin)
     */
    public enum Status         { pending, confirmed, upcoming, completion_requested, completed, cancelled }
    public enum PaymentStatus  { pending, submitted, paid, refunded, failed, partial }
}
