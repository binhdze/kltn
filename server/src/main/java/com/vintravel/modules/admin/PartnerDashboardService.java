package com.vintravel.modules.admin;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.OrderRepository;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.payouts.PayoutRequestEntity;
import com.vintravel.modules.payouts.PayoutRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PartnerDashboardService {

    private final PartnerRepository partnerRepo;
    private final OrderRepository orderRepo;
    private final ServiceRepository serviceRepo;
    private final PayoutRequestRepository payoutRepo;

    public Map<String, Object> dashboard(String period) {
        Long userId = CurrentUser.id();
        // Admin (superuser) xem tổng quan toàn hệ thống — không filter theo partner.
        if (CurrentUser.isAdmin()) {
            return dashboardForAdmin(userId, period);
        }
        var partner = partnerRepo.findByUserId(userId)
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Tài khoản chưa đăng ký đối tác"));
        return dashboardForPartner(partner.getId(), period);
    }

    private Map<String, Object> dashboardForAdmin(Long adminUserId, String period) {
        List<OrderEntity> allOrders = orderRepo.findAll();
        long totalRevenue = allOrders.stream()
            .filter(order -> order.getPaymentStatus() == OrderEntity.PaymentStatus.paid)
            .mapToLong(OrderEntity::getTotalPrice)
            .sum();
        long pendingOrders = allOrders.stream()
            .filter(order -> order.getStatus() == OrderEntity.Status.pending)
            .count();

        Map<String, Long> revenueByDay = new LinkedHashMap<>();
        LocalDateTime from = rangeStart(period);
        allOrders.stream()
            .filter(order -> order.getPaymentStatus() == OrderEntity.PaymentStatus.paid)
            .filter(order -> order.getPaidAt() != null && !order.getPaidAt().isBefore(from))
            .forEach(order -> revenueByDay.merge(order.getPaidAt().toLocalDate().toString(), order.getTotalPrice(), Long::sum));
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("scope", "all_partners");
        result.put("totalPartners", partnerRepo.count());
        result.put("totalServices", serviceRepo.count());
        result.put("totalOrders", allOrders.size());
        result.put("pendingOrders", pendingOrders);
        result.put("totalRevenue", totalRevenue);
        result.put("revenueByDay", revenueByDay);
        result.put("period", period);
        return result;
    }

    private Map<String, Object> dashboardForPartner(Long partnerId, String period) {
        var partner = partnerRepo.findById(partnerId)
            .orElseThrow(() -> ApiException.notFound("PARTNER_NOT_FOUND", "Không tìm thấy đối tác"));
        List<OrderEntity> orders = orderRepo.findAllByPartnerIdOrderByCreatedAtDesc(partnerId);

        long totalRevenue = orders.stream()
            .filter(order -> order.getPaymentStatus() == OrderEntity.PaymentStatus.paid)
            .mapToLong(OrderEntity::getTotalPrice)
            .sum();
        long pendingOrders = orders.stream()
            .filter(order -> order.getStatus() == OrderEntity.Status.pending)
            .count();
        long paidCount = orders.stream()
            .filter(order -> order.getPaymentStatus() == OrderEntity.PaymentStatus.paid)
            .count();

        // Build chart data
        List<Map<String, Object>> chartData = buildChartData(orders, period);

        // Recent payouts (đã duyệt hoặc chờ duyệt)
        List<PayoutRequestEntity> payouts = payoutRepo.findAllByPartnerIdOrderByCreatedAtDesc(partnerId);
        List<Map<String, Object>> payoutsDto = new ArrayList<>();
        for (PayoutRequestEntity p : payouts.stream().limit(10).toList()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", p.getPublicId());
            row.put("amount", p.getAmount());
            row.put("status", p.getStatus() == null ? "pending" : p.getStatus().name());
            row.put("method", "Chuyển khoản");
            row.put("createdAt", p.getCreatedAt() == null ? null : p.getCreatedAt().toString());
            row.put("paidAt", p.getProcessedAt() == null ? null : p.getProcessedAt().toString());
            payoutsDto.add(row);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("scope", "partner");
        result.put("totalServices", serviceRepo.countByPartnerId(partnerId));
        result.put("totalOrders", orders.size());
        result.put("paidOrders", paidCount);
        result.put("pendingOrders", pendingOrders);
        result.put("totalRevenue", totalRevenue);
        result.put("averageOrder", orders.isEmpty() ? 0 : totalRevenue / Math.max(paidCount, 1));
        result.put("averageRating", partner.getRating() == null ? 0 : partner.getRating());
        result.put("recentOrders", orders.stream().limit(5).toList());
        result.put("chartData", chartData);
        result.put("payouts", payoutsDto);
        result.put("period", period);
        return result;
    }

    /**
     * Chart data theo period — fill missing keys để chart không bị trống bar.
     */
    private List<Map<String, Object>> buildChartData(List<OrderEntity> orders, String period) {
        String p = period == null ? "month" : period;
        java.util.function.Function<LocalDateTime, String> grouper;
        int slots;
        java.util.function.Function<LocalDateTime, String> keyBuilder;
        if ("week".equals(p) || "7d".equals(p)) {
            grouper = t -> t.toLocalDate().toString();
            slots = 7;
            keyBuilder = d -> d.toLocalDate().toString();
        } else if ("month".equals(p) || "30d".equals(p)) {
            grouper = t -> t.toLocalDate().toString();
            slots = 30;
            keyBuilder = d -> d.toLocalDate().toString();
        } else if ("quarter".equals(p) || "90d".equals(p)) {
            grouper = t -> t.toLocalDate().with(java.time.DayOfWeek.MONDAY).toString();
            slots = 12;
            keyBuilder = d -> d.toLocalDate().with(java.time.DayOfWeek.MONDAY).toString();
        } else { // year
            grouper = t -> t.getYear() + "-" + String.format("%02d", t.getMonthValue());
            slots = 12;
            keyBuilder = d -> d.getYear() + "-" + String.format("%02d", d.getMonthValue());
        }

        LocalDateTime from = rangeStart(p);
        Map<String, Long> grouped = new LinkedHashMap<>();
        for (OrderEntity o : orders) {
            if (o.getPaidAt() == null || o.getPaymentStatus() != OrderEntity.PaymentStatus.paid) continue;
            if (o.getPaidAt().isBefore(from)) continue;
            grouped.merge(grouper.apply(o.getPaidAt()), o.getTotalPrice(), Long::sum);
        }

        // Fill zeros
        List<Map<String, Object>> out = new ArrayList<>();
        java.time.LocalDate today = LocalDate.now();
        if ("week".equals(p) || "7d".equals(p)) {
            for (int i = slots - 1; i >= 0; i--) {
                String key = today.minusDays(i).toString();
                appendChartRow(out, key, grouped.getOrDefault(key, 0L));
            }
        } else if ("month".equals(p) || "30d".equals(p)) {
            for (int i = slots - 1; i >= 0; i--) {
                String key = today.minusDays(i).toString();
                appendChartRow(out, key, grouped.getOrDefault(key, 0L));
            }
        } else if ("quarter".equals(p) || "90d".equals(p)) {
            for (int i = slots - 1; i >= 0; i--) {
                String key = today.minusWeeks(i).with(java.time.DayOfWeek.MONDAY).toString();
                appendChartRow(out, key, grouped.getOrDefault(key, 0L));
            }
        } else {
            for (int i = slots - 1; i >= 0; i--) {
                java.time.LocalDate m = today.minusMonths(i);
                String key = m.getYear() + "-" + String.format("%02d", m.getMonthValue());
                appendChartRow(out, key, grouped.getOrDefault(key, 0L));
            }
        }
        return out;
    }

    private void appendChartRow(List<Map<String, Object>> out, String key, long value) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("date", key);
        row.put("value", value);
        out.add(row);
    }

    private LocalDateTime rangeStart(String period) {
        LocalDateTime now = LocalDateTime.now();
        return switch (period == null ? "month" : period) {
            case "week", "7d" -> now.minusDays(7);
            case "quarter", "90d" -> now.minusDays(84); // 12 tuần
            case "year" -> now.minusYears(1);
            default -> now.minusDays(30);
        };
    }
}
