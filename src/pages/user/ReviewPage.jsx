import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Star, ArrowLeft, Check, AlertCircle, Loader2, Pencil, Trash2 } from 'lucide-react';
import { Button, RatingStars } from '../../components/common';
import { bookingService as orderService } from '../../services/api';
import { reviewService } from '../../services/reviewService.js';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch, useSelector } from 'react-redux';

export default function ReviewPage() {
  const { t } = useTranslation();
  const { orderId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((s) => s.auth);

  const [order, setOrder] = useState(null);
  const [isLoadingOrder, setIsLoadingOrder] = useState(true);
  const [existingReview, setExistingReview] = useState(null);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/review/${orderId}` } });
      return;
    }
    let cancelled = false;
    if (!orderId || orderId === 'undefined') {
      setError('Không tìm thấy đơn hàng');
      setIsLoadingOrder(false);
      return;
    }
    (async () => {
      try {
        const res = await orderService.getOrder(orderId);
        if (cancelled) return;
        // httpClient.getData() đã unwrap envelope rồi, res chính là OrderDTO.
        const orderObj = res?.data ?? res;
        if (orderObj && (orderObj.publicId || orderObj.public_id || orderObj.id)) {
          setOrder(orderObj);
          if (orderObj.status && orderObj.status !== 'completed') {
            setError(
              'Đơn hàng chưa hoàn thành. Bạn chỉ có thể đánh giá sau khi đơn đã hoàn thành.'
            );
          }
          // Check đã review chưa
          try {
            const r = await reviewService.getByOrder(orderId);
            if (!cancelled && r) {
              setExistingReview(r);
              setRating(r.rating || 0);
              setComment(r.comment || '');
            }
          } catch {
            // ignore — chưa review
          }
        } else if (res?.success === false) {
          setError(res?.message || 'Không tìm thấy đơn hàng');
        } else {
          setError('Không tìm thấy đơn hàng');
        }
      } catch (e) {
        setError(e.normalized?.message || 'Không tải được đơn hàng');
      } finally {
        if (!cancelled) setIsLoadingOrder(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [orderId, isAuthenticated, navigate]);

  const handleSubmit = async () => {
    if (!order) return;
    if (rating === 0) {
      dispatch(showToast({ type: 'error', message: 'Vui lòng chọn số sao đánh giá' }));
      return;
    }
    if (!comment.trim()) {
      dispatch(showToast({ type: 'error', message: 'Vui lòng nhập nhận xét của bạn' }));
      return;
    }

    setIsSubmitting(true);
    try {
      if (existingReview) {
        await reviewService.update(existingReview.publicId, {
          rating,
          comment,
        });
      } else {
        // servicePublicId từ /orders/{id} (đã được enrich ở backend).
        // Fallback: nếu null, fetch trực tiếp service detail từ /services/{serviceId}.
        let servicePublicId = order.servicePublicId || order.service_public_id;
        if (!servicePublicId && (order.serviceId || order.service_id)) {
          try {
            const svc = await reviewService.getServiceByPublicId?.(order.serviceId || order.service_id);
            servicePublicId = svc?.publicId || svc?.public_id;
          } catch (_) { /* ignore */ }
        }
        if (!servicePublicId) {
          throw new Error('Không tìm thấy mã dịch vụ (servicePublicId) của đơn hàng');
        }
        await reviewService.create(servicePublicId, {
          orderPublicId: order.publicId || order.public_id,
          rating,
          comment,
        });
      }
      setIsSubmitted(true);
      setIsEditing(false);
      dispatch(showToast({ type: 'success', message: 'Cảm ơn bạn đã đánh giá!' }));
    } catch (e) {
      dispatch(
        showToast({
          type: 'error',
          message: e.normalized?.message || 'Gửi đánh giá thất bại',
        })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!existingReview) return;
    if (!window.confirm('Bạn có chắc muốn xoá đánh giá này?')) return;
    setIsSubmitting(true);
    try {
      await reviewService.delete(existingReview.publicId);
      setExistingReview(null);
      setRating(0);
      setComment('');
      setIsEditing(false);
      dispatch(showToast({ type: 'success', message: 'Đã xoá đánh giá' }));
    } catch (e) {
      dispatch(showToast({ type: 'error', message: e.normalized?.message || 'Xoá thất bại' }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const presets = [
    'Dịch vụ tuyệt vời, nhân viên nhiệt tình',
    'Vị trí thuận tiện, phòng sạch đẹp',
    'Đồ ăn ngon, đa dạng',
    'Giá cả hợp lý, sẽ quay lại',
    'Đáng tiền, rất hài lòng',
  ];

  const addPreset = (text) => {
    setComment((prev) => (prev ? `${prev}\n• ${text}` : `• ${text}`));
  };

  if (isLoadingOrder) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#0A68FF] animate-spin" />
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-xl"
        >
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="text-green-500" size={40} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Cảm ơn bạn!</h1>
          <p className="text-gray-600 mb-6">
            Đánh giá của bạn đã được gửi thành công. Phản hồi của bạn giúp chúng tôi cải thiện
            dịch vụ.
          </p>
          <Button onClick={() => navigate('/orders')} className="w-full">
            Quay lại đơn hàng
          </Button>
        </motion.div>
      </div>
    );
  }

  const canReview = order && order.status === 'completed' && !error;
  // Đã có review và không trong chế độ edit → hiển thị read-only
  const showExistingReadonly = existingReview && !isEditing && canReview;
  // Có thể edit/create form
  const showForm = canReview && (!existingReview || isEditing);

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft size={20} />
          Quay lại
        </button>

        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          {existingReview ? 'Đánh giá của bạn' : 'Đánh giá dịch vụ'}
        </h1>

        {/* Service Info */}
        {order && (
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
            <div className="flex gap-4">
              <img
                src={order.serviceImage || CLOUDINARY_PLACEHOLDER_URL}
                alt={order.serviceName}
                className="w-20 h-20 rounded-xl object-cover"
                onError={(e) => {
                  e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL;
                }}
              />
              <div className="flex-1 min-w-0">
                <span className="inline-block px-2 py-0.5 bg-[#E8F1FF] text-[#0A68FF] text-xs rounded mb-2">
                  {order.serviceType === 'hotel'
                    ? 'Khách sạn'
                    : order.serviceType === 'tour'
                    ? 'Tour'
                    : order.serviceType === 'activity'
                    ? 'Hoạt động'
                    : order.serviceType}
                </span>
                <h3 className="font-semibold text-gray-900 truncate">{order.serviceName}</h3>
                <p className="text-xs text-gray-500 mt-1">Mã đơn: {order.orderCode}</p>
              </div>
            </div>
          </div>
        )}

        {/* Error / Not completed */}
        {error && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="text-orange-500 shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-medium text-orange-900">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => navigate('/orders')}
              >
                Quay lại đơn hàng
              </Button>
            </div>
          </div>
        )}

        {/* Existing review (read-only) */}
        {showExistingReadonly && (
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Đánh giá hiện tại</h3>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  leftIcon={Pencil}
                >
                  Sửa
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDelete}
                  isLoading={isSubmitting}
                  className="text-red-600 border-red-200 hover:bg-red-50"
                >
                  <Trash2 size={14} className="mr-1" /> Xoá
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-1 mb-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={28}
                  className={
                    star <= (existingReview.rating || 0)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-gray-300'
                  }
                />
              ))}
              <span className="ml-2 text-sm text-gray-500">
                {existingReview.rating}/5
              </span>
            </div>
            <p className="text-gray-700 whitespace-pre-line">
              {existingReview.comment || '(Không có nhận xét)'}
            </p>
            {existingReview.createdAt && (
              <p className="text-xs text-gray-400 mt-3">
                Đánh giá lúc {new Date(existingReview.createdAt).toLocaleString('vi-VN')}
              </p>
            )}
            {existingReview.partnerReplyText && (
              <div className="mt-4 bg-blue-50 border border-blue-100 rounded-xl p-3">
                <p className="text-xs font-semibold text-blue-700 mb-1">
                  Phản hồi từ đối tác
                </p>
                <p className="text-sm text-gray-700 whitespace-pre-line">
                  {existingReview.partnerReplyText}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Form create / edit */}
        {showForm && (
          <>
            <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
              <h3 className="font-semibold text-gray-900 mb-4">
                {existingReview ? 'Cập nhật đánh giá' : 'Xếp hạng của bạn'}
              </h3>
              <div className="flex justify-center gap-2 mb-6">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      size={48}
                      className={`transition-colors ${
                        star <= (hoverRating || rating)
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="text-center text-gray-500">
                {rating === 1 && 'Rất không hài lòng'}
                {rating === 2 && 'Không hài lòng'}
                {rating === 3 && 'Bình thường'}
                {rating === 4 && 'Hài lòng'}
                {rating === 5 && 'Rất hài lòng'}
                {rating === 0 && 'Nhấn để đánh giá'}
              </p>
            </div>

            {/* Comment */}
            <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
              <h3 className="font-semibold text-gray-900 mb-4">Nhận xét của bạn</h3>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Chia sẻ trải nghiệm của bạn về dịch vụ..."
                rows={5}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] resize-none"
              />

              <div className="mt-4">
                <p className="text-sm text-gray-500 mb-2">Gợi ý:</p>
                <div className="flex flex-wrap gap-2">
                  {presets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => addPreset(preset)}
                      className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full hover:bg-gray-200 transition-colors"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              {existingReview && isEditing && (
                <Button
                  variant="outline"
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    setIsEditing(false);
                    setRating(existingReview.rating || 0);
                    setComment(existingReview.comment || '');
                  }}
                >
                  Huỷ
                </Button>
              )}
              <Button
                className="flex-1"
                size="lg"
                onClick={handleSubmit}
                isLoading={isSubmitting}
                disabled={rating === 0 || !comment.trim()}
              >
                {existingReview ? 'Cập nhật' : 'Gửi đánh giá'}
              </Button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
