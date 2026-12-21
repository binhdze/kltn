package com.vintravel.modules.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class AdminDashboardController {

    private final AdminDashboardService adminService;
    private final PartnerDashboardService partnerService;
    private final PartnerAnalyticsService partnerAnalytics;

    @GetMapping("/admin/dashboard")
    public Map<String, Object> dashboard(@RequestParam(required = false, defaultValue = "month") String period) {
        return adminService.dashboard(period);
    }

    @GetMapping("/partner/dashboard")
    public Map<String, Object> partnerDashboard(
            @RequestParam(required = false, defaultValue = "month") String period) {
        return partnerService.dashboard(period);
    }

    @GetMapping("/partner/analytics")
    public PartnerAnalyticsService.Report partnerAnalytics(@RequestParam(defaultValue = "30") int days) {
        return partnerAnalytics.report(days);
    }
}
