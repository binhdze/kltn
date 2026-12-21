import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, Loader2, MessageCircle, Trash2, Search, Filter, ChevronDown, X, ArrowUpDown } from 'lucide-react';
import { PageHeader, Button, EmptyState, RatingStars } from '../../components/common';
import { reviewService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const RATING_OPTIONS = [
  { key: 'all', label: 'Tất cả rating' },
  { key: '5', label: '5 ⭐' },
  { key: '4', label: '4 ⭐ trở lên' },
  { key: '3', label: '3 ⭐ trở lên' },
  { key: '2', label: '2 ⭐ trở lên' },
  { key: '1', label: '1 ⭐ trở lên' },
];

const SERVICE_TYPE_OPTIONS = [
  { key: 'all', label: 'Tất cả loại' },
  { key: 'hotel', label: 'Khách sạn' },
  { key: 'tour', label: 'Tour' },
  { key: 'activity', label: 'Hoạt động' },
];

const SORT_OPTIONS = [
  { key: 'newest', label: 'Mới nhất' },
  { key: 'oldest', label: 'Cũ nhất' },
  { key: 'rating_desc', label: 'Rating cao → thấp' },
  { key: 'rating_asc', label: 'Rating thấp → cao' },
];

export default function MyReviewsPage() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [reviews, setReviews] = useState([]);

  // Filter & sort state
  const [searchTerm, setSearchTerm] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [serviceTypeFilter, setServiceTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);

  const fetch = async () => {
    setIsLoading(true);
    try {
      const res = await reviewService.getMyReviews();
      // `call()` wrap thành { success, data }; unwrap để lấy array
      const arr = Array.isArray(res) ? res : (res?.data ?? []);
      setReviews(arr);
    } catch (e) {
      const msg = e.normalized?.message || e.message || 'Lỗi không xác định';
      dispatch(showToast({ type: 'error', message: `Không tải được đánh giá: ${msg}` }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetch();
  }, []);

  // Filter + sort dữ liệu
  const filteredReviews = useMemo(() => {
    let arr = [...reviews];

    // 1. Search theo tên dịch vụ / nội dung
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      arr = arr.filter((r) => {
        const hay = [r.serviceName, r.comment]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
    }

    // 2. Rating tối thiểu (vd: "4" = rating >= 4)
    if (ratingFilter !== 'all') {
      const min = Number(ratingFilter);
      arr = arr.filter((r) => Number(r.rating || 0) >= min);
    }

    // 3. Loại dịch vụ
    if (serviceTypeFilter !== 'all') {
      arr = arr.filter((r) => (r.serviceType || '').toLowerCase() === serviceTypeFilter);
    }

    // 4. Sort
    arr.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
        case 'rating_desc':
          return (Number(b.rating) || 0) - (Number(a.rating) || 0);
        case 'rating_asc':
          return (Number(a.rating) || 0) - (Number(b.rating) || 0);
        case 'newest':
        default:
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      }
    });

    return arr;
  }, [reviews, searchTerm, ratingFilter, serviceTypeFilter, sortBy]);

  const activeFilterCount =
    (ratingFilter !== 'all' ? 1 : 0) +
    (serviceTypeFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0);

  const resetFilters = () => {
    setSearchTerm('');
    setRatingFilter('all');
    setServiceTypeFilter('all');
    setSortBy('newest');
  };

  const handleDelete = async (review) => {
    if (!confirm('Xoá đánh giá này?')) return;
    try {
      const res = await reviewService.deleteMyReview(review.publicId || review.id);
      if (res?.success === false) {
        throw new Error(res.error || 'Xoá thất bại');
      }
      dispatch(showToast({ type: 'success', message: 'Đã xoá đánh giá' }));
      fetch();
    } catch (e) {
      dispatch(showToast({ type: 'error', message: e.message || 'Xoá thất bại' }));
    }
  };

  const formatDate = (d) => {
    if (!d) return '';
    const dt = new Date(d);
    return dt.toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const serviceTypeLabel = (type) => {
    if (type === 'hotel') return 'Khách sạn';
    if (type === 'tour') return 'Tour';
    if (type === 'activity') return 'Hoạt động';
    return type || '—';
  };

  return (
    <div className="min-h-screen bg-[var(--color-neutral-50,#f9fafb)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Đánh giá của tôi"
          subtitle={`${filteredReviews.length}/${reviews.length} đánh giá`}
        />

        {/* ====== FILTER BAR ====== */}
        {!isLoading && reviews.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-4">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search */}
              <div className="relative flex-1">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  size={18}
                />
                <input
                  type="text"
                  placeholder="Tìm theo tên dịch vụ hoặc nội dung đánh giá..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 focus:border-[#FF6436]"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    title="Xoá tìm kiếm"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              {/* Sort dropdown */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none pl-10 pr-9 py-2.5 border border-gray-200 rounded-xl bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 focus:border-[#FF6436] cursor-pointer"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ArrowUpDown
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  size={16}
                />
              </div>

              {/* Filter button + dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="w-full md:w-auto px-4 py-2.5 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 inline-flex items-center justify-center gap-2"
                >
                  <Filter size={18} />
                  Lọc
                  {activeFilterCount > 0 && (
                    <span className="ml-1 px-2 py-0.5 bg-[#FF6436] text-white text-xs font-semibold rounded-full">
                      {activeFilterCount}
                    </span>
                  )}
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${showFilters ? 'rotate-180' : ''}`}
                  />
                </button>
                {showFilters && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowFilters(false)}
                    />
                    <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-lg border border-gray-100 p-4 z-20 space-y-4">
                      {/* Rating */}
                      <div>
                        <p className="text-xs font-semibold text-gray-500 mb-2 uppercase">
                          Rating tối thiểu
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          {RATING_OPTIONS.map((opt) => (
                            <button
                              key={opt.key}
                              onClick={() => setRatingFilter(opt.key)}
                              className={`px-3 py-2 rounded-lg text-sm border transition-colors ${
                                ratingFilter === opt.key
                                  ? 'bg-[#FF6436] text-white border-[#FF6436]'
                                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Service type */}
                      <div>
                        <p className="text-xs font-semibold text-gray-500 mb-2 uppercase">
                          Loại dịch vụ
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {SERVICE_TYPE_OPTIONS.map((opt) => (
                            <button
                              key={opt.key}
                              onClick={() => setServiceTypeFilter(opt.key)}
                              className={`px-3 py-2 rounded-lg text-sm border transition-colors ${
                                serviceTypeFilter === opt.key
                                  ? 'bg-[#FF6436] text-white border-[#FF6436]'
                                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Reset */}
                      {activeFilterCount > 0 && (
                        <button
                          onClick={resetFilters}
                          className="w-full px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg border border-gray-200"
                        >
                          Đặt lại bộ lọc
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Active filter chips */}
            {(ratingFilter !== 'all' || serviceTypeFilter !== 'all' || searchTerm) && (
              <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-gray-100">
                {searchTerm && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                    Tìm: "{searchTerm}"
                    <button onClick={() => setSearchTerm('')} className="hover:text-gray-900">
                      <X size={12} />
                    </button>
                  </span>
                )}
                {ratingFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-orange-50 text-[#FF6436] text-xs rounded-full">
                    Từ {ratingFilter} ⭐
                    <button onClick={() => setRatingFilter('all')} className="hover:text-[#cc4f2a]">
                      <X size={12} />
                    </button>
                  </span>
                )}
                {serviceTypeFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-orange-50 text-[#FF6436] text-xs rounded-full">
                    {serviceTypeLabel(serviceTypeFilter)}
                    <button onClick={() => setServiceTypeFilter('all')} className="hover:text-[#cc4f2a]">
                      <X size={12} />
                    </button>
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-[#FF6436]" size={32} />
          </div>
        ) : reviews.length === 0 ? (
          <EmptyState
            icon={<MessageCircle size={48} className="text-gray-300" />}
            title="Bạn chưa có đánh giá nào"
            description="Hoàn thành đơn hàng để có thể đánh giá dịch vụ."
            action={
              <Link to="/orders">
                <Button>Xem đơn hàng</Button>
              </Link>
            }
          />
        ) : filteredReviews.length === 0 ? (
          <EmptyState
            icon={<Search size={48} className="text-gray-300" />}
            title="Không tìm thấy đánh giá phù hợp"
            description="Thử thay đổi bộ lọc hoặc tìm kiếm khác."
            action={
              <Button variant="outline" onClick={resetFilters}>
                Đặt lại bộ lọc
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((r) => (
              <motion.div
                key={r.publicId || r.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100"
              >
                <div className="flex items-start gap-4">
                  {r.serviceImage ? (
                    <img
                      src={r.serviceImage}
                      alt={r.serviceName}
                      className="w-20 h-20 rounded-xl object-cover shrink-0 bg-gray-100"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        e.currentTarget.nextElementSibling?.classList.remove('hidden');
                      }}
                    />
                  ) : null}
                  <div
                    className={`w-20 h-20 rounded-xl shrink-0 bg-gradient-to-br from-orange-100 to-orange-50 flex items-center justify-center text-[#FF6436] ${
                      r.serviceImage ? 'hidden' : ''
                    }`}
                    aria-hidden="true"
                  >
                    <MessageCircle size={28} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/service/${r.serviceType || 'hotel'}/${r.servicePublicId || r.serviceId}`}
                          className="font-semibold text-gray-900 hover:text-[#FF6436] truncate block"
                        >
                          {r.serviceName || 'Dịch vụ'}
                        </Link>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <RatingStars rating={r.rating || 0} readOnly size="sm" showValue={false} />
                          {r.serviceType && (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                              {serviceTypeLabel(r.serviceType)}
                            </span>
                          )}
                          <span className="text-xs text-gray-500">{formatDate(r.createdAt)}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDelete(r)}
                        className="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50"
                        title="Xoá đánh giá"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="mt-3 text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                      {r.comment}
                    </p>
                    {r.partnerReplyText && (
                      <div className="mt-3 pl-4 border-l-2 border-[#FF6436]/30 bg-orange-50/50 rounded-r-lg py-2 pr-3">
                        <p className="text-xs font-semibold text-[#FF6436] mb-1">
                          Phản hồi từ đối tác
                        </p>
                        <p className="text-sm text-gray-700">{r.partnerReplyText}</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}