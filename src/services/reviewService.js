// =====================================================
// Review Service - VinTravel
// Wrapper cho BE: public, user, admin, partner endpoints.
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const reviewService = {
  // ==================== Public ====================

  /** Lấy review đã approved cho 1 service (dùng cho HotelDetailPage, ...) */
  getByService: (servicePublicId, params = {}) =>
    httpClient.get(`/services/${servicePublicId}/reviews`, { params }).then((r) => getData(r)),

  // ==================== User ====================

  /** Danh sách đánh giá của user hiện tại */
  getMyReviews: () =>
    httpClient.get('/reviews/me').then((r) => getData(r)),

  /** Lấy review hiện có của user cho 1 order (nếu có). Trả null nếu chưa review. */
  getByOrder: async (orderPublicId) => {
    try {
      return await httpClient
        .get(`/reviews/by-order/${orderPublicId}`)
        .then((r) => getData(r));
    } catch (e) {
      if (e?.response?.status === 404) return null;
      throw e;
    }
  },

  create: (servicePublicId, data) =>
    // Backend dùng SNAKE_CASE toàn cục → phải gửi đúng snake_case, không phải camelCase.
    httpClient
      .post(`/reviews`, {
        service_public_id: servicePublicId,
        order_public_id: data.orderPublicId,
        rating: data.rating,
        comment: data.comment,
      })
      .then((r) => getData(r)),

  update: (reviewId, data) =>
    // Backend dùng SNAKE_CASE toàn cục → gửi snake_case luôn.
    httpClient
      .put(`/reviews/${reviewId}`, {
        rating: data.rating,
        comment: data.comment,
      })
      .then((r) => getData(r)),

  delete: (reviewId) =>
    httpClient.delete(`/reviews/${reviewId}`).then((r) => getData(r)),

  // ==================== Admin ====================

  /** Admin: lấy tất cả reviews (mọi status) */
  getAllReviews: (params = {}) =>
    httpClient.get('/admin/reviews', { params }).then((r) => getData(r)),

  /** Admin: cập nhật status (approved|hidden|spam) */
  updateReviewStatus: (publicId, status) =>
    httpClient
      .put(`/admin/reviews/${publicId}/status`, { status })
      .then((r) => getData(r)),

  /** Admin: xoá review */
  deleteReview: (publicId) =>
    httpClient.delete(`/admin/reviews/${publicId}`).then((r) => getData(r)),

  // ==================== Partner ====================

  /** Partner: lấy review của các service thuộc partner hiện tại */
  getPartnerReviews: (params = {}) =>
    httpClient.get('/partner/reviews', { params }).then((r) => getData(r)),

  /** Partner: gửi/cập nhật phản hồi */
  replyToReview: (publicId, replyText) =>
    httpClient
      .post(`/partner/reviews/${publicId}/reply`, { reply: replyText })
      .then((r) => getData(r)),

  /** Partner: xoá phản hồi */
  deletePartnerReply: (publicId) =>
    httpClient.delete(`/partner/reviews/${publicId}/reply`).then((r) => getData(r)),
};