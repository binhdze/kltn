package com.vintravel.modules.bookings;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
class OrderCheckInController {
    private final OrderCheckInService checkIn;

    @PostMapping("/orders/{orderId}/check-in/pass")
    ResponseEntity<OrderCheckInService.Pass> issue(@PathVariable String orderId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(checkIn.issue(orderId));
    }

    @PostMapping("/partner/check-in")
    @PreAuthorize("hasRole('PARTNER')")
    OrderCheckInService.Result redeem(@Valid @RequestBody Scan input) {
        return checkIn.redeem(input.code());
    }

    record Scan(@NotBlank @Size(max = 80) String code) {}
}
