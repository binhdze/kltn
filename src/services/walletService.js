// =====================================================
// Wallet Service - VinTravel
// Gọi các endpoint ví Partner:
//   GET  /partner/wallet            → WalletSnapshot { balance, pendingWithdrawal, lifetimeSettlement, ... }
//   GET  /partner/wallet/transactions → Ledger rows (OrderSettlement, Withdrawal, Refund, Adjustment)
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const walletService = {
  /** Ví hiện tại của partner đang login */
  snapshot: () =>
    httpClient.get('/partner/wallet').then((r) => getData(r)),

  /** Lịch sử giao dịch ví (mới nhất trước) */
  transactions: () =>
    httpClient.get('/partner/wallet/transactions').then((r) => getData(r)),
};
