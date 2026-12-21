// =====================================================
// Payment Service - VinTravel
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const paymentService = {
  /**
   * Khởi tạo payment cho order. Idempotent: nếu order đã có payment pending
   * còn hạn thì BE trả về payment cũ (không tạo mới).
   * @param {string} orderPublicId
   * @param {object} payload { method: 'qr'|'card'|'ewallet'|'banking', provider?, returnUrl?, ipnUrl?, extra? }
   */
  initiatePayment: (orderPublicId, payload = {}) =>
    httpClient
      .post('/payments/initiate', { orderPublicId, method: 'qr', ...payload })
      .then((r) => getData(r)),

  /**
   * Retry payment — tạo attempt mới nếu payment cũ FAILED/EXPIRED.
   */
  retryPayment: (orderPublicId, payload = {}) =>
    httpClient
      .post('/payments/retry', { orderPublicId, method: 'qr', ...payload })
      .then((r) => getData(r)),

  /**
   * User cancel payment pending (vd: chọn sai phương thức).
   */
  cancelPayment: (transactionId, reason = 'user-cancelled') =>
    httpClient
      .post('/payments/cancel', { transactionId, reason })
      .then((r) => getData(r)),

  /**
   * Lấy payment theo transactionId.
   */
  getPaymentByTransaction: (transactionId) =>
    httpClient.get(`/payments/${transactionId}`).then((r) => getData(r)),

  /**
   * Status theo transactionId (alias cho getPaymentByTransaction).
   */
  getStatus: (transactionId) =>
    httpClient.get(`/payments/${transactionId}`).then((r) => getData(r)),

  /**
   * Lấy status polling-friendly — cùng endpoint nhưng rõ nghĩa hơn.
   */
  checkPaymentStatus: (transactionId) =>
    httpClient.get(`/payments/${transactionId}`).then((r) => getData(r)),

  /**
   * Danh sách payment theo order.
   */
  getPaymentByOrder: (orderPublicId) =>
    httpClient.get(`/payments/by-order/${orderPublicId}`).then((r) => getData(r)),

  /**
   * DEV ONLY — đánh dấu payment thành công ngay (chỉ dùng khi dev/test).
   */
  mockSuccess: (transactionId) =>
    httpClient
      .post('/payments/mock-success', { transactionId })
      .then((r) => getData(r)),

  /**
   * List payment methods (qr, card, ewallet, banking) — fallback nếu BE có endpoint.
   */
  getPaymentMethods: () =>
    httpClient.get('/payments/methods').then((r) => getData(r)),

  // ===== Legacy aliases (giữ tên cũ để không vỡ code cũ) =====
  initPayment: (orderPublicId, provider) =>
    httpClient
      .post('/payments/initiate', { orderPublicId, method: provider || 'qr' })
      .then((r) => getData(r)),

  getTransaction: (transactionId) =>
    httpClient.get(`/payments/${transactionId}`).then((r) => getData(r)),
};
