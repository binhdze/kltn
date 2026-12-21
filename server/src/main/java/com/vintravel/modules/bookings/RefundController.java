package com.vintravel.modules.bookings;

import com.vintravel.modules.bookings.dto.RefundDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class RefundController {

    private final RefundService service;

    @PostMapping("/refunds")
    public RefundEntity userRequest(@RequestBody RefundService.CreateRefundRequest body) {
        return service.request(body);
    }

    @GetMapping("/refunds/me")
    public List<RefundEntity> myRefunds() {
        return service.myRefunds();
    }

    @GetMapping("/admin/refunds")
    public Map<String, Object> adminList(@RequestParam(required = false) String status,
                                         @RequestParam(required = false) String search) {
        List<RefundDTO> all = service.adminList();
        String query = search == null ? "" : search.trim().toLowerCase();
        List<RefundDTO> filtered = all.stream().filter(refund -> {
            if (status != null && !status.isBlank() && !"all".equalsIgnoreCase(status)
                && !status.equalsIgnoreCase(refund.status())) return false;
            if (query.isBlank()) return true;
            return contains(refund.orderCode(), query)
                || contains(refund.userName(), query)
                || contains(refund.serviceName(), query);
        }).toList();
        Map<String, Object> stats = Map.of(
            "total", all.size(),
            "pending", count(all, "pending"),
            "approved", count(all, "approved"),
            "rejected", count(all, "rejected"),
            "completed", count(all, "completed"),
            "totalAmount", all.stream().mapToLong(r -> r.amount() == null ? 0L : r.amount()).sum(),
            "pendingAmount", all.stream().filter(r -> "pending".equalsIgnoreCase(r.status()))
                .mapToLong(r -> r.amount() == null ? 0L : r.amount()).sum()
        );
        return Map.of("refunds", filtered, "stats", stats);
    }

    @PutMapping("/admin/refunds/{publicId}")
    public RefundEntity adminUpdate(@PathVariable String publicId,
                                    @RequestBody Map<String, String> body) {
        RefundEntity.Status st = RefundEntity.Status.valueOf(body.getOrDefault("status", "pending"));
        return service.adminUpdate(publicId, st, body.get("adminNote"));
    }

    private static boolean contains(String value, String query) {
        return value != null && value.toLowerCase().contains(query);
    }

    private static long count(List<RefundDTO> refunds, String status) {
        return refunds.stream().filter(r -> status.equalsIgnoreCase(r.status())).count();
    }
}
