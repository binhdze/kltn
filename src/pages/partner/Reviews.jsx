import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search, Star, MessageCircle, Send, RefreshCw, Filter,
  ChevronDown, Trash2, Reply, Edit2, CheckCircle2,
} from 'lucide-react';
import {
  PageHeader, Button, Modal, StatCard, EmptyState, RatingStars,
} from '../../components/common';
import { reviewService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const STATUS_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ phản hồi' },
  { key: 'replied', label: 'Đã phản hồi' },
];

const RATING_OPTIONS = [
  { key: 'all', label: 'Tất cả' },
  { key: '5', label: '5 ⭐' },
  { key: '4', label: '4 ⭐' },
  { key: '3', label: '3 ⭐' },
  { key: '2', label: '2 ⭐' },
  { key: '1', label: '1 ⭐' },
];

export default function PartnerReviews() {
  const dispatch = useDispatch();

  const [isLoading, setIsLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total: 0, replied: 0, pending: 0, avgRating: 0 });
  const [statusTab, setStatusTab] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [replying, setReplying] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const fetchReviews = async () => {
    setIsLoading(true);
    try {
      const res = await reviewService.getPartnerReviews();
      const payload = res?.data ?? res ?? {};
      const arr = Array.isArray(payload) ? payload : (payload.reviews ?? []);
      const repliedCount = arr.filter((r) => !!r.partnerReplyText).length;
      const pendingCount = arr.length - repliedCount;
      const avg =
        arr.length > 0
          ? (arr.reduce((s, r) => s + (r.rating || 0), 0) / arr.length).toFixed(1)
          : 0;
      setReviews(arr);
      setStats({
        total: arr.length,
        replied: repliedCount,
        pending: pendingCount,
        avgRating: avg,
      });
    } catch {
      dispatch(showToast({ type: 'error', message: 'Không tải được đánh giá' }));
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

  const handleReply = async () => {
    if (!replying || !replyText.trim()) return;
    const res = await reviewService.replyToReview(replying.publicId || replying.id, replyText.trim());
    if (res) {
      dispatch(showToast({ type: 'success', message: 'Đã gửi phản hồi' }));
      setReplying(null);
      setReplyText('');
      fetchReviews();
    } else {
      dispatch(showToast({ type: 'error', message: 'Gửi phản hồi thất bại' }));
    }
  };

  const handleDeleteReply = async (review) => {
    if (!confirm('Xoá phản hồi này?')) return;
    const res = await reviewService.deletePartnerReply(review.publicId || review.id);
    if (res) {
      dispatch(showToast({ type: 'success', message: 'Đã xoá phản hồi' }));
      fetchReviews();
    } else {
      dispatch(showToast({ type: 'error', message: 'Xoá thất bại' }));
    }
  };

  const counts = {
    all: stats.total,
    pending: stats.pending,
    replied: stats.replied,
  };

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (statusTab === 'pending' && r.partnerReplyText) return false;
      if (statusTab === 'replied' && !r.partnerReplyText) return false;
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

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Đánh giá từ khách hàng"
        subtitle={`${stats.total} đánh giá · Trung bình ${stats.avgRating} ⭐ · ${stats.pending} chờ phản hồi`}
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
          icon={<MessageCircle className="text-[#FF6436]" />}
        />
        <StatCard
          label="Điểm trung bình"
          value={stats.avgRating}
          icon={<Star className="text-yellow-500" />}
          small
        />
        <StatCard
          label="Chờ phản hồi"
          value={stats.pending}
          icon={<Reply className="text-orange-500" />}
          accent={stats.pending > 0 ? 'orange' : 'default'}
        />
        <StatCard
          label="Đã phản hồi"
          value={stats.replied}
          icon={<CheckCircle2 className="text-green-500" />}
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
                ? 'bg-[#FF6436] text-white'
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

      {/* Search + rating filter */}
      <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Tìm theo tên khách, nội dung, dịch vụ..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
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
                      ratingFilter === opt.key ? 'bg-orange-50 text-[#FF6436] font-medium' : ''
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
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6436]" />
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={<MessageCircle className="w-12 h-12" />}
          title="Chưa có đánh giá nào"
          description="Khi khách hàng đánh giá dịch vụ của bạn, chúng sẽ hiển thị ở đây"
        />
      ) : (
        <div className="space-y-3">
          {filteredReviews.map((r) => (
            <ReviewRow
              key={r.publicId || r.id}
              review={r}
              onReply={() => {
                setReplying(r);
                setReplyText(r.partnerReplyText || '');
              }}
              onDeleteReply={() => handleDeleteReply(r)}
            />
          ))}
        </div>
      )}

      {/* Reply modal */}
      <Modal
        isOpen={!!replying}
        onClose={() => {
          setReplying(null);
          setReplyText('');
        }}
        title={replying?.partnerReplyText ? 'Chỉnh sửa phản hồi' : 'Phản hồi đánh giá'}
        size="md"
      >
        {replying && (
          <div className="space-y-4">
            {/* Review gốc */}
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <img
                  src={replying.userAvatar}
                  alt={replying.userName}
                  className="w-9 h-9 rounded-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(replying.userName)}&background=FF6436&color=fff`;
                  }}
                />
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 text-sm">{replying.userName}</p>
                  <p className="text-xs text-gray-500">{replying.serviceName}</p>
                </div>
                <RatingStars rating={replying.rating} size="sm" showValue={false} />
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">{replying.comment}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phản hồi của bạn
              </label>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Cảm ơn quý khách đã đánh giá..."
                rows={5}
                maxLength={500}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 resize-none"
              />
              <div className="flex items-center justify-between mt-1">
                <p className="text-xs text-gray-500">
                  💡 Mẹo: Phản hồi chuyên nghiệp, lịch sự giúp tăng uy tín đối tác
                </p>
                <p className="text-xs text-gray-500">{replyText.length}/500</p>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setReplying(null);
                  setReplyText('');
                }}
              >
                Huỷ
              </Button>
              <Button
                className="!bg-[#FF6436] hover:!bg-[#E85A2A]"
                disabled={!replyText.trim()}
                onClick={handleReply}
              >
                <Send size={16} /> {replying.partnerReplyText ? 'Cập nhật' : 'Gửi phản hồi'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </motion.div>
  );
}

// ============ Sub components ============
function ReviewRow({ review, onReply, onDeleteReply }) {
  const hasReply = !!review.partnerReplyText;
  const ratingColors = {
    5: 'text-green-600 bg-green-50',
    4: 'text-blue-600 bg-blue-50',
    3: 'text-yellow-600 bg-yellow-50',
    2: 'text-orange-600 bg-orange-50',
    1: 'text-red-600 bg-red-50',
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-start gap-3">
        <img
          src={review.userAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(review.userName || 'U')}&background=FF6436&color=fff`}
          alt={review.userName || 'Khách hàng'}
          className="w-11 h-11 rounded-full object-cover shrink-0"
          onError={(e) => {
            e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(review.userName || 'U')}&background=FF6436&color=fff`;
          }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap mb-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-gray-900">{review.userName || 'Khách hàng'}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 ${
                  ratingColors[review.rating] || ratingColors[3]
                }`}
              >
                <Star size={12} className="fill-current" /> {review.rating}.0
              </span>
              {!hasReply && (
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
                  Chờ phản hồi
                </span>
              )}
            </div>
            <span className="text-xs text-gray-500">
              {new Date(review.date || review.createdAt).toLocaleDateString('vi-VN')}
            </span>
          </div>
          <p className="text-xs text-gray-500 mb-2">
            🏨 {review.serviceName || 'Dịch vụ'}
          </p>
          <p className="text-sm text-gray-700 leading-relaxed mb-3 whitespace-pre-wrap">{review.comment}</p>

          {/* Phản hồi hiện tại (nếu có) */}
          {hasReply && (
            <div className="bg-orange-50 border-l-4 border-[#FF6436] rounded-lg p-3 mb-3">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-bold text-[#FF6436]">Phản hồi của bạn</p>
                <span className="text-xs text-gray-500">
                  {new Date(review.partnerRepliedAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{review.partnerReplyText}</p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            {hasReply ? (
              <>
                <button
                  onClick={onDeleteReply}
                  className="px-3 py-1.5 text-xs bg-red-50 text-red-700 hover:bg-red-100 rounded-lg inline-flex items-center gap-1"
                >
                  <Trash2 size={14} /> Xoá
                </button>
                <button
                  onClick={onReply}
                  className="px-3 py-1.5 text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg inline-flex items-center gap-1"
                >
                  <Edit2 size={14} /> Sửa
                </button>
              </>
            ) : (
              <button
                onClick={onReply}
                className="px-3 py-1.5 text-xs bg-[#FF6436] text-white hover:bg-[#E85A2A] rounded-lg inline-flex items-center gap-1 font-medium"
              >
                <Reply size={14} /> Phản hồi
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
