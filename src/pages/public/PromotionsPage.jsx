import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Ticket, Calendar, Percent, Search, SlidersHorizontal, X, Tag } from 'lucide-react';
import { voucherService } from '../../services/voucherService';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const fmtVND = (n) => (n != null ? Number(n).toLocaleString('vi-VN') + 'đ' : '—');

const formatDiscount = (v) => {
  if (v.discountType === 'percentage') return `${v.discountValue}%`;
  return fmtVND(v.discountValue);
};

const DISCOUNT_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'percentage', label: 'Giảm %' },
  { id: 'fixed', label: 'Giảm cố định' },
];

const SORT_OPTIONS = [
  { id: 'expiry', label: 'Hết hạn sớm' },
  { id: 'discount', label: 'Giảm nhiều nhất' },
  { id: 'newest', label: 'Mới nhất' },
];

const VOUCHER_SERVICE_TYPES = [
  ['hotel', /khách sạn|\bhotel\b|lưu trú/],
  ['tour', /\btour\b|du lịch trọn gói/],
  ['flight', /máy bay|chuyến bay|\bflight\b/],
  ['train', /tàu hỏa|vé tàu|\btrain\b/],
  ['bus', /xe khách|xe giường nằm|\bbus\b/],
  ['activity', /hoạt động|tham quan|vui chơi/],
];

function getApplicableServicesLink(voucher) {
  for (const value of [voucher?.title, voucher?.description]) {
    const text = String(value || '').toLocaleLowerCase('vi');
    if (/\bcombo\b/.test(text)) return '/search?type=combo';
    const matches = VOUCHER_SERVICE_TYPES.filter(([, pattern]) => pattern.test(text));
    if (matches.length === 1) return '/search?type=' + matches[0][0];
    if (matches.length > 1) break;
  }
  return '/search?type=all';
}

export default function PromotionsPage() {
  const dispatch = useDispatch();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter / sort state
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('expiry');
  const [onlyAvailable, setOnlyAvailable] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await voucherService.listActive();
        if (cancelled) return;
        const list = Array.isArray(res) ? res : (res?.data ?? []);
        setOffers(list);
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Không thể tải mã khuyến mãi');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      dispatch(showToast({ type: 'success', message: `Đã sao chép mã ${code}` }));
    } catch {
      dispatch(showToast({ type: 'info', message: `Mã: ${code}` }));
    }
  };

  // Derived list — lọc + sắp xếp trên client (danh sách nhỏ ≤ vài chục mã)
  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const today = new Date(); today.setHours(0, 0, 0, 0);

    let list = offers.filter((v) => {
      if (!v) return false;
      if (typeFilter !== 'all' && v.discountType !== typeFilter) return false;
      if (onlyAvailable) {
        const remaining = Math.max(0, (v.quantity || 0) - (v.used || 0));
        if (remaining <= 0) return false;
        if (v.validTo) {
          const end = new Date(v.validTo + 'T23:59:59');
          if (!Number.isNaN(end.getTime()) && end < today) return false;
        }
      }
      if (q) {
        const hay = [
          v.code, v.title, v.description,
        ].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = list.slice().sort((a, b) => {
      if (sortBy === 'expiry') {
        const ea = a.validTo ? new Date(a.validTo).getTime() : Infinity;
        const eb = b.validTo ? new Date(b.validTo).getTime() : Infinity;
        return ea - eb;
      }
      if (sortBy === 'discount') {
        const va = a.discountType === 'percentage' ? a.discountValue : (a.discountValue / 1000000);
        const vb = b.discountType === 'percentage' ? b.discountValue : (b.discountValue / 1000000);
        return vb - va;
      }
      // newest
      const ca = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const cb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return cb - ca;
    });

    return list;
  }, [offers, search, typeFilter, sortBy, onlyAvailable]);

  const hasActiveFilter = search.trim() !== '' || typeFilter !== 'all' || !onlyAvailable || sortBy !== 'expiry';

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setSortBy('expiry');
    setOnlyAvailable(true);
  };

  return (
    <main className="max-w-6xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Tag className="text-[#0A68FF]" size={28} />
          Mã khuyến mãi
        </h1>
        <p className="text-gray-500">
          Danh sách mã giảm giá đang hoạt động. Sao chép và dán vào trang thanh toán để được giảm giá.
        </p>
      </div>

      {error && (
        <p role="alert" className="mb-4 text-red-600">{error}</p>
      )}

      {/* Filter bar */}
      <div className="bg-white border border-gray-200 rounded-2xl p-4 md:p-5 mb-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Search input */}
          <div className="relative flex-1 min-w-0">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã, tiêu đề hoặc mô tả…"
              className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:border-[#0A68FF] focus:ring-2 focus:ring-blue-100 text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
                aria-label="Xóa tìm kiếm"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Discount type toggle */}
          <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
            {DISCOUNT_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTypeFilter(f.id)}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  typeFilter === f.id
                    ? 'bg-white text-[#0A68FF] shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Sort */}
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-gray-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-[#0A68FF] focus:ring-2 focus:ring-blue-100 text-sm bg-white"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Second row: only-available toggle + result count + reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-[#0A68FF] focus:ring-[#0A68FF]"
              />
              Chỉ hiển thị mã còn lượt & còn hạn
            </label>
            {!loading && (
              <span className="text-sm text-gray-500">
                {filteredOffers.length}/{offers.length} mã
              </span>
            )}
          </div>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-sm text-[#0A68FF] hover:underline font-medium"
            >
              Đặt lại bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0A68FF]" />
        </div>
      ) : offers.length === 0 ? (
        <div className="p-12 bg-white border border-gray-200 rounded-xl text-center text-gray-500">
          Hiện chưa có mã khuyến mãi khả dụng.
        </div>
      ) : filteredOffers.length === 0 ? (
        <div className="p-12 bg-white border border-gray-200 rounded-xl text-center">
          <p className="text-gray-500 mb-3">Không tìm thấy mã nào khớp với bộ lọc hiện tại.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="text-sm text-[#0A68FF] hover:underline font-medium"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {filteredOffers.map((v) => {
            const remaining = Math.max(0, (v.quantity || 0) - (v.used || 0));
            const validTo = v.validTo ? new Date(v.validTo + 'T00:00:00').toLocaleDateString('vi-VN') : '—';
            const lowStock = remaining > 0 && remaining <= 20;
            const outOfStock = remaining <= 0;
            return (
              <article
                key={v.publicId || v.code}
                className={`group relative flex flex-col h-full border border-gray-200 rounded-2xl bg-white p-6 transition-all hover:shadow-lg hover:-translate-y-0.5 ${
                  outOfStock ? 'opacity-60' : ''
                }`}
              >
                {/* Header: badge + title + desc (fixed height zone via min-h) */}
                <header className="flex items-start gap-3 mb-4">
                  <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center flex-shrink-0">
                    <Ticket className="text-orange-500" size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        v.discountType === 'percentage' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {v.discountType === 'percentage' ? 'Giảm %' : 'Giảm cố định'}
                      </span>
                      {lowStock && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-red-100 text-red-700">
                          Sắp hết
                        </span>
                      )}
                      {outOfStock && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-gray-200 text-gray-600">
                          Hết lượt
                        </span>
                      )}
                    </div>
                    <h2 className="font-bold text-gray-900 leading-snug line-clamp-2 min-h-[2.75rem]">
                      {v.title || v.code}
                    </h2>
                  </div>
                </header>

                {/* Description — cố định chiều cao để card đều nhau */}
                <p className="text-sm text-gray-500 line-clamp-2 min-h-[2.5rem] mb-4">
                  {v.description || 'Mã giảm giá đặc biệt từ VinTravel dành cho bạn.'}
                </p>

                {/* Discount amount highlight */}
                <div className="rounded-xl bg-gradient-to-br from-orange-50 to-red-50 border border-orange-100 p-3 mb-4">
                  <p className="flex items-center gap-2 text-green-600 font-bold text-lg">
                    <Percent size={16} /> Giảm {formatDiscount(v)}
                  </p>
                </div>

                {/* Conditions (flex-grow để đẩy footer xuống đáy) */}
                <div className="space-y-1.5 text-sm flex-1">
                  {v.minOrderValue > 0 && (
                    <p className="flex items-baseline justify-between gap-2 text-gray-600">
                      <span className="text-gray-500">Đơn tối thiểu</span>
                      <span className="font-medium text-gray-800">{fmtVND(v.minOrderValue)}</span>
                    </p>
                  )}
                  {v.discountType === 'percentage' && v.maxDiscount > 0 && (
                    <p className="flex items-baseline justify-between gap-2 text-gray-600">
                      <span className="text-gray-500">Giảm tối đa</span>
                      <span className="font-medium text-gray-800">{fmtVND(v.maxDiscount)}</span>
                    </p>
                  )}
                  <p className="flex items-center justify-between gap-2 text-gray-600">
                    <span className="flex items-center gap-1.5 text-gray-500">
                      <Calendar size={13} /> Hạn dùng
                    </span>
                    <span className="font-medium text-gray-800">{validTo}</span>
                  </p>
                  <p className="flex items-baseline justify-between gap-2 text-gray-600">
                    <span className="text-gray-500">Còn lại</span>
                    <span className={`font-medium ${lowStock ? 'text-red-600' : 'text-gray-800'}`}>
                      {remaining} lượt
                    </span>
                  </p>
                </div>

                {/* Footer: code + actions (luôn ở đáy card) */}
                <div className="mt-5 pt-4 border-t border-dashed border-gray-200">
                  <button
                    type="button"
                    onClick={() => handleCopy(v.code)}
                    disabled={outOfStock}
                    className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-[#0A68FF] rounded-lg py-3 font-mono font-bold text-[#0A68FF] hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                  >
                    <Copy size={16} />
                    {v.code}
                  </button>

                  <Link
                    to={getApplicableServicesLink(v)}
                    className="mt-3 block text-center text-sm text-[#0A68FF] font-medium hover:underline"
                  >
                    Xem dịch vụ áp dụng →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
