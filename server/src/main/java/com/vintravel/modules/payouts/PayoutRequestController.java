package com.vintravel.modules.payouts;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class PayoutRequestController {

    private final PayoutRequestService service;
    private final WalletService walletService;

    // ============ Partner ============
    @GetMapping("/partner/payouts")
    public List<PayoutRequestEntity> partnerList() {
        return service.partnerList();
    }

    @GetMapping("/partner/payouts/balance")
    public PayoutRequestService.BalanceResponse partnerBalance() {
        return service.partnerBalance();
    }

    @PostMapping("/partner/payouts")
    public PayoutRequestEntity partnerCreate(@RequestBody PayoutRequestEntity body) {
        return service.partnerCreate(body);
    }

    // ============ Partner Wallet (ledger) ============
    @GetMapping("/partner/wallet")
    public WalletService.WalletSnapshot walletSnapshot() {
        return walletService.snapshot();
    }

    @GetMapping("/partner/wallet/transactions")
    public List<PartnerWalletTransactionEntity> walletTransactions() {
        return walletService.myLedger();
    }

    // ============ Admin ============
    // Admin withdrawals đã được expose qua WithdrawalAliasController
    // (/admin/withdrawals + /admin/withdrawals/{publicId}/status) — trả wrapper
    // {success, data:{withdrawals, stats}} đồng bộ với FE AdminWithdrawals.jsx.
}
