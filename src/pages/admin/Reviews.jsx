import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search, Eye, EyeOff, Trash2, Star, MessageSquare, Flag,
  RefreshCw, Filter, ChevronDown, AlertCircle, CheckCircle2, X,
} from 'lucide-react';
import {
  PageHeader, StatusBadge, Button, RatingStars, Modal, ConfirmDialog, EmptyState, StatCard,
} from '../../components/common';
import { reviewService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const STATUS_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'approved', label: 'Hiển thị' },
  { key: 'hidden', label: 'Đã ẩn' },
  { key: 'spam', label: 'Spam' },
];

const RATING_OPTIONS = [
  { key: 'all', label: 'Tất cả' },
  { key: '5', label: '5 ⭐' },
  { key: '4', label: '4 ⭐' },
  { key: '3', label: '3 ⭐' },
  { key: '2', label: '2 ⭐' },
  { key: '1', label: '1 ⭐' },
];

export default function AdminReviews() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total: 0, approved: 0, hidden: 0, spam: 0, avgRating: 0 });
  const [statusTab, setStatusTab] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewing, setViewing] = useState(null); // review đang xem chi tiết
  const [confirm, setConfirm] = useState(null); // {type, review}
  const [showFilters, setShowFilters] = useState(false);

  const fetchReviews = async () => {
    setIsLoading(true);
    try {
      const res = await reviewService.getAllReviews();
      // call() wrap thành { success, data: { reviews, stats } }
      const payload = res?.data ?? res ?? {};
      const list = Array.isArray(payload) ? payload : (payload.reviews ?? []);
      const computed = list.reduce(
        (acc, r) => {
          acc.total += 1;
          const s = r.status || 'approved';
          if (s === 'approved') acc.approved += 1;
          else if (s === 'hidden') acc.hidden += 1;
          else if (s === 'spam') acc.spam += 1;
          return acc;
        },
        { total: 0, approved: 0, hidden: 0, spam: 0 }
      );
      const avg =
        list.length > 0
          ? (
              list.reduce((s, r) => s + (r.rating || 0), 0) / list.length
            ).toFixed(1)
          : 0;
      setReviews(list);
      setStats({ ...computed, avgRating: avg });
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Không tải được danh sách đánh giá' }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchReviews, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusTab, ratingFilter]);

  useEffect(() => {
    const t = setTimeout(fetchReviews, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const handleUpdateStatus = async (review, status) => {
    const res = await reviewService.updateReviewStatus(review.publicId || review.id, status);
    if (res.success) {
      dispatch(
        showToast({
          type: 'success',
          message:
            status === 'approved'
              ? 'Đã hiển thị đánh giá'
              : status === 'hidden'
              ? 'Đã ẩn đánh giá'
              : 'Đã đánh dấu spam',
        })
      );
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      setStats((s) => ({
        ...s,
        approved: status === 'approved' ? s.approved + 1 : Math.max(0, s.approved - 1),
        hidden: status === 'hidden' ? s.hidden + 1 : Math.max(0, s.hidden - 1),
        spam: status === 'spam' ? s.spam + 1 : Math.max(0, s.spam - 1),
      }));
    } else {
      dispatch(showToast({ type: 'error', message: 'Cập nhật thất bại' }));
    }
    setConfirm(null);
  };

  const handleDelete = async (review) => {
    const res = await reviewService.deleteReview(review.publicId || review.id);
    if (res.success) {
      dispatch(showToast({ type: 'success', message: 'Đã xoá đánh giá' }));
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
    } else {
      dispatch(showToast({ type: 'error', message: 'Xoá thất bại' }));
    }
    setConfirm(null);
  };

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (statusTab !== 'all' && (r.status || 'approved') !== statusTab) return false;
      if (ratingFilter !== 'all' && Number(r.rating) !== Number(ratingFilter)) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const hay = [r.userName, r.serviceName, r.comment]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviews, statusTab, ratingFilter, searchTerm]);

  const counts = {
    all: stats.total,
    approved: stats.approved,
    hidden: stats.hidden,
    spam: stats.spam,
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Quản lý đánh giá"
        subtitle={`${stats.total} đánh giá · Trung bình ${stats.avgRating} ⭐`}
        actions={
          <Button variant="outline" onClick={fetchReviews}>
            <RefreshCw size={16} /> Làm mới
          </Button>
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Tổng đánh giá"
          value={stats.total}
          icon={<MessageSquare className="text-[#0A68FF]" />}
        />
        <StatCard
          label="Đang hiển thị"
          value={stats.approved}
          icon={<Eye className="text-green-500" />}
        />
        <StatCard
          label="Đã ẩn"
          value={stats.hidden}
          icon={<EyeOff className="text-gray-500" />}
        />
        <StatCard
          label="Spam"
          value={stats.spam}
          icon={<Flag className="text-red-500" />}
        />
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl p-2 shadow-sm flex gap-1 overflow-x-auto">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 ${
              statusTab === tab.key
                ? 'bg-[#0A68FF] text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
            <span className={`px-2 py-0.5 rounded-full text-xs ${
              statusTab === tab.key ? 'bg-white/20' : 'bg-gray-200 text-gray-600'
            }`}>
              {counts[tab.key] || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Search + filter */}
      <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Tìm theo tên khách, nội dung, dịch vụ..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          />
        </div>
        <div className="relative">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 inline-flex items-center gap-2"
          >
            <Filter size={18} />
            {ratingFilter === 'all' ? 'Tất cả rating' : `${ratingFilter} ⭐`}
            <ChevronDown size={16} />
          </button>
          {showFilters && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowFilters(false)} />
              <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-20">
                {RATING_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => {
                      setRatingFilter(opt.key);
                      setShowFilters(false);
                    }}
                    className={`w-full text-left px-4 py-2 hover:bg-gray-50 text-sm ${
                      ratingFilter === opt.key ? 'bg-blue-50 text-[#0A68FF] font-medium' : ''
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Reviews list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A68FF]" />
        </div>
      ) : filteredReviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="w-12 h-12" />}
          title="Không có đánh giá nào"
          description="Thử thay đổi bộ lọc hoặc tìm kiếm khác"
        />
      ) : (
        <div className="space-y-3">
          {filteredReviews.map((r) => (
            <ReviewRow
              key={r.id}
              review={r}
              onView={() => setViewing(r)}
              onUpdateStatus={(newStatus) => setConfirm({ type: 'update', review: r, status: newStatus })}
              onDelete={() => setConfirm({ type: 'delete', review: r })}
            />
          ))}
        </div>
      )}

      {/* Modal xem chi tiết */}
      <Modal
        isOpen={!!viewing}
        onClose={() => setViewing(null)}
        title="Chi tiết đánh giá"
        size="lg"
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 pb-4 border-b border-gray-100">
              <img
                src={viewing.userAvatar}
                alt={viewing.userName}
                className="w-12 h-12 rounded-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(viewing.userName)}&background=0A68FF&color=fff`;
                }}
              />
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{viewing.userName}</p>
                <p className="text-xs text-gray-500">
                  {new Date(viewing.date || viewing.createdAt).toLocaleString('vi-VN')}
                </p>
                <div className="mt-1">
                  <RatingStars rating={viewing.rating} size="sm" showValue={false} />
                </div>
              </div>
              <StatusBadge
                status={viewing.status || 'approved'}
                statusLabels={{ approved: 'Hiển thị', hidden: 'Đã ẩn', spam: 'Spam' }}
              />
            </div>

            <div>
              <p className="text-xs text-gray-500 mb-1">Dịch vụ</p>
              <p className="font-medium text-gray-900">
                {viewing.serviceName}{' '}
                <span className="text-sm text-gray-500">
                  ({viewing.serviceType === 'hotel' ? 'Khách sạn' : viewing.serviceType === 'tour' ? 'Tour' : 'Hoạt động'})
                </span>
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500 mb-1">Nội dung đánh giá</p>
              <p className="text-gray-900 leading-relaxed bg-gray-50 rounded-xl p-4">
                {viewing.comment}
              </p>
            </div>

            {viewing.partnerReplyText && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Phản hồi từ đối tác</p>
                <div className="bg-blue-50 rounded-xl p-4">
                  <p className="text-gray-900 whitespace-pre-wrap">{viewing.partnerReplyText}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    {new Date(viewing.partnerRepliedAt).toLocaleString('vi-VN')}
                  </p>
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-4 border-t border-gray-100">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setConfirm({
                    type: 'update',
                    review: viewing,
                    status: viewing.status === 'hidden' ? 'approved' : 'hidden',
                  });
                  setViewing(null);
                }}
              >
                {viewing.status === 'hidden' ? (
                  <>
                    <Eye size={16} /> Hiển thị lại
                  </>
                ) : (
                  <>
                    <EyeOff size={16} /> Ẩn đánh giá
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                className="flex-1 !text-orange-600 !border-orange-200 hover:!bg-orange-50"
                onClick={() => {
                  setConfirm({ type: 'update', review: viewing, status: 'spam' });
                  setViewing(null);
                }}
              >
                <Flag size={16} /> Đánh dấu spam
              </Button>
              <Button
                variant="outline"
                className="flex-1 !text-red-600 !border-red-200 hover:!bg-red-50"
                onClick={() => {
                  setConfirm({ type: 'delete', review: viewing });
                  setViewing(null);
                }}
              >
                <Trash2 size={16} /> Xoá
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm dialog */}
      <ConfirmDialog
        isOpen={confirm?.type === 'update'}
        onClose={() => setConfirm(null)}
        onConfirm={() => handleUpdateStatus(confirm.review, confirm.status)}
        title={
          confirm?.status === 'approved'
            ? 'Hiển thị đánh giá?'
            : confirm?.status === 'hidden'
            ? 'Ẩn đánh giá này?'
            : 'Đánh dấu là spam?'
        }
        message={
          confirm?.status === 'approved'
            ? 'Đánh giá sẽ hiển thị công khai trên trang dịch vụ.'
            : confirm?.status === 'hidden'
            ? 'Đánh giá sẽ bị ẩn khỏi trang dịch vụ.'
            : 'Đánh giá sẽ bị ẩn và đánh dấu là spam.'
        }
        confirmText={
          confirm?.status === 'approved' ? 'Hiển thị' : confirm?.status === 'hidden' ? 'Ẩn' : 'Đánh dấu spam'
        }
        variant={confirm?.status === 'approved' ? 'info' : 'warning'}
      />

      <ConfirmDialog
        isOpen={confirm?.type === 'delete'}
        onClose={() => setConfirm(null)}
        onConfirm={() => handleDelete(confirm.review)}
        title="Xoá đánh giá?"
        message="Hành động này không thể hoàn tác. Đánh giá sẽ bị xoá vĩnh viễn."
        confirmText="Xoá vĩnh viễn"
        variant="danger"
      />
    </motion.div>
  );
}

// ============ Sub components ============
function ReviewRow({ review, onView, onUpdateStatus, onDelete }) {
  const status = review.status || 'approved';
  const statusBadge = {
    approved: { label: 'Hiển thị', color: 'bg-green-100 text-green-700' },
    hidden: { label: 'Đã ẩn', color: 'bg-gray-100 text-gray-600' },
    spam: { label: 'Spam', color: 'bg-red-100 text-red-700' },
  };
  const sb = statusBadge[status];
  const hasPartnerReply = !!review.partnerReplyText;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-start gap-3">
        <img
          src={review.userAvatar}
          alt={review.userName}
          className="w-10 h-10 rounded-full object-cover shrink-0"
          onError={(e) => {
            e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(review.userName)}&background=0A68FF&color=fff`;
          }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap mb-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-gray-900">{review.userName || 'Khách hàng'}</span>
              <RatingStars rating={review.rating} size="sm" showValue={false} />
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${sb.color}`}>
                {sb.label}
              </span>
              {hasPartnerReply && (
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                  💬 Đã phản hồi
                </span>
              )}
            </div>
            <span className="text-xs text-gray-500">
              {new Date(review.date || review.createdAt).toLocaleDateString('vi-VN')}
            </span>
          </div>
          <p className="text-xs text-gray-500 mb-1">
            Dịch vụ: <span className="text-gray-700 font-medium">{review.serviceName || '—'}</span>
          </p>
          <p className="text-sm text-gray-700 line-clamp-2 mb-2">{review.comment}</p>
          {hasPartnerReply && (
            <div className="bg-blue-50 border-l-4 border-blue-400 rounded-lg p-2 mb-3">
              <p className="text-xs font-bold text-blue-700 mb-1">Phản hồi từ đối tác</p>
              <p className="text-sm text-gray-700 line-clamp-2">{review.partnerReplyText}</p>
            </div>
          )}

          <div className="flex items-center justify-between flex-wrap gap-2">
            <button
              onClick={onView}
              className="text-xs text-[#0A68FF] hover:underline font-medium inline-flex items-center gap-1"
            >
              <Eye size={14} /> Xem chi tiết
            </button>
            <div className="flex gap-1">
              {status !== 'approved' && (
                <button
                  onClick={() => onUpdateStatus('approved')}
                  className="px-2.5 py-1 text-xs bg-green-50 text-green-700 hover:bg-green-100 rounded-lg inline-flex items-center gap-1"
                  title="Hiển thị"
                >
                  <CheckCircle2 size={14} /> Hiển thị
                </button>
              )}
              {status !== 'hidden' && (
                <button
                  onClick={() => onUpdateStatus('hidden')}
                  className="px-2.5 py-1 text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg inline-flex items-center gap-1"
                  title="Ẩn"
                >
                  <EyeOff size={14} /> Ẩn
                </button>
              )}
              {status !== 'spam' && (
                <button
                  onClick={() => onUpdateStatus('spam')}
                  className="px-2.5 py-1 text-xs bg-orange-50 text-orange-700 hover:bg-orange-100 rounded-lg inline-flex items-center gap-1"
                  title="Spam"
                >
                  <Flag size={14} /> Spam
                </button>
              )}
              <button
                onClick={onDelete}
                className="px-2.5 py-1 text-xs bg-red-50 text-red-700 hover:bg-red-100 rounded-lg inline-flex items-center gap-1"
                title="Xoá"
              >
                <Trash2 size={14} /> Xoá
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
