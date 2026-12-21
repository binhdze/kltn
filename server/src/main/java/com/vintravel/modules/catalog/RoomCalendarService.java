package com.vintravel.modules.catalog;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.BookingHold;
import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.OrderRepository;
import com.vintravel.modules.partners.PartnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RoomCalendarService {
    private static final List<OrderEntity.Status> RESERVING = List.of(
        OrderEntity.Status.pending, OrderEntity.Status.confirmed,
        OrderEntity.Status.upcoming, OrderEntity.Status.completion_requested);
    public static final int MAX_NIGHTS = 180;

    private final HotelRoomDayRepository overrides;
    private final HotelRoomRepository rooms;
    private final ServiceRepository services;
    private final PartnerRepository partners;
    private final OrderRepository orders;

    public List<Night> nights(HotelRoom room, LocalDate from, LocalDate to) {
        validateRange(from, to);
        List<HotelRoomDay> rules = overrides.findAllByRoomIdAndNightGreaterThanEqualAndNightLessThan(room.getId(), from, to);
        List<OrderEntity> reservations = orders.findRoomReservations(room.getId(), from, to,
            LocalDateTime.now().minusMinutes(BookingHold.MINUTES), RESERVING);
        return buildNights(room, from, to, rules, reservations);
    }

    private static List<Night> buildNights(HotelRoom room, LocalDate from, LocalDate to,
                                          List<HotelRoomDay> ruleList, List<OrderEntity> reservations) {
        Map<LocalDate, HotelRoomDay> rules = ruleList.stream().collect(Collectors.toMap(HotelRoomDay::getNight, day -> day));
        return from.datesUntil(to).map(date -> {
            HotelRoomDay rule = rules.get(date);
            Integer customCapacity = rule == null ? null : rule.getCapacity();
            Long customPrice = rule == null ? null : rule.getNightlyPrice();
            int capacity = customCapacity == null ? baseCapacity(room) : Math.min(baseCapacity(room), customCapacity);
            int booked = reservations.stream().filter(order -> !order.getCheckIn().isAfter(date) && order.getCheckOut().isAfter(date))
                .mapToInt(order -> order.getQuantity() == null ? 1 : order.getQuantity()).sum();
            return new Night(date, capacity, booked, Math.max(0, capacity - booked),
                customPrice == null ? room.getPrice() : customPrice, customCapacity, customPrice);
        }).toList();
    }

    public long quote(HotelRoom room, LocalDate from, LocalDate to, int quantity) {
        if (from == null || to == null) throw ApiException.badRequest("DATES_REQUIRED", "Vui lòng chọn ngày nhận và trả phòng.");
        if (from.isBefore(LocalDate.now())) throw ApiException.badRequest("PAST_DATE", "Không thể đặt phòng cho ngày đã qua.");
        long total = 0;
        for (Night night : nights(room, from, to)) {
            if (night.remaining() < quantity) throw ApiException.badRequest("ROOM_UNAVAILABLE",
                "Ngày " + night.date() + " chỉ còn " + night.remaining() + " phòng trống.");
            total = Math.addExact(total, Math.multiplyExact(night.nightlyPrice(), (long) quantity));
        }
        return total;
    }

    @Transactional(readOnly = true)
    public List<Offer> offers(List<String> ids, LocalDate from, LocalDate to, int quantity, int guests) {
        validateRange(from, to);
        if (from.isBefore(LocalDate.now()) || ids.size() > 100 || quantity < 1 || quantity > 100 || guests < 1 || guests > 1000) {
            throw ApiException.badRequest("INVALID_OFFER_FILTER", "Kiểm tra lại số phòng và khoảng ngày tìm kiếm.");
        }
        Map<Long, String> hotels = services.findAllByPublicIdIn(ids).stream()
            .filter(service -> service.getType() == ServiceEntity.ServiceType.hotel && service.getStatus() == ServiceEntity.Status.active)
            .collect(Collectors.toMap(ServiceEntity::getId, ServiceEntity::getPublicId));
        if (hotels.isEmpty()) return List.of();
        List<HotelRoom> matchingRooms = rooms.findAllByServiceIdIn(hotels.keySet()).stream()
            .filter(room -> baseCapacity(room) >= quantity && room.getPrice() != null && room.getPrice() >= 0)
            .filter(room -> room.getMaxGuests() == null || ((long) room.getMaxGuests() * quantity) >= guests)
            .toList();
        if (matchingRooms.isEmpty()) return List.of();
        List<Long> roomIds = matchingRooms.stream().map(HotelRoom::getId).toList();
        var rules = overrides.findAllByRoomIdInAndNightGreaterThanEqualAndNightLessThan(roomIds, from, to)
            .stream().collect(Collectors.groupingBy(HotelRoomDay::getRoomId));
        var reservations = orders.findRoomReservationsForCalendar(roomIds, from, to,
            LocalDateTime.now().minusMinutes(BookingHold.MINUTES), RESERVING).stream()
            .collect(Collectors.groupingBy(OrderEntity::getRoomId));
        var best = new java.util.LinkedHashMap<String, Offer>();
        for (HotelRoom room : matchingRooms) {
            List<Night> nights = buildNights(room, from, to, rules.getOrDefault(room.getId(), List.of()),
                reservations.getOrDefault(room.getId(), List.of()));
            if (nights.stream().anyMatch(night -> night.remaining() < quantity)) continue;
            long total = nights.stream().mapToLong(night -> night.nightlyPrice() * quantity).sum();
            String id = hotels.get(room.getServiceId());
            Offer next = new Offer(id, room.getId(), total, Math.round((double) total / nights.size() / quantity));
            best.merge(id, next, (a, b) -> a.total() <= b.total() ? a : b);
        }
        return List.copyOf(best.values());
    }

    public List<Night> partnerCalendar(long roomId, LocalDate from, LocalDate to) {
        return nights(ownRoom(rooms.findById(roomId).orElse(null)), from, to);
    }

    @Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public List<Night> update(long roomId, Update input) {
        HotelRoom room = ownRoom(rooms.findByIdForUpdate(roomId).orElse(null));
        validateRange(input.from(), input.to());
        if (input.from().isBefore(LocalDate.now())) {
            throw ApiException.badRequest("PAST_DATE", "Chỉ sửa được ngày hiện tại trở đi.");
        }
        if (input.capacity() != null && (input.capacity() < 0 || input.capacity() > baseCapacity(room))) {
            throw ApiException.badRequest("INVALID_CAPACITY", "Số phòng mở bán phải từ 0 đến " + baseCapacity(room) + ".");
        }
        if (input.nightlyPrice() != null && (input.nightlyPrice() < 1 || input.nightlyPrice() > 1_000_000_000L)) {
            throw ApiException.badRequest("INVALID_PRICE", "Giá theo đêm phải từ 1 đến 1 tỷ đồng.");
        }

        int proposed = input.capacity() == null ? baseCapacity(room) : input.capacity();
        nights(room, input.from(), input.to()).stream().filter(night -> night.reserved() > proposed).findFirst().ifPresent(night -> {
            throw ApiException.conflict("ROOM_ALREADY_RESERVED", "Ngày " + night.date() + " đã có " + night.reserved() + " phòng giữ chỗ.");
        });
        Map<LocalDate, HotelRoomDay> current = overrides
            .findAllByRoomIdAndNightGreaterThanEqualAndNightLessThan(roomId, input.from(), input.to())
            .stream().collect(Collectors.toMap(HotelRoomDay::getNight, day -> day));
        for (LocalDate date : input.from().datesUntil(input.to()).toList()) {
            HotelRoomDay rule = current.get(date);
            if (input.capacity() == null && input.nightlyPrice() == null) {
                if (rule != null) overrides.delete(rule);
            } else {
                if (rule == null) {
                    rule = new HotelRoomDay();
                    rule.setRoomId(roomId);
                    rule.setNight(date);
                }
                rule.setCapacity(input.capacity());
                rule.setNightlyPrice(input.nightlyPrice());
                overrides.save(rule);
            }
        }
        return nights(room, input.from(), input.to());
    }

    private HotelRoom ownRoom(HotelRoom room) {
        if (room == null) throw ApiException.notFound("ROOM_NOT_FOUND", "Không tìm thấy phòng.");
        Long partnerId = partners.findByUserId(CurrentUser.id()).map(partner -> partner.getId()).orElse(null);
        ServiceEntity service = services.findById(room.getServiceId())
            .orElseThrow(() -> ApiException.notFound("SERVICE_NOT_FOUND", "Không tìm thấy khách sạn."));
        if (partnerId == null || !Objects.equals(partnerId, service.getPartnerId())) {
            throw ApiException.forbidden("NOT_ROOM_OWNER", "Bạn chỉ được quản lý phòng của đối tác mình.");
        }
        return room;
    }

    private static int baseCapacity(HotelRoom room) {
        return room.getAvailable() == null ? 0 : Math.max(0, room.getAvailable());
    }

    private static void validateRange(LocalDate from, LocalDate to) {
        if (from == null || to == null || !to.isAfter(from) || to.isAfter(from.plusDays(MAX_NIGHTS))) {
            throw ApiException.badRequest("INVALID_RANGE", "Chọn khoảng thời gian từ 1 đến 180 đêm.");
        }
    }

    public record Night(LocalDate date, int capacity, int reserved, int remaining, long nightlyPrice,
                        Integer capacityOverride, Long priceOverride) {}
    public record Update(LocalDate from, LocalDate to, Integer capacity, Long nightlyPrice) {}
    public record Offer(String servicePublicId, long roomId, long total, long averageNightlyPrice) {}
}
