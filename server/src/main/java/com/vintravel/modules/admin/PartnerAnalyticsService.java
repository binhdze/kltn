package com.vintravel.modules.admin;

import com.vintravel.common.api.ApiException;
import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.OrderRepository;
import com.vintravel.modules.catalog.HotelRoom;
import com.vintravel.modules.catalog.HotelRoomRepository;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.partners.PartnerAdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PartnerAnalyticsService {
    private static final ZoneId BOOKING_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Set<OrderEntity.Status> OCCUPANCY_STATUSES = EnumSet.of(
        OrderEntity.Status.confirmed, OrderEntity.Status.upcoming,
        OrderEntity.Status.completion_requested, OrderEntity.Status.completed);

    private final PartnerAdminService partners;
    private final OrderRepository orders;
    private final ServiceRepository services;
    private final HotelRoomRepository rooms;

    @Transactional(readOnly = true)
    public Report report(int days) {
        if (days != 7 && days != 30 && days != 90) {
            throw ApiException.badRequest("INVALID_PERIOD", "Chọn khoảng thời gian 7, 30 hoặc 90 ngày.");
        }
        Long partnerId = partners.myPartner().getId();
        LocalDate today = LocalDate.now(BOOKING_ZONE);
        LocalDate from = today.minusDays(days - 1L);
        LocalDate to = today.plusDays(1);
        LocalDateTime start = from.atStartOfDay();
        LocalDateTime end = to.atStartOfDay();

        List<Long> hotelIds = services.findAllByPartnerIdAndStatus(partnerId, ServiceEntity.Status.active).stream()
            .filter(service -> service.getType() == ServiceEntity.ServiceType.hotel)
            .map(ServiceEntity::getId).toList();
        List<HotelRoom> inventory = hotelIds.isEmpty() ? List.of() : rooms.findAllByServiceIdIn(hotelIds);
        Map<Long, Integer> capacityByRoom = inventory.stream()
            .filter(room -> room.getAvailable() != null && room.getAvailable() > 0)
            .collect(Collectors.toMap(HotelRoom::getId, HotelRoom::getAvailable));
        long capacityNights = capacityByRoom.values().stream().mapToLong(Integer::longValue).sum() * days;

        Map<LocalDate, Totals> daily = new LinkedHashMap<>();
        from.datesUntil(to).forEach(date -> daily.put(date, new Totals()));
        Map<Long, ServiceTotals> byService = new LinkedHashMap<>();
        Totals overall = new Totals();
        long bookedNights = 0;

        for (OrderEntity order : orders.findPartnerAnalyticsOrders(partnerId, start, end, from, to)) {
            Totals placed = order.getCreatedAt() == null ? null : daily.get(order.getCreatedAt().toLocalDate());
            Totals paid = order.getPaidAt() == null || order.getPaymentStatus() != OrderEntity.PaymentStatus.paid
                ? null : daily.get(order.getPaidAt().toLocalDate());
            if (placed != null || paid != null) {
                Totals service = byService.computeIfAbsent(order.getServiceId(),
                    id -> new ServiceTotals(order.getServiceName())).totals;
                if (placed != null) {
                    boolean cancelled = order.getStatus() == OrderEntity.Status.cancelled;
                    placed.recordOrder(cancelled);
                    service.recordOrder(cancelled);
                    overall.recordOrder(cancelled);
                }
                if (paid != null && order.getTotalPrice() != null) {
                    long amount = order.getTotalPrice();
                    paid.revenue += amount;
                    service.revenue += amount;
                    overall.revenue += amount;
                }
            }

            if (order.getRoomId() != null && capacityByRoom.containsKey(order.getRoomId())
                && OCCUPANCY_STATUSES.contains(order.getStatus())
                && order.getCheckIn() != null && order.getCheckOut() != null) {
                LocalDate overlapStart = order.getCheckIn().isAfter(from) ? order.getCheckIn() : from;
                LocalDate overlapEnd = order.getCheckOut().isBefore(to) ? order.getCheckOut() : to;
                int quantity = order.getQuantity() == null ? 1 : Math.max(1, order.getQuantity());
                bookedNights += Math.max(0, ChronoUnit.DAYS.between(overlapStart, overlapEnd)) * quantity;
            }
        }

        List<DailyRow> timeline = daily.entrySet().stream().map(entry -> new DailyRow(entry.getKey(),
            entry.getValue().revenue, entry.getValue().orders, entry.getValue().cancelled)).toList();
        List<ServiceRow> breakdown = byService.entrySet().stream().map(entry -> {
            ServiceTotals value = entry.getValue();
            return new ServiceRow(entry.getKey(), value.name, value.totals.revenue, value.totals.orders, value.totals.cancelled);
        }).sorted(Comparator.comparingLong(ServiceRow::revenue).reversed()
            .thenComparing(Comparator.comparingLong(ServiceRow::orders).reversed())).toList();
        return new Report(from, today, overall.revenue, overall.orders, overall.cancelled,
            bookedNights, capacityNights, timeline, breakdown);
    }

    private static final class Totals {
        long revenue;
        long orders;
        long cancelled;

        void recordOrder(boolean wasCancelled) {
            orders++;
            if (wasCancelled) cancelled++;
        }
    }

    private static final class ServiceTotals {
        final String name;
        final Totals totals = new Totals();

        ServiceTotals(String name) {
            this.name = name;
        }
    }

    public record Report(LocalDate from, LocalDate through, long revenue, long orders,
                         long cancelled, long bookedNights, long capacityNights,
                         List<DailyRow> daily, List<ServiceRow> services) {}

    public record DailyRow(LocalDate date, long revenue, long orders, long cancelled) {}

    public record ServiceRow(Long serviceId, String name, long revenue, long orders, long cancelled) {}
}
