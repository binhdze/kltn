package com.vintravel.modules.payouts;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * BankController — cung cấp API cho form rút tiền của Partner.
 *
 * Endpoints:
 *   GET /api/banks/supported              — danh sách NH (populate select)
 *   GET /api/banks/verify?bin=&accountNumber= — verify tài khoản (proxy VietQR)
 *
 * Yêu cầu đăng nhập (bất kỳ role nào cũng truy cập được) — vì đây là lookup
 * công khai, không chứa thông tin nhạy cảm.
 */
@RestController
@RequestMapping("/banks")
@RequiredArgsConstructor
public class BankController {

    private final BankService bankService;

    @GetMapping("/supported")
    public Map<String, Object> supportedBanks() {
        List<Map<String, Object>> banks = bankService.supportedBanks();
        return Map.of(
            "success", true,
            "data", banks,
            "count", banks.size()
        );
    }

    @GetMapping("/verify")
    public Map<String, Object> verify(@RequestParam String bin,
                                      @RequestParam String accountNumber) {
        BankService.VerifyResult r = bankService.verify(bin, accountNumber);
        return Map.of(
            "success", true,
            "data", Map.of(
                "valid", r.valid(),
                "accountHolder", r.accountHolder() != null ? r.accountHolder() : "",
                "message", r.message()
            )
        );
    }
}
