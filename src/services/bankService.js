// =====================================================
// Bank Service - VinTravel
// Gọi các endpoint ngân hàng:
//   GET /banks/supported  → { success, data: [{bin, name, code, shortName}], count }
//   GET /banks/verify?bin=&accountNumber= → { success, data: {valid, accountHolder, message} }
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const bankService = {
  /** Danh sách ngân hàng hỗ trợ — dùng để populate <select>. */
  supported: () =>
    httpClient.get('/banks/supported').then((r) => {
      // r là axios response; r.data là body BE trả {success, data:[...], count}
      const body = r?.data ?? r;
      return body?.data ?? body;
    }),

  /**
   * Verify tài khoản ngân hàng với bin + accountNumber.
   * Trả { valid, accountHolder, message }.
   * Nếu valid=true + accountHolder !== null → tự động fill vào form.
   * Nếu valid=false → báo lỗi cho user.
   * Nếu valid=true + accountHolder=null → fallback (VietQR lỗi), cho submit bình thường.
   */
  verify: (bin, accountNumber) =>
    httpClient
      .get('/banks/verify', { params: { bin, accountNumber } })
      .then((r) => {
        // r là axios response; BE trả {success, data:{valid,accountHolder,message}}
        const body = r?.data ?? r;
        return body?.data ?? body;
      }),
};
