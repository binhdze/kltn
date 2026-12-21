// =====================================================
// Voucher Service - VinTravel
// Dùng cho cả user (public) và admin
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const voucherService = {
  // ==================== User (public) ====================

  /**
   * Lấy danh sách voucher đang active còn hạn còn lượt.
   * Dùng cho trang Checkout hiển thị "Mã giảm giá hiện có".
   * GET /vouchers
   */
  listActive: () =>
    httpClient.get('/vouchers').then((r) => getData(r)),

  /**
   * Validate + preview mã giảm giá (không tăng used_count).
   * POST /vouchers/apply  body: { code, servicePublicId?, subtotal, quantity? }
   * Response: VoucherValidationResponse { valid, discountAmount, finalAmount, ... }
   */
  validate: (data) =>
    httpClient.post('/vouchers/apply', data).then((r) => getData(r)),

  /** Alias cho validate (giữ backward compat với code cũ dùng .apply()). */
  apply: (data) =>
    httpClient.post('/vouchers/apply', data).then((r) => getData(r)),

  /**
   * Lookup voucher by code (chỉ active).
   * GET /vouchers/check?code=XXX
   */
  check: (code) =>
    httpClient.get('/vouchers/check', { params: { code } }).then((r) => getData(r)),

  // ==================== Admin ====================

  /**
   * Admin list tất cả voucher (kể cả inactive/expired).
   * GET /admin/vouchers
   */
  listAll: (params = {}) =>
    httpClient.get('/admin/vouchers', { params }).then((r) => getData(r)),

  /**
   * Admin lấy chi tiết 1 voucher.
   * GET /admin/vouchers/{publicId}
   */
  getById: (publicId) =>
    httpClient.get(`/admin/vouchers/${publicId}`).then((r) => getData(r)),

  /**
   * Admin tạo mới voucher.
   * POST /admin/vouchers body: { code, title, description, discountType, discountValue, ... }
   */
  create: (data) =>
    httpClient.post('/admin/vouchers', data).then((r) => getData(r)),

  /**
   * Admin cập nhật voucher.
   * PUT /admin/vouchers/{publicId} body: { ...partial fields }
   */
  update: (publicId, data) =>
    httpClient.put(`/admin/vouchers/${publicId}`, data).then((r) => getData(r)),

  /**
   * Admin xóa voucher.
   * DELETE /admin/vouchers/{publicId}
   */
  delete: (publicId) =>
    httpClient.delete(`/admin/vouchers/${publicId}`).then((r) => getData(r)),

  /**
   * Toggle status nhanh (active/inactive/expired).
   * POST /admin/vouchers/{publicId}/status body: { status }
   */
  toggleStatus: (publicId, status) =>
    httpClient.post(`/admin/vouchers/${publicId}/status`, { status }).then((r) => getData(r)),

  /**
   * Audit: lịch sử sử dụng voucher (user, order, discountAmount, usedAt).
   * GET /admin/vouchers/{publicId}/usage
   */
  getUsage: (publicId) =>
    httpClient.get(`/admin/vouchers/${publicId}/usage`).then((r) => getData(r)),
};