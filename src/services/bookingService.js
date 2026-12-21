// =====================================================
// Booking Service - VinTravel
// Wrapper cho Order + Payment + Admin/Partner order actions.
// Mọi số tiền được BE tính — FE chỉ gửi inputs (servicePublicId, quantity, voucherCode, ...).
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const bookingService = {
  // ==================== User: Order ====================

  /** Tạo order. BE tự tính subtotal/discount/totalPrice từ DB + voucher. */
  createOrder: (data) =>
    httpClient.post('/orders', data).then((r) => getData(r)),

  /** Xem trước checkout — KHÔNG tạo order. Dùng để show breakdown cho user. */
  previewCheckout: (data) =>
    httpClient.post('/checkout/preview', data).then((r) => getData(r)),

  transportFares: (serviceId, type) =>
    httpClient.get(`/services/${encodeURIComponent(serviceId)}/${type === 'train' ? 'train' : 'flight'}-fares`).then((r) => getData(r)),

  /** User hủy order của mình (chỉ khi chưa hoàn thành/hủy). */
  cancelOrder: (orderId, reason = '') =>
    httpClient.post(`/orders/${orderId}/cancel`, { reason }).then((r) => getData(r)),

  /** Lấy 1 order theo publicId. Backend check ownership tự động. */
  getOrder: (orderId) =>
    httpClient.get(`/orders/${orderId}`).then((r) => getData(r)),

  /** Lấy order theo orderCode (tra cứu nhanh). */
  trackOrder: (orderCode) =>
    httpClient.get(`/orders/track/${orderCode}`).then((r) => getData(r)),

  /** User bấm "Tôi đã thanh toán" — chuyển paymentStatus sang SUBMITTED.
   *  Idempotent: gọi nhiều lần không tạo thêm transaction. */
  submitPayment: (orderPublicId) =>
    httpClient.post(`/orders/${orderPublicId}/payment-submitted`).then((r) => getData(r)),

  /** Danh sách order của user đang login. */
  listMyOrders: () =>
    httpClient.get('/orders/me').then((r) => getData(r)),

  // ==================== Admin: Order ====================

  /** Admin: list tất cả order. */
  adminListOrders: () =>
    httpClient.get('/admin/orders').then((r) => getData(r)),

  /** Admin cập nhật trạng thái order (generic). */
  adminUpdateOrder: (orderId, body) =>
    httpClient.put(`/admin/orders/${orderId}`, body).then((r) => getData(r)),

  /** Admin xác nhận thanh toán thủ công cho BankTransfer (manual verify). */
  adminVerifyPayment: (transactionId, note = '') =>
    httpClient.post('/admin/payments/verify', { transactionId, note }).then((r) => getData(r)),

  /** Admin HOÀN THÀNH đơn → trigger settlement cho Partner. Idempotent. */
  adminCompleteOrder: (orderId) =>
    httpClient.post(`/admin/orders/${orderId}/complete`).then((r) => getData(r)),

  /** Admin xem danh sách payment. */
  adminListPayments: () =>
    httpClient.get('/admin/payments').then((r) => getData(r)),

  // ==================== Partner: Order ====================

  /** Partner: list order thuộc dịch vụ của mình (ownership enforced ở BE). */
  partnerListOrders: () =>
    httpClient.get('/partner/orders').then((r) => getData(r)),

  /**
   * DEPRECATED: Partner không còn quyền xác nhận đơn (chỉ Admin).
   * Giữ method để không crash FE cũ; BE sẽ trả 403.
   */
  partnerConfirmOrder: (orderId) =>
    httpClient.post(`/partner/orders/${orderId}/confirm`).then((r) => getData(r)),

  /**
   * Partner yêu cầu hoàn thành đơn (status → completion_requested).
   * Admin sẽ duyệt qua endpoint adminComplete → trigger settlement.
   */
  partnerRequestCompletion: (orderId) =>
    httpClient.post(`/partner/orders/${orderId}/request-completion`).then((r) => getData(r)),

  /** Legacy — KHÔNG dùng. Settlement chỉ chạy khi admin duyệt. */
  partnerCompleteOrder: (orderId) =>
    httpClient.post(`/partner/orders/${orderId}/complete`).then((r) => getData(r)),
};
