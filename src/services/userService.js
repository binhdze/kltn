// =====================================================
// User Service - VinTravel
// Profile, avatar, favorites, notifications, chat
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const userService = {
  getProfile: () =>
    httpClient.get('/users/me').then((r) => getData(r)),

  updateProfile: (data) =>
    httpClient.put('/users/me', data).then((r) => getData(r)),

  /**
   * Upload avatar cho user hiện tại.
   * Backend xử lý upload lên Cloudinary rồi lưu vào user.avatar_url.
   * @param {File} file
   * @returns {Promise<{url:string,publicId?:string}>}
   */
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return httpClient
      .put('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => getData(r));
  },

  /**
   * Upload logo cho partner hiện tại.
   * Backend xử lý upload lên Cloudinary rồi lưu vào partner.logo_url.
   * @param {File} file
   * @returns {Promise<{url:string,publicId?:string}>}
   */
  uploadPartnerLogo: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return httpClient
      .put('/partner/me/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => getData(r));
  },

  // Favorites — khớp backend FavoriteController
  listFavorites: () =>
    httpClient.get('/favorites/me').then((r) => getData(r)),

  addFavorite: (servicePublicId) =>
    httpClient.post(`/favorites/${encodeURIComponent(servicePublicId)}`).then((r) => getData(r)),

  removeFavorite: (servicePublicId) =>
    httpClient.delete(`/favorites/${encodeURIComponent(servicePublicId)}`).then((r) => getData(r)),

  // Notifications
  listNotifications: (params = {}) =>
    httpClient.get('/notifications/me', { params }).then((r) => getData(r)),

  getUnreadNotificationCount: () =>
    httpClient.get('/notifications/me/unread-count').then((r) => getData(r)),

  markNotificationRead: (id) =>
    httpClient.post(`/notifications/${id}/read`).then((r) => getData(r)),

  markAllNotificationsRead: () =>
    httpClient.post('/notifications/read-all').then((r) => getData(r)),

  // Chat / Conversations
  listConversations: (params = {}) =>
    httpClient.get('/chat/conversations', { params }).then((r) => getData(r)),

  openConversation: (partnerPublicId, servicePublicId, extra = {}) =>
    httpClient.post('/chat/conversations', { partnerPublicId, servicePublicId, ...extra }).then((r) => getData(r)),

  listMessages: (conversationId, params = {}) =>
    httpClient.get(`/chat/conversations/${conversationId}/messages`, { params }).then((r) => getData(r)),

  sendMessage: (conversationId, content) =>
    httpClient.post(`/chat/conversations/${conversationId}/messages`, { content }).then((r) => getData(r)),

  markConversationRead: (conversationId) =>
    httpClient.put(`/chat/conversations/${conversationId}/read`).then((r) => getData(r)),

  // Support
  listSupportTickets: (params = {}) =>
    httpClient.get('/support/tickets/me', { params }).then((r) => getData(r)),

  createSupportTicket: (data) =>
    httpClient.post('/support/tickets', data).then((r) => getData(r)),

  getSupportTicket: (id) =>
    httpClient.get(`/support/tickets/${id}`).then((r) => getData(r)),

  sendSupportMessage: (ticketId, content) =>
    httpClient.post(`/support/tickets/${ticketId}/reply`, { content }).then((r) => getData(r)),
};
