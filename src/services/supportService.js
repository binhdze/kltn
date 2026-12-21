// =====================================================
// Support Service - VinTravel
// User ↔ Admin support ticket system.
// Backend mapping:
//   User APIs:
//     POST   /support/tickets                 - create
//     GET    /support/tickets/me              - my tickets
//     GET    /support/tickets/{publicId}      - get detail
//     POST   /support/tickets/{publicId}/reply - reply (user)
//   Admin APIs:
//     GET    /admin/support/tickets           - list all
//     POST   /admin/support/tickets/{publicId}/reply - admin reply
//     PUT    /admin/support/tickets/{publicId}/status - update status
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const supportService = {
  // ===== User =====
  /** List my tickets (User) */
  myTickets: (params = {}) =>
    httpClient.get('/support/tickets/me', { params }).then((r) => getData(r)),

  /** Get ticket detail by publicId (must own it or be admin) */
  getTicket: (publicId) =>
    httpClient.get(`/support/tickets/${publicId}`).then((r) => getData(r)),

  /** Create new ticket */
  createTicket: (data) =>
    httpClient.post('/support/tickets', data).then((r) => getData(r)),

  /** User/Partner reply to ticket */
  replyTicket: (publicId, payload) => {
    // Hỗ trợ cả { body } và { content } — backend nhận cả 2
    const body = { body: payload.body ?? payload.content ?? '' };
    return httpClient.post(`/support/tickets/${publicId}/reply`, body).then((r) => getData(r));
  },

  // ===== Admin =====
  /** Admin: list all tickets */
  adminListTickets: (params = {}) =>
    httpClient.get('/admin/support/tickets', { params }).then((r) => getData(r)),

  /** Admin: get ticket detail */
  adminGetTicket: (publicId) =>
    httpClient.get(`/support/tickets/${publicId}`).then((r) => getData(r)),

  /** Admin: reply to ticket */
  adminReplyTicket: (publicId, payload) => {
    const body = { body: payload.body ?? payload.content ?? '' };
    return httpClient.post(`/admin/support/tickets/${publicId}/reply`, body).then((r) => getData(r));
  },

  /** Admin: update ticket status */
  adminUpdateStatus: (publicId, status) =>
    httpClient.put(`/admin/support/tickets/${publicId}/status`, { status }).then((r) => getData(r)),
};

export default supportService;
