package com.vintravel.modules.bookings;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;

@Repository
public interface OrderRepository extends JpaRepository<OrderEntity, Long> {

    Optional<OrderEntity> findByPublicId(String publicId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from OrderEntity o where o.publicId = :publicId")
    Optional<OrderEntity> findByPublicIdForUpdate(@Param("publicId") String publicId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from OrderEntity o where o.id = :id")
    Optional<OrderEntity> findByIdForUpdate(@Param("id") Long id);
    Optional<OrderEntity> findByOrderCode(String orderCode);

    List<OrderEntity> findAllByUserIdOrderByCreatedAtDesc(Long userId);

    List<OrderEntity> findAllByPartnerIdOrderByCreatedAtDesc(Long partnerId);

    @Query("""
        SELECT o FROM OrderEntity o
        WHERE o.partnerId = :partnerId AND (
            (o.createdAt >= :start AND o.createdAt < :end) OR
            (o.paidAt >= :start AND o.paidAt < :end) OR
            (o.roomId IS NOT NULL AND o.checkIn < :to AND o.checkOut > :from)
        )
        """)
    List<OrderEntity> findPartnerAnalyticsOrders(
        @Param("partnerId") Long partnerId,
        @Param("start") LocalDateTime start,
        @Param("end") LocalDateTime end,
        @Param("from") LocalDate from,
        @Param("to") LocalDate to);

    List<OrderEntity> findAllByStatusOrderByCreatedAtDesc(OrderEntity.Status status);

    long countByPartnerIdAndStatus(Long partnerId, OrderEntity.Status status);

    long countByPartnerIdAndPaymentStatus(Long partnerId, OrderEntity.PaymentStatus paymentStatus);

    long countByStatus(OrderEntity.Status status);

    @Query("""
        SELECT o.id FROM OrderEntity o
        WHERE o.status = 'pending' AND o.paymentStatus IN ('pending', 'failed')
          AND o.createdAt <= :cutoff
        ORDER BY o.id
        """)
    List<Long> findExpiredHoldIds(@Param("cutoff") LocalDateTime cutoff, Pageable pageable);

    @Query("""
           SELECT o FROM OrderEntity o
           WHERE o.roomId = :roomId
             AND o.status IN :statuses
             AND (o.status <> 'pending' OR o.paymentStatus NOT IN ('pending', 'failed') OR o.createdAt > :cutoff)
             AND o.checkIn < :to
             AND o.checkOut > :from
           """)
    List<OrderEntity> findRoomReservations(
        @Param("roomId") Long roomId,
        @Param("from") LocalDate from,
        @Param("to") LocalDate to,
        @Param("cutoff") LocalDateTime cutoff,
        @Param("statuses") List<OrderEntity.Status> statuses);

    @Query("""
        SELECT o FROM OrderEntity o
        WHERE o.roomId IN :roomIds AND o.status IN :statuses
          AND o.checkIn < :to AND o.checkOut > :from
          AND (o.status <> 'pending' OR o.paymentStatus NOT IN ('pending', 'failed') OR o.createdAt > :cutoff)
        """)
    List<OrderEntity> findRoomReservationsForCalendar(@Param("roomIds") List<Long> roomIds,
        @Param("from") LocalDate from, @Param("to") LocalDate to, @Param("cutoff") LocalDateTime cutoff,
        @Param("statuses") List<OrderEntity.Status> statuses);

    @Query("""
           SELECT COALESCE(SUM(o.quantity), 0L)
           FROM OrderEntity o
           WHERE o.serviceId = :serviceId
             AND o.status IN :statuses
             AND (o.status <> 'pending' OR o.paymentStatus NOT IN ('pending', 'failed') OR o.createdAt > :cutoff)
             AND o.serviceDate = :serviceDate
           """)
    Long sumReservedQuantityForServiceDate(
        @Param("serviceId") Long serviceId,
        @Param("serviceDate") LocalDate serviceDate,
        @Param("cutoff") LocalDateTime cutoff,
        @Param("statuses") List<OrderEntity.Status> statuses);

    /**
     * Tổng tiền các đơn paid của partner kể từ mốc thời gian.
     * Trả về 0L khi không có bản ghi nào (tránh NPE phía service).
     */
    @Query("""
           SELECT COALESCE(SUM(o.totalPrice), 0L)
           FROM OrderEntity o
           WHERE o.partnerId = :partnerId
             AND o.paymentStatus = :paymentStatus
             AND o.createdAt > :after
           """)
    Long sumTotalPriceByPartnerIdAndPaymentStatusAndCreatedAtAfter(
        @Param("partnerId") Long partnerId,
        @Param("paymentStatus") OrderEntity.PaymentStatus paymentStatus,
        @Param("after") LocalDateTime after);
}
