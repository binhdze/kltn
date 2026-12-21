package com.vintravel.modules.admin;

import com.vintravel.modules.bookings.OrderEntity;
import com.vintravel.modules.bookings.OrderRepository;
import com.vintravel.modules.bookings.RefundRepository;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.reviews.ReviewRepository;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminDashboardService {

    private final UserRepository userRepo;
    private final PartnerRepository partnerRepo;
    private final OrderRepository orderRepo;
    private final RefundRepository refundRepo;
    private final ServiceRepository serviceRepo;
    private final ReviewRepository reviewRepo;

    public Map<String, Object> dashboard(String period) {
        Map<String, Object> result = new LinkedHashMap<>();

        // ============ USERS ============
        List<User> users = userRepo.findAll();
        Map<String, Object> userStats = new LinkedHashMap<>();
        userStats.put("total", users.size());
        userStats.put("active", users.stream().filter(u -> u.getStatus() == User.Status.active).count());
        userStats.put("banned", users.stream().filter(u -> u.getStatus() == User.Status.banned).count());
        userStats.put("partners", users.stream().filter(u -> u.getRole() == User.Role.partner).count());
        LocalDateTime sevenDaysAgo = LocalDateTime.now().minusDays(7);
        userStats.put("newThisWeek",
            users.stream().filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isAfter(sevenDaysAgo)).count());
        result.put("users", userStats);

        // ============ PARTNERS ============
        var partners = partnerRepo.findAll();
        Map<String, Object> partnerStats = new LinkedHashMap<>();
        partnerStats.put("total", partners.size());
        partnerStats.put("approved", partners.stream().filter(p -> p.getStatus() == com.vintravel.modules.partners.Partner.Status.approved).count());
        partnerStats.put("pending",  partners.stream().filter(p -> p.getStatus() == com.vintravel.modules.partners.Partner.Status.pending).count());
        partnerStats.put("rejected", partners.stream().filter(p -> p.getStatus() == com.vintravel.modules.partners.Partner.Status.rejected).count());
        result.put("partners", partnerStats);

        // ============ ORDERS ============
        var orders = orderRepo.findAll();
        Map<String, Object> orderStats = new LinkedHashMap<>();
        orderStats.put("total",     orders.size());
        orderStats.put("pending",   orders.stream().filter(o -> o.getStatus() == OrderEntity.Status.pending).count());
        orderStats.put("confirmed", orders.stream().filter(o -> o.getStatus() == OrderEntity.Status.confirmed).count());
        orderStats.put("upcoming",  orders.stream().filter(o -> o.getStatus() == OrderEntity.Status.upcoming).count());
        orderStats.put("completed", orders.stream().filter(o -> o.getStatus() == OrderEntity.Status.completed).count());
        orderStats.put("cancelled", orders.stream().filter(o -> o.getStatus() == OrderEntity.Status.cancelled).count());
        result.put("orders", orderStats);

        // ============ REVENUE ============
        long totalRevenue = orders.stream()
            .filter(o -> o.getPaymentStatus() == OrderEntity.PaymentStatus.paid)
            .mapToLong(OrderEntity::getTotalPrice).sum();
        long paidCount = orders.stream()
            .filter(o -> o.getPaymentStatus() == OrderEntity.PaymentStatus.paid).count();
        Map<String, Object> revenueStats = new LinkedHashMap<>();
        revenueStats.put("total", totalRevenue);
        revenueStats.put("ordersCount", paidCount);

        // Chart data theo period — tuần: theo ngày; tháng/quý/năm: theo tháng
        List<Map<String, Object>> chartData = buildChartData(orders, period);
        revenueStats.put("chartData", chartData);

        // Growth: so sánh với cùng kỳ trước
        revenueStats.put("growth", growthPercent(orders, period));

        Map<String, Long> byMonth = new LinkedHashMap<>();
        for (OrderEntity o : orders) {
            if (o.getPaidAt() != null && o.getPaymentStatus() == OrderEntity.PaymentStatus.paid) {
                String key = o.getPaidAt().getYear() + "-" + String.format("%02d", o.getPaidAt().getMonthValue());
                byMonth.merge(key, o.getTotalPrice(), Long::sum);
            }
        }
        revenueStats.put("byMonth", byMonth);
        result.put("revenue", revenueStats);

        // ============ SERVICES ============
        var services = serviceRepo.findAll();
        Map<String, Object> serviceStats = new LinkedHashMap<>();
        serviceStats.put("total",    services.size());
        serviceStats.put("hotels",   services.stream().filter(s -> s.getType() == com.vintravel.modules.catalog.ServiceEntity.ServiceType.hotel).count());
        serviceStats.put("tours",    services.stream().filter(s -> s.getType() == com.vintravel.modules.catalog.ServiceEntity.ServiceType.tour).count());
        serviceStats.put("activities", services.stream().filter(s -> s.getType() == com.vintravel.modules.catalog.ServiceEntity.ServiceType.activity).count());
        serviceStats.put("combos",   services.stream().filter(s -> s.getType() == com.vintravel.modules.catalog.ServiceEntity.ServiceType.combo).count());
        serviceStats.put("transports", services.stream().filter(s ->
            s.getType() == com.vintravel.modules.catalog.ServiceEntity.ServiceType.flight
            || s.getType() == com.vintravel.modules.catalog.ServiceEntity.ServiceType.train
            || s.getType() == com.vintravel.modules.catalog.ServiceEntity.ServiceType.bus).count());
        serviceStats.put("active",   services.stream().filter(s -> s.getStatus() == com.vintravel.modules.catalog.ServiceEntity.Status.active).count());
        serviceStats.put("pending",  services.stream().filter(s -> s.getStatus() == com.vintravel.modules.catalog.ServiceEntity.Status.pending).count());
        result.put("services", serviceStats);

        // ============ REVIEWS ============
        result.put("reviews", Map.of("total", reviewRepo.count()));

        // ============ REFUNDS ============
        result.put("refunds", Map.of("total", refundRepo.count()));

        // ============ TOP PARTNERS (theo doanh thu paid) ============
        Map<Long, long[]> aggByPartner = new HashMap<>(); // [revenue, orderCount]
        for (OrderEntity o : orders) {
            if (o.getPaymentStatus() != OrderEntity.PaymentStatus.paid) continue;
            if (o.getPartnerId() == null) continue;
            long[] arr = aggByPartner.computeIfAbsent(o.getPartnerId(), k -> new long[]{0, 0});
            arr[0] += o.getTotalPrice();
            arr[1] += 1;
        }
        List<Map<String, Object>> topPartners = new ArrayList<>();
        for (Map.Entry<Long, long[]> e : aggByPartner.entrySet()) {
            var p = partnerRepo.findById(e.getKey()).orElse(null);
            if (p == null) continue;
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", p.getPublicId());
            row.put("name", p.getCompanyName());
            row.put("revenue", e.getValue()[0]);
            row.put("orders", e.getValue()[1]);
            row.put("services", (int) serviceRepo.countByPartnerId(e.getKey()));
            topPartners.add(row);
        }
        topPartners.sort(Comparator.comparingLong((Map<String, Object> m) -> (long) m.get("revenue")).reversed());
        Map<String, Object> partnersTop = new LinkedHashMap<>();
        partnersTop.put("topPartners", topPartners.stream().limit(5).toList());
        result.put("partners", partnerStats); // ghi đè partners block với top list
        result.put("partnersTop", partnersTop);

        // ============ CONVERSION RATE ============
        long totalBookings = orders.size();
        long successfulBookings = orders.stream()
            .filter(o -> o.getStatus() == OrderEntity.Status.confirmed
                      || o.getStatus() == OrderEntity.Status.upcoming
                      || o.getStatus() == OrderEntity.Status.completed
                      || o.getPaymentStatus() == OrderEntity.PaymentStatus.paid)
            .count();
        double rate = totalBookings == 0 ? 0 : Math.round((successfulBookings * 1000.0) / totalBookings) / 10.0;
        result.put("conversions", Map.of("rate", rate, "total", totalBookings, "successful", successfulBookings));

        result.put("period", period != null ? period : "month");
        return result;
    }

    /**
     * Build chart data theo yêu cầu:
     *  - week: 7 ngày gần nhất (date, value)
     *  - month: 30 ngày gần nhất
     *  - quarter: 12 tuần gần nhất
     *  - year: 12 tháng gần nhất
     */
    private List<Map<String, Object>> buildChartData(List<OrderEntity> orders, String period) {
        List<Map<String, Object>> out = new ArrayList<>();
        String p = period == null ? "month" : period;
        if ("week".equals(p) || "7d".equals(p)) {
            Map<String, Long> byDay = new LinkedHashMap<>();
            LocalDate today = LocalDate.now();
            for (int i = 6; i >= 0; i--) byDay.put(today.minusDays(i).toString(), 0L);
            for (OrderEntity o : orders) {
                if (o.getPaidAt() == null || o.getPaymentStatus() != OrderEntity.PaymentStatus.paid) continue;
                String k = o.getPaidAt().toLocalDate().toString();
                byDay.merge(k, o.getTotalPrice(), Long::sum);
            }
            byDay.forEach((date, value) -> {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("date", date);
                row.put("value", value);
                out.add(row);
            });
        } else if ("month".equals(p) || "30d".equals(p)) {
            Map<String, Long> byDay = new LinkedHashMap<>();
            LocalDate today = LocalDate.now();
            for (int i = 29; i >= 0; i--) byDay.put(today.minusDays(i).toString(), 0L);
            for (OrderEntity o : orders) {
                if (o.getPaidAt() == null || o.getPaymentStatus() != OrderEntity.PaymentStatus.paid) continue;
                String k = o.getPaidAt().toLocalDate().toString();
                byDay.merge(k, o.getTotalPrice(), Long::sum);
            }
            byDay.forEach((date, value) -> {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("date", date);
                row.put("value", value);
                out.add(row);
            });
        } else if ("quarter".equals(p) || "90d".equals(p)) {
            Map<String, Long> byWeek = new LinkedHashMap<>();
            LocalDate today = LocalDate.now();
            for (int i = 11; i >= 0; i--) byWeek.put(today.minusWeeks(i).toString(), 0L);
            for (OrderEntity o : orders) {
                if (o.getPaidAt() == null || o.getPaymentStatus() != OrderEntity.PaymentStatus.paid) continue;
                String k = o.getPaidAt().toLocalDate().toString();
                byWeek.merge(k, o.getTotalPrice(), Long::sum);
            }
            byWeek.forEach((date, value) -> {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("date", date);
                row.put("value", value);
                out.add(row);
            });
        } else { // year
            Map<String, Long> byMonth = new LinkedHashMap<>();
            LocalDate today = LocalDate.now();
            for (int i = 11; i >= 0; i--) {
                LocalDate m = today.minusMonths(i);
                byMonth.put(m.getYear() + "-" + String.format("%02d", m.getMonthValue()), 0L);
            }
            for (OrderEntity o : orders) {
                if (o.getPaidAt() == null || o.getPaymentStatus() != OrderEntity.PaymentStatus.paid) continue;
                String k = o.getPaidAt().getYear() + "-" + String.format("%02d", o.getPaidAt().getMonthValue());
                byMonth.merge(k, o.getTotalPrice(), Long::sum);
            }
            byMonth.forEach((date, value) -> {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("date", date);
                row.put("value", value);
                out.add(row);
            });
        }
        return out;
    }

    /**
     * So sánh doanh thu paid trong period hiện tại với cùng độ dài trước đó, trả về % tăng trưởng.
     */
    private double growthPercent(List<OrderEntity> orders, String period) {
        String p = period == null ? "month" : period;
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime from;
        switch (p) {
            case "week", "7d" -> from = now.minusDays(7);
            case "quarter", "90d" -> from = now.minusDays(90);
            case "year" -> from = now.minusYears(1);
            default -> from = now.minusDays(30);
        }
        long durationDays = java.time.Duration.between(from, now).toDays();
        LocalDateTime prevFrom = from.minusDays(durationDays);

        long current = orders.stream()
            .filter(o -> o.getPaidAt() != null && o.getPaymentStatus() == OrderEntity.PaymentStatus.paid)
            .filter(o -> !o.getPaidAt().isBefore(from))
            .mapToLong(OrderEntity::getTotalPrice).sum();
        long previous = orders.stream()
            .filter(o -> o.getPaidAt() != null && o.getPaymentStatus() == OrderEntity.PaymentStatus.paid)
            .filter(o -> !o.getPaidAt().isBefore(prevFrom) && o.getPaidAt().isBefore(from))
            .mapToLong(OrderEntity::getTotalPrice).sum();
        if (previous == 0) return current > 0 ? 100.0 : 0.0;
        return Math.round(((current - previous) * 1000.0) / previous) / 10.0;
    }
}
