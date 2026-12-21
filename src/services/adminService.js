// =====================================================
// Admin Service - VinTravel
// Dashboard, users, partners, services, banners, vouchers, orders, payouts, refunds, reports, settings
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const adminService = {
  // Dashboard
  getDashboard: () =>
    httpClient.get('/admin/dashboard').then((r) => getData(r)),

  getDashboardStats: () =>
    httpClient.get('/admin/dashboard/stats').then((r) => getData(r)),

  getRevenue: (params = {}) =>
    httpClient.get('/admin/dashboard/revenue', { params }).then((r) => getData(r)),

  // Users
  listUsers: (params = {}) =>
    httpClient.get('/admin/users', { params }).then((r) => getData(r)),

  getUser: (userId) =>
    httpClient.get(`/admin/users/${userId}`).then((r) => getData(r)),

  updateUser: (userId, data) =>
    httpClient.put(`/admin/users/${userId}`, data).then((r) => getData(r)),

  deleteUser: (userId) =>
    httpClient.delete(`/admin/users/${userId}`).then((r) => getData(r)),

  // Partners
  listPartners: (params = {}) =>
    httpClient.get('/admin/partners', { params }).then((r) => getData(r)),

  getPartner: (partnerId) =>
    httpClient.get(`/admin/partners/${partnerId}`).then((r) => getData(r)),

  updatePartner: (partnerId, data) =>
    httpClient.put(`/admin/partners/${partnerId}`, data).then((r) => getData(r)),

  lockPartner: (partnerId) =>
    httpClient.post(`/admin/partners/${partnerId}/lock`).then((r) => getData(r)),

  unlockPartner: (partnerId) =>
    httpClient.post(`/admin/partners/${partnerId}/unlock`).then((r) => getData(r)),

  // Partner Registrations
  listPartnerRegistrations: (params = {}) =>
    httpClient.get('/admin/partner-registrations', { params }).then((r) => getData(r)),

  getPartnerRegistration: (id) =>
    httpClient.get(`/admin/partner-registrations/${id}`).then((r) => getData(r)),

  approvePartnerRegistration: (id) =>
    httpClient.post(`/admin/partner-registrations/${id}/approve`).then((r) => getData(r)),

  rejectPartnerRegistration: (id, reason) =>
    httpClient.post(`/admin/partner-registrations/${id}/reject`, { reason }).then((r) => getData(r)),

  // Services — admin search nâng cao + approve/reject/hide/unhide
  listServices: (params = {}) =>
    httpClient.get('/admin/services', { params }).then((r) => getData(r)),

  getPendingServices: () =>
    httpClient.get('/admin/services/pending').then((r) => getData(r)),

  // Lấy lịch sử status changes
  getServiceHistory: (publicId) =>
    httpClient.get(`/admin/services/${publicId}/history`).then((r) => getData(r)),

  updateService: (publicId, data) =>
    httpClient.put(`/admin/services/${publicId}`, data).then((r) => getData(r)),

  approveService: (publicId) =>
    httpClient.post(`/admin/services/${publicId}/approve`).then((r) => getData(r)),

  rejectService: (publicId, reason) =>
    httpClient.post(`/admin/services/${publicId}/reject`, { reason }).then((r) => getData(r)),

  hideService: (publicId) =>
    httpClient.post(`/admin/services/${publicId}/hide`).then((r) => getData(r)),

  unhideService: (publicId) =>
    httpClient.post(`/admin/services/${publicId}/unhide`).then((r) => getData(r)),

  toggleFeatured: (publicId) =>
    httpClient.post(`/admin/services/${publicId}/featured`).then((r) => getData(r)),

  deleteService: (publicId) =>
    httpClient.delete(`/admin/services/${publicId}`).then((r) => getData(r)),

  // Banners (Admin CRUD) — BE: /admin/banners
  listBanners: (params = {}) =>
    httpClient.get('/admin/banners', { params }).then((r) => getData(r)),

  createBanner: (data) =>
    httpClient.post('/admin/banners', data).then((r) => getData(r)),

  updateBanner: (id, data) =>
    httpClient.put(`/admin/banners/${id}`, data).then((r) => getData(r)),

  deleteBanner: (id) =>
    httpClient.delete(`/admin/banners/${id}`).then((r) => getData(r)),

  // Vouchers
  listVouchers: (params = {}) =>
    httpClient.get('/vouchers', { params }).then((r) => getData(r)),

  createVoucher: (data) =>
    httpClient.post('/vouchers', data).then((r) => getData(r)),

  updateVoucher: (id, data) =>
    httpClient.put(`/vouchers/${id}`, data).then((r) => getData(r)),

  deleteVoucher: (id) =>
    httpClient.delete(`/vouchers/${id}`).then((r) => getData(r)),

  // Promotions
  listPromotions: (params = {}) =>
    httpClient.get('/promotions', { params }).then((r) => getData(r)),

  createPromotion: (data) =>
    httpClient.post('/promotions', data).then((r) => getData(r)),

  updatePromotion: (id, data) =>
    httpClient.put(`/promotions/${id}`, data).then((r) => getData(r)),

  deletePromotion: (id) =>
    httpClient.delete(`/promotions/${id}`).then((r) => getData(r)),

  // Orders
  listOrders: (params = {}) =>
    httpClient.get('/admin/orders', { params }).then((r) => getData(r)),

  getOrder: (orderId) =>
    httpClient.get(`/orders/${orderId}`).then((r) => getData(r)),

  updateOrder: (orderId, data) =>
    httpClient.put(`/admin/orders/${orderId}`, data).then((r) => getData(r)),

  deleteOrder: (orderId) =>
    httpClient.delete(`/admin/orders/${orderId}`).then((r) => getData(r)),

  // Payments
  listPayments: (params = {}) =>
    httpClient.get('/admin/payments', { params }).then((r) => getData(r)),

  // Refunds
  listRefunds: (params = {}) =>
    httpClient.get('/refunds', { params }).then((r) => getData(r)),

  createRefund: (data) =>
    httpClient.post('/refunds', data).then((r) => getData(r)),

  approveRefund: (refundId) =>
    httpClient.post(`/refunds/${refundId}/approve`).then((r) => getData(r)),

  rejectRefund: (refundId, reason) =>
    httpClient.post(`/refunds/${refundId}/reject`, { reason }).then((r) => getData(r)),

  // Payouts / Withdrawals (legacy /payouts endpoint — kept for compatibility)
  listPayouts: (params = {}) =>
    httpClient.get('/payouts', { params }).then((r) => getData(r)),

  approvePayout: (payoutId) =>
    httpClient.post(`/payouts/${payoutId}/approve`).then((r) => getData(r)),

  rejectPayout: (payoutId, reason) =>
    httpClient.post(`/payouts/${payoutId}/reject`, { reason }).then((r) => getData(r)),

  // Withdrawals (AdminWithdrawals.jsx) — BE: /admin/withdrawals
  // Returns { success, data: { withdrawals: [...], stats: {...} } }
  getWithdrawals: (params = {}) =>
    httpClient.get('/admin/withdrawals', { params }).then((r) => r?.data ?? r),

  // Update withdrawal status (approve/reject/processing/completed)
  // BE: PUT /admin/withdrawals/{publicId}/status  body { status, adminNote?, transactionId? }
  updateWithdrawalStatus: (publicId, status, adminNote = '', transactionId = '') => {
    const body = { status };
    if (adminNote) body.adminNote = adminNote;
    if (transactionId) body.transactionId = transactionId;
    return httpClient.put(`/admin/withdrawals/${publicId}/status`, body).then((r) => r?.data ?? r);
  },

  // Reviews
  listReviews: (params = {}) =>
    httpClient.get('/reviews', { params }).then((r) => getData(r)),

  hideReview: (reviewId) =>
    httpClient.post(`/reviews/${reviewId}/hide`).then((r) => getData(r)),

  deleteReview: (reviewId) =>
    httpClient.delete(`/reviews/${reviewId}`).then((r) => getData(r)),

  // Audit Log
  getAuditLog: (params = {}) =>
    httpClient.get('/admin/audit-logs', {
      params: { ...params, action: params.action === 'all' ? undefined : params.action, search: undefined },
    }).then((r) => getData(r)),

  // Support (admin)
  listSupportTickets: (params = {}) =>
    httpClient.get('/admin/support/tickets', { params }).then((r) => getData(r)),

  /**
   * Admin xem 1 ticket (bao gồm toàn bộ message thread).
   * Lưu ý: BE không có endpoint `/admin/support/tickets/{publicId}` riêng.
   * Admin phải dùng chung `/support/tickets/{publicId}` — service không check
   * ownership khi load, nên admin vẫn xem được ticket của user khác.
   */
  getSupportTicket: (ticketId) =>
    httpClient.get(`/support/tickets/${ticketId}`).then((r) => getData(r)),

  /** Gửi phản hồi admin. Backend nhận cả `body` lẫn `content`. */
  sendSupportMessage: (ticketId, content) => {
    const body = typeof content === 'string' ? { body: content } : { body: content?.body ?? content?.content ?? '' };
    return httpClient.post(`/admin/support/tickets/${ticketId}/reply`, body).then((r) => getData(r));
  },

  updateSupportTicketStatus: (ticketId, data) => {
    // data có thể là string status hoặc object { status: "..." }
    const status = typeof data === 'string' ? data : data?.status;
    return httpClient.put(`/admin/support/tickets/${ticketId}/status`, { status }).then((r) => getData(r));
  },

  // Reports
  getReports: (params = {}) =>
    httpClient.get('/admin/reports', { params }).then((r) => getData(r)),

  // Settings
  getSettings: () =>
    httpClient.get('/settings').then((r) => getData(r)),

  updateSettings: (data) =>
    httpClient.put('/admin/settings', data).then((r) => getData(r)),

  // Guides
  listGuides: (params = {}) =>
    httpClient.get('/guides', { params }).then((r) => getData(r)),

  createGuide: (data) =>
    httpClient.post('/guides', data).then((r) => getData(r)),

  updateGuide: (id, data) =>
    httpClient.put(`/guides/${id}`, data).then((r) => getData(r)),

  deleteGuide: (id) =>
    httpClient.delete(`/guides/${id}`).then((r) => getData(r)),

  // Destinations
  listDestinations: (params = {}) =>
    httpClient.get('/destinations', { params }).then((r) => getData(r)),

  createDestination: (data) =>
    httpClient.post('/destinations', data).then((r) => getData(r)),

  updateDestination: (id, data) =>
    httpClient.put(`/destinations/${id}`, data).then((r) => getData(r)),

  deleteDestination: (id) =>
    httpClient.delete(`/destinations/${id}`).then((r) => getData(r)),

  // Addon Services
  listAddonServices: (params = {}) =>
    httpClient.get('/addon-services', { params }).then((r) => getData(r)),

  createAddonService: (data) =>
    httpClient.post('/addon-services', data).then((r) => getData(r)),

  updateAddonService: (id, data) =>
    httpClient.put(`/addon-services/${id}`, data).then((r) => getData(r)),

  deleteAddonService: (id) =>
    httpClient.delete(`/addon-services/${id}`).then((r) => getData(r)),
};
