package com.vintravel.modules.trips;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.OrderRepository;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/trips")
@RequiredArgsConstructor
class TripController {
    private final TripPlanRepository plans;
    private final OrderRepository orders;
    private final ServiceRepository services;
    private final UserRepository users;

    @GetMapping
    List<Summary> list() {
        return plans.findTop40ByUserIdOrderByIdDesc(CurrentUser.id()).stream()
            .map(plan -> new Summary(plan.getPublicId(), plan.getTitle())).toList();
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    Detail get(@PathVariable String id) {
        return detail(plans.findByPublicIdAndUserId(id, CurrentUser.id()).orElseThrow(TripController::notFound));
    }

    @PostMapping
    @Transactional
    Detail create(@RequestBody @Valid Create body) {
        Long userId = CurrentUser.id();
        users.findByIdForUpdate(userId).orElseThrow(TripController::notFound);
        if (plans.countByUserId(userId) >= 40) {
            throw ApiException.badRequest("TRIP_LIMIT", "Bạn đã lưu 40 lịch trình.");
        }
        TripPlan plan = new TripPlan();
        plan.setTitle(body.title().strip());
        plan.setPublicId(UUID.randomUUID().toString());
        plan.setUserId(userId);
        if (body.suggestions() != null) {
            int day = 1;
            for (String text : body.suggestions()) plan.getStops().add(stop(day++, text, null, null));
        }
        if (body.serviceIds() != null) {
            Map<String, ServiceEntity> recommended = new LinkedHashSet<>(body.serviceIds()).isEmpty() ? Map.of()
                : services.findAllByPublicIdIn(new LinkedHashSet<>(body.serviceIds())).stream()
                    .filter(service -> service.getStatus() == ServiceEntity.Status.active)
                    .collect(Collectors.toMap(ServiceEntity::getPublicId, service -> service));
            for (String serviceId : new LinkedHashSet<>(body.serviceIds())) {
                ServiceEntity service = recommended.get(serviceId);
                if (service != null) plan.getStops().add(stop(1, service.getName(), serviceId, null));
            }
        }
        return detail(plans.save(plan));
    }

    @PutMapping("/{id}")
    @Transactional
    Detail rename(@PathVariable String id, @RequestBody @Valid Rename body) {
        TripPlan plan = ownForUpdate(id);
        plan.setTitle(body.title().strip());
        return detail(plan);
    }

    @PostMapping("/{id}/stops")
    @Transactional
    Detail add(@PathVariable String id, @RequestBody @Valid AddStop body) {
        TripPlan plan = ownForUpdate(id);
        if (plan.getStops().size() >= 80) throw ApiException.badRequest("TRIP_STOP_LIMIT", "Mỗi lịch trình hỗ trợ tối đa 80 mục.");
        if (body.orderId() != null && !body.orderId().isBlank()) {
            OrderEntity order = orders.findByPublicId(body.orderId())
                .filter(item -> Objects.equals(item.getUserId(), plan.getUserId()))
                .filter(item -> item.getStatus() != OrderEntity.Status.cancelled)
                .orElseThrow(() -> ApiException.notFound("TRIP_ORDER_NOT_FOUND", "Không tìm thấy đơn đặt chỗ còn hiệu lực."));
            if (plan.getStops().stream().anyMatch(item -> order.getPublicId().equals(item.getOrderPublicId()))) {
                throw ApiException.conflict("TRIP_ORDER_EXISTS", "Đơn này đã có trong lịch trình.");
            }
            String serviceId = services.findById(order.getServiceId()).map(ServiceEntity::getPublicId).orElse(null);
            plan.getStops().add(stop(body.dayNumber(), order.getServiceName(), serviceId, order.getPublicId()));
        } else {
            if (body.title() == null || body.title().isBlank()) throw ApiException.badRequest("TRIP_STOP_TITLE", "Nhập tên hoạt động.");
            plan.getStops().add(stop(body.dayNumber(), body.title(), null, null));
        }
        return detail(plan);
    }

    @DeleteMapping("/{id}/stops/{key}")
    @Transactional
    Detail removeStop(@PathVariable String id, @PathVariable String key) {
        TripPlan plan = ownForUpdate(id);
        plan.getStops().removeIf(stop -> key.equals(stop.getKey()));
        return detail(plan);
    }

    @DeleteMapping("/{id}")
    @Transactional
    Map<String, Boolean> delete(@PathVariable String id) {
        plans.delete(ownForUpdate(id));
        return Map.of("deleted", true);
    }

    private TripPlan ownForUpdate(String id) {
        return plans.findOwnedForUpdate(id, CurrentUser.id()).orElseThrow(TripController::notFound);
    }

    private static ApiException notFound() {
        return ApiException.notFound("TRIP_NOT_FOUND", "Không tìm thấy lịch trình.");
    }

    private static TripPlan.Stop stop(int day, String title, String serviceId, String orderId) {
        TripPlan.Stop stop = new TripPlan.Stop();
        stop.setKey(UUID.randomUUID().toString());
        stop.setDayNumber(day);
        stop.setTitle(title.strip());
        stop.setServicePublicId(serviceId);
        stop.setOrderPublicId(orderId);
        return stop;
    }

    private Detail detail(TripPlan plan) {
        var serviceIds = plan.getStops().stream().map(TripPlan.Stop::getServicePublicId).filter(Objects::nonNull).distinct().toList();
        Map<String, ServiceEntity> catalog = serviceIds.isEmpty() ? Map.of() : services.findAllByPublicIdIn(serviceIds).stream()
            .collect(Collectors.toMap(ServiceEntity::getPublicId, service -> service));
        List<StopView> items = plan.getStops().stream().sorted(Comparator.comparingInt(TripPlan.Stop::getDayNumber)).map(stop -> {
            ServiceEntity service = stop.getServicePublicId() == null ? null : catalog.get(stop.getServicePublicId());
            return new StopView(stop.getKey(), stop.getDayNumber(), stop.getTitle(), stop.getServicePublicId(),
                stop.getOrderPublicId(), service == null ? null : service.getLatitude(), service == null ? null : service.getLongitude());
        }).toList();
        return new Detail(plan.getPublicId(), plan.getTitle(), items);
    }

    record Create(@NotBlank @Size(max = 120) String title,
                  @Size(max = 21) List<@NotBlank @Size(max = 650) String> suggestions,
                  @Size(max = 10) List<@NotBlank @Size(max = 36) String> serviceIds) {}
    record Rename(@NotBlank @Size(max = 120) String title) {}
    record AddStop(@NotNull @Min(1) @Max(30) Integer dayNumber, @Size(max = 650) String title, @Size(max = 36) String orderId) {}
    record Summary(String publicId, String title) {}
    record Detail(String publicId, String title, List<StopView> stops) {}
    record StopView(String key, int dayNumber, String title, String servicePublicId, String orderPublicId,
                    BigDecimal latitude, BigDecimal longitude) {}
}
