// =====================================================
// Partner Service - VinTravel
// Dashboard, services, rooms, transport, bookings, payouts, reviews
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const partnerService = {
  // Dashboard
  getDashboard: () =>
    httpClient.get('/partner/dashboard').then((r) => getData(r)),

  getDashboardStats: () =>
    httpClient.get('/partner/dashboard/stats').then((r) => getData(r)),

  getRevenue: (params = {}) =>
    httpClient.get('/partner/dashboard/revenue', { params }).then((r) => getData(r)),

  getAnalytics: (params = {}) =>
    httpClient.get('/partner/dashboard/analytics', { params }).then((r) => getData(r)),

  // Services — list với filter/search/pagination
  listMyServices: (params = {}) =>
    httpClient.get('/partner/services', { params }).then((r) => getData(r)),

  // Service detail (own)
  getService: (publicId) =>
    httpClient.get(`/partner/services/${publicId}`).then((r) => getData(r)),

  // Lịch sử thay đổi trạng thái của dịch vụ (audit trail, partner xem)
  getServiceHistory: (publicId) =>
    httpClient.get(`/partner/services/${publicId}/history`).then((r) => getData(r)),

  createService: (data) =>
    httpClient.post('/partner/services', data).then((r) => getData(r)),

  updateService: (publicId, data) =>
    httpClient.put(`/partner/services/${publicId}`, data).then((r) => getData(r)),

  // Submit lại dịch vụ (draft/rejected → pending)
  submitService: (publicId) =>
    httpClient.post(`/partner/services/${publicId}/submit`).then((r) => getData(r)),

  // Partner tự ẩn dịch vụ đang hoạt động (active → inactive)
  hideService: (publicId) =>
    httpClient.post(`/partner/services/${publicId}/hide`).then((r) => getData(r)),

  // Partner mở lại dịch vụ đang ẩn (inactive → active)
  unhideService: (publicId) =>
    httpClient.post(`/partner/services/${publicId}/unhide`).then((r) => getData(r)),

  deleteService: (publicId) =>
    httpClient.delete(`/partner/services/${publicId}`).then((r) => getData(r)),

  // Hotel Rooms (partner) — `/partner/services/{serviceId}/rooms` POST/PUT/DELETE
  // còn GET dùng public endpoint `/services/{publicId}/rooms` để cả user xem được
  listRooms: (servicePublicId, params = {}) =>
    httpClient.get(`/services/${servicePublicId}/rooms`, { params }).then((r) => getData(r)),

  createRoom: (servicePublicId, data) =>
    httpClient.post(`/partner/services/${servicePublicId}/rooms`, data).then((r) => getData(r)),

  updateRoom: (servicePublicId, roomId, data) =>
    httpClient.put(`/partner/rooms/${roomId}`, data).then((r) => getData(r)),

  deleteRoom: (servicePublicId, roomId) =>
    httpClient.delete(`/partner/rooms/${roomId}`, { params: { serviceId: servicePublicId } }).then((r) => getData(r)),

  // Transport đã được gộp vào Services — quản lý qua /partner/services với type=flight/train/bus

  // Bookings — BE là `/partner/orders` (OrderController)
  listBookings: (params = {}) =>
    httpClient.get('/partner/orders', { params }).then((r) => getData(r)),

  getBooking: (bookingId) =>
    httpClient.get(`/orders/${bookingId}`).then((r) => getData(r)),

  acceptBooking: (bookingId) =>
    httpClient.post(`/partner/orders/${bookingId}/confirm`).then((r) => getData(r)),

  rejectBooking: (bookingId, reason) =>
    httpClient.post(`/orders/${bookingId}/cancel`, { reason }).then((r) => getData(r)),

  // Payouts — BE là `/partner/payouts`
  listPayouts: (params = {}) =>
    httpClient.get('/partner/payouts', { params }).then((r) => getData(r)),

  /** Alias used by PartnerPayouts.jsx */
  getPayouts: (params = {}) =>
    httpClient.get('/partner/payouts', { params }).then((r) => getData(r)),

  /** Chi tiết 1 payout theo publicId */
  getPayout: (publicId) =>
    httpClient.get(`/partner/payouts/${publicId}`).then((r) => getData(r)),

  createPayout: (data) =>
    httpClient.post('/partner/payouts', data).then((r) => getData(r)),

  getPayoutBalance: () =>
    httpClient.get('/partner/payouts/balance').then((r) => getData(r)),

  // Reviews — BE là `/partner/reviews/{id}/reply`
  listReviews: (params = {}) =>
    httpClient.get('/partner/reviews', { params }).then((r) => getData(r)),

  replyReview: (reviewId, content) =>
    httpClient.post(`/partner/reviews/${reviewId}/reply`, { content }).then((r) => getData(r)),

  deleteReviewReply: (reviewId) =>
    httpClient.delete(`/partner/reviews/${reviewId}/reply`).then((r) => getData(r)),

  // Notifications — BE là `/notifications/me` và `/notifications/{id}/read`
  listNotifications: (params = {}) =>
    httpClient.get('/notifications/me', { params }).then((r) => getData(r)),

  markNotificationRead: (id) =>
    httpClient.post(`/notifications/${id}/read`).then((r) => getData(r)),

  markAllNotificationsRead: () =>
    httpClient.post('/notifications/read-all').then((r) => getData(r)),

  // Chat — BE là `/chat/conversations` (user) và `/partner/chat/conversations` (partner)
  // Partner side: dùng listPartnerConversations để gọi đúng endpoint
  listPartnerConversations: (params = {}) =>
    httpClient.get('/partner/chat/conversations', { params }).then((r) => getData(r)),

  listConversations: (params = {}) =>
    httpClient.get('/chat/conversations', { params }).then((r) => getData(r)),

  sendMessage: (conversationId, content) => {
    const body = { body: typeof content === 'string' ? content : (content?.body ?? content?.content ?? '') };
    return httpClient.post(`/chat/conversations/${conversationId}/messages`, body).then((r) => getData(r));
  },

  sendPartnerMessage: (conversationId, content) => {
    const body = { body: typeof content === 'string' ? content : (content?.body ?? content?.content ?? '') };
    return httpClient.post(`/partner/chat/conversations/${conversationId}/messages`, body).then((r) => getData(r));
  },

  listMessages: (conversationId, params = {}) =>
    httpClient.get(`/chat/conversations/${conversationId}/messages`, { params }).then((r) => getData(r)),

  listPartnerMessages: (conversationId, params = {}) =>
    httpClient.get(`/partner/chat/conversations/${conversationId}/messages`, { params }).then((r) => getData(r)),

  openConversation: (partnerPublicId, servicePublicId) =>
    httpClient.post('/chat/conversations', { partnerPublicId, servicePublicId }).then((r) => getData(r)),

  // Settings — BE là `/partner/me` (PUT) chứ không có `/partner/settings` riêng
  updateSettings: (data) =>
    httpClient.put('/partner/me', data).then((r) => getData(r)),

  // Support
  listSupportTickets: (params = {}) =>
    httpClient.get('/support/tickets/me', { params }).then((r) => getData(r)),

  createSupportTicket: (data) =>
    httpClient.post('/support/tickets', data).then((r) => getData(r)),

  sendSupportMessage: (ticketId, content) =>
    httpClient.post(`/support/tickets/${ticketId}/reply`, { content }).then((r) => getData(r)),

  // Partner Registration — BE là `/partners/register` (POST) và `/partner/me/registration-status` (GET)
  submitRegistration: (data) =>
    httpClient.post('/partners/register', data).then((r) => getData(r)),

  getRegistrationStatus: () =>
    httpClient.get('/partner/me/registration-status').then((r) => getData(r)),

  getPartnerProfile: () =>
    httpClient.get('/partner/me').then((r) => getData(r)),

  updatePartnerProfile: (data) =>
    httpClient.put('/partner/me', data).then((r) => getData(r)),
};
