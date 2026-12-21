import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Star, Shield, BadgeCheck, MessageCircle, MapPin, Phone, Mail,
  Calendar, Clock, Languages, Building2, CheckCircle2, Award,
  TrendingUp, Users, ArrowRight, Loader2, Package, Sparkles,
  ChevronLeft, ThumbsUp, Image as ImageIcon, Briefcase, Tag,
  Search, X, Filter, Hotel, Plane, Bus, Train, MapPinned, Compass,
} from 'lucide-react';
import {
  Button, RatingStars, ProviderCard, ChatModal, ServiceCard, Skeleton
} from '../../components/common';
import { providerService, searchService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

// ============== Helpers ==============

// Bỏ dấu tiếng Việt + lowercase để search "nha trang" khớp "Nha Trang", "NHA TRANG", ...
function vnNormalize(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

// Lấy tên thành phố chính từ chuỗi location kiểu "Nha Trang, Khánh Hòa" → "Nha Trang"
function extractCity(location) {
  if (!location) return '';
  return String(location).split(',')[0].trim();
}

const SERVICE_TYPE_LABEL = {
  hotel:    { label: 'Khách sạn',     icon: Hotel,    emoji: '🏨', color: 'bg-blue-50 text-blue-700' },
  tour:     { label: 'Tour',          icon: Compass,  emoji: '🗺️', color: 'bg-orange-50 text-orange-700' },
  activity: { label: 'Hoạt động',     icon: MapPinned, emoji: '🎢', color: 'bg-pink-50 text-pink-700' },
  flight:   { label: 'Vé máy bay',    icon: Plane,    emoji: '✈️', color: 'bg-indigo-50 text-indigo-700' },
  train:    { label: 'Vé tàu',        icon: Train,    emoji: '🚆', color: 'bg-emerald-50 text-emerald-700' },
  bus:      { label: 'Vé xe',         icon: Bus,      emoji: '🚌', color: 'bg-yellow-50 text-yellow-700' },
};

// Filter chips cho service type — dùng khi muốn lọc 1 loại duy nhất
const SERVICE_TYPE_FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'hotel', label: 'Khách sạn', emoji: '🏨' },
  { key: 'tour', label: 'Tour', emoji: '🗺️' },
  { key: 'activity', label: 'Hoạt động', emoji: '🎢' },
  { key: 'flight', label: 'Bay', emoji: '✈️' },
  { key: 'train', label: 'Tàu', emoji: '🚆' },
  { key: 'bus', label: 'Xe', emoji: '🚌' },
];

// Nhóm hiển thị section trong tab Dịch vụ
const SERVICE_GROUPS = [
  { key: 'hotel',    title: 'Khách sạn & Lưu trú', icon: Hotel,    match: (t) => t === 'hotel' },
  { key: 'tour',     title: 'Tour du lịch',         icon: Compass,  match: (t) => t === 'tour' },
  { key: 'activity', title: 'Hoạt động & Trải nghiệm', icon: MapPinned, match: (t) => t === 'activity' },
  { key: 'transport', title: 'Vận chuyển (Bay · Tàu · Xe)', icon: Plane, match: (t) => t === 'flight' || t === 'train' || t === 'bus' },
];

const TABS = [
  { key: 'services', label: 'Dịch vụ', icon: Package },
  { key: 'reviews', label: 'Đánh giá', icon: Star },
  { key: 'about', label: 'Giới thiệu', icon: Building2 },
];

export default function ProviderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [provider, setProvider] = useState(null);
  const [services, setServices] = useState([]);
  const [reviewsData, setReviewsData] = useState({ reviews: [], total: 0, average: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('services');
  const [serviceTypeFilter, setServiceTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all'); // 'all' hoặc publicId của destination
  const [destinations, setDestinations] = useState([]);
  const [showChat, setShowChat] = useState(false);

  // Load provider + services + reviews + destinations
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        const [provRes, servRes, revRes, destRes] = await Promise.all([
          providerService.getProviderById(id),
          providerService.getProviderServices(id),
          providerService.getProviderReviews(id),
          searchService.getDestinations().catch(() => ({ success: false, data: [] })),
        ]);
        if (cancelled) return;
        if (provRes.success) setProvider(provRes.data);
        if (servRes.success) setServices(servRes.data);
        if (revRes.success) setReviewsData(revRes.data);
        if (destRes.success && Array.isArray(destRes.data)) {
          setDestinations(destRes.data.filter((d) => d.active !== false));
        }
      } catch (e) {
        console.error('Load provider error:', e);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Áp dụng filter + search
  const filteredServices = useMemo(() => {
    const q = vnNormalize(searchQuery);
    const cityName = cityFilter === 'all'
      ? null
      : vnNormalize(destinations.find((d) => d.publicId === cityFilter)?.name);

    return services.filter((s) => {
      // 1. Lọc theo loại dịch vụ
      const type = s.type || s.serviceType;
      if (serviceTypeFilter !== 'all' && type !== serviceTypeFilter) return false;

      // 2. Lọc theo tỉnh thành
      if (cityName) {
        const svcCity = vnNormalize(extractCity(s.location));
        if (!svcCity || !svcCity.includes(cityName)) return false;
      }

      // 3. Lọc theo tên (không dấu, không phân biệt hoa/thường)
      if (q) {
        const name = vnNormalize(s.name);
        if (!name.includes(q)) return false;
      }

      return true;
    });
  }, [services, serviceTypeFilter, searchQuery, cityFilter, destinations]);

  // Gom nhóm dịch vụ theo section
  const groupedServices = useMemo(() => {
    const groups = {};
    SERVICE_GROUPS.forEach((g) => {
      groups[g.key] = filteredServices.filter((s) => g.match(s.type || s.serviceType));
    });
    return groups;
  }, [filteredServices]);

  // Danh sách tỉnh thành có dịch vụ (tự suy ra từ location) — dùng cho gợi ý
  const availableCities = useMemo(() => {
    const set = new Map(); // name → publicId|null
    services.forEach((s) => {
      const c = extractCity(s.location);
      if (!c) return;
      const key = vnNormalize(c);
      if (!set.has(key)) {
        // Tìm trong destinations để lấy publicId
        const match = destinations.find((d) => vnNormalize(d.name) === key);
        set.set(key, match?.publicId || null);
      }
    });
    return Array.from(set.entries())
      .map(([nameKey, publicId]) => {
        const d = destinations.find((x) => vnNormalize(x.name) === nameKey);
        return { nameKey, publicId, name: d?.name || (services.find((s) => vnNormalize(extractCity(s.location)) === nameKey)?.location?.split(',')[0] || ''), region: d?.region };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [services, destinations]);

  // Có bao nhiêu filter đang active (để hiển thị nút "Xoá bộ lọc")
  const activeFilterCount = [
    serviceTypeFilter !== 'all',
    cityFilter !== 'all',
    searchQuery.trim().length > 0,
  ].filter(Boolean).length;

  const clearFilters = useCallback(() => {
    setServiceTypeFilter('all');
    setCityFilter('all');
    setSearchQuery('');
  }, []);

  // Rating breakdown
  const ratingBreakdown = useMemo(() => {
    const bd = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviewsData.reviews.forEach((r) => {
      const k = Math.min(5, Math.max(1, Math.round(r.rating)));
      bd[k] = (bd[k] || 0) + 1;
    });
    return bd;
  }, [reviewsData]);

  if (isLoading) {
    return (
      <div className="bg-gray-50 min-h-screen">
        <Skeleton variant="thumbnail" className="w-full h-72 md:h-96" />
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              <Skeleton variant="title" />
              <Skeleton variant="text" />
              <Skeleton variant="text" />
            </div>
            <Skeleton className="h-64" />
          </div>
        </div>
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <Building2 className="w-16 h-16 mx-auto mb-4 text-gray-300" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Không tìm thấy nhà cung cấp</h2>
        <p className="text-gray-500 mb-6">Nhà cung cấp không tồn tại hoặc đã bị xoá.</p>
        <Button onClick={() => navigate('/')}>Về trang chủ</Button>
      </div>
    );
  }

  const joinedYear = provider.joinedDate ? new Date(provider.joinedDate).getFullYear() : null;
  const yearsOnPlatform = joinedYear ? new Date().getFullYear() - joinedYear : 0;

  return (
    <div className="bg-gray-50 min-h-screen pb-12">
      {/* Cover */}
      <div className="relative h-64 md:h-80 lg:h-96 overflow-hidden bg-gray-200">
        {provider.coverImage ? (
          <img
            src={provider.coverImage}
            alt={provider.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#003399] via-blue-700 to-cyan-500" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 z-10 px-3 py-1.5 bg-white/90 backdrop-blur rounded-full text-sm font-medium hover:bg-white flex items-center gap-1"
        >
          <ChevronLeft size={16} /> Quay lại
        </button>

        {/* Verified badge */}
        {provider.verified && (
          <div className="absolute top-4 right-4 px-3 py-1.5 bg-blue-500 text-white rounded-full text-xs font-semibold flex items-center gap-1 shadow-lg">
            <BadgeCheck size={14} />
            Đối tác đã xác minh
          </div>
        )}
      </div>

      {/* Header info */}
      <div className="container mx-auto px-4 max-w-6xl -mt-20 md:-mt-24 relative z-10">
        <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-start gap-5">
            {/* Avatar */}
            <div className="shrink-0">
              {provider.avatar ? (
                <img
                  src={provider.avatar}
                  alt={provider.name}
                  className="w-24 h-24 md:w-32 md:h-32 rounded-2xl object-cover border-4 border-white shadow-lg"
                />
              ) : (
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl bg-gradient-to-br from-[#0A68FF] to-[#003399] flex items-center justify-center text-white text-3xl md:text-5xl font-bold border-4 border-white shadow-lg">
                  {provider.name?.charAt(0)?.toUpperCase()}
                </div>
              )}
            </div>

            {/* Main info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                {provider.name}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600 mb-3">
                <div className="flex items-center gap-1">
                  <Star size={16} className="fill-yellow-400 text-yellow-400" />
                  <span className="font-bold text-gray-900 text-base">{provider.rating}</span>
                  <span>({provider.reviewCount} đánh giá)</span>
                </div>
                {provider.address && (
                  <div className="flex items-center gap-1">
                    <MapPin size={14} />
                    <span className="line-clamp-1">{provider.address}</span>
                  </div>
                )}
                {yearsOnPlatform > 0 && (
                  <div className="flex items-center gap-1">
                    <Calendar size={14} />
                    <span>Tham gia từ {joinedYear} ({yearsOnPlatform} năm)</span>
                  </div>
                )}
              </div>

              {provider.specialties && provider.specialties.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {provider.specialties.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 bg-gradient-to-r from-blue-50 to-orange-50 text-gray-700 rounded-full text-xs font-medium border border-blue-100"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => setShowChat(true)}
                  className="bg-[#0A68FF]"
                  size="md"
                >
                  <MessageCircle size={16} /> Nhắn tin ngay
                </Button>
                {provider.phone && (
                  <a href={`tel:${provider.phone}`}>
                    <Button variant="outline" size="md">
                      <Phone size={16} /> {provider.phone}
                    </Button>
                  </a>
                )}
                {provider.email && (
                  <a href={`mailto:${provider.email}`}>
                    <Button variant="outline" size="md">
                      <Mail size={16} /> Email
                    </Button>
                  </a>
                )}
              </div>
            </div>

            {/* Stats sidebar */}
            <div className="md:w-56 grid grid-cols-3 md:grid-cols-1 gap-3 md:gap-2 md:border-l md:pl-5">
              <StatBox
                icon={<Package className="text-blue-500" size={18} />}
                value={provider.servicesCount || services.length}
                label="Dịch vụ"
              />
              <StatBox
                icon={<ThumbsUp className="text-green-500" size={18} />}
                value={`${provider.responseRate || 95}%`}
                label="Tỷ lệ phản hồi"
              />
              <StatBox
                icon={<Clock className="text-orange-500" size={18} />}
                value={provider.responseTime || 'N/A'}
                label="Thời gian phản hồi"
                small
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="container mx-auto px-4 max-w-6xl mt-8">
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="border-b px-4 overflow-x-auto bg-white">
            <div className="flex gap-1 min-w-max">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 py-3 px-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.key
                      ? 'border-[#0A68FF] text-[#0A68FF]'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <tab.icon size={16} />
                  {tab.label}
                  {tab.key === 'reviews' && (
                    <span className="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                      {reviewsData.total}
                    </span>
                  )}
                  {tab.key === 'services' && (
                    <span className="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                      {services.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">
            {/* ==== SERVICES TAB ==== */}
            {activeTab === 'services' && (
              <div className="space-y-5">
                {/* Filter bar (sticky) */}
                <div className="sticky top-0 z-10 -mx-6 px-6 py-3 bg-white/95 backdrop-blur border-b border-gray-100 space-y-3">
                  {/* Row 1: search + count + clear */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm dịch vụ theo tên… (VD: nha trang, vinpearl)"
                        className="w-full pl-9 pr-9 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded"
                          aria-label="Xoá tìm kiếm"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-gray-500">
                        Tìm thấy <strong className="text-gray-900">{filteredServices.length}</strong>
                        {filteredServices.length !== services.length && (
                          <> / {services.length}</>
                        )} dịch vụ
                      </span>
                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="text-[#0A68FF] hover:underline font-medium whitespace-nowrap"
                        >
                          Xoá bộ lọc ({activeFilterCount})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Row 2: filter chips — loại dịch vụ + tỉnh thành */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase">
                      <Filter size={14} /> Loại:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SERVICE_TYPE_FILTERS.map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => setServiceTypeFilter(f.key)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                            serviceTypeFilter === f.key
                              ? 'bg-[#0A68FF] text-white shadow-sm'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {f.emoji && <span className="mr-1">{f.emoji}</span>}
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="hidden md:block w-px h-5 bg-gray-200" />

                    <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 uppercase">
                      <MapPin size={14} /> Tỉnh thành:
                    </div>
                    <select
                      value={cityFilter}
                      onChange={(e) => setCityFilter(e.target.value)}
                      className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF] bg-white max-w-[180px]"
                    >
                      <option value="all">Tất cả</option>
                      {availableCities.map((c) => (
                        <option key={c.nameKey} value={c.publicId || c.nameKey}>
                          {c.name}{c.region ? ` · ${c.region}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Sections — chia rõ theo nhóm */}
                {filteredServices.length === 0 ? (
                  <div className="py-16 text-center text-gray-500">
                    <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p className="font-medium">Không tìm thấy dịch vụ nào phù hợp.</p>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="mt-3 text-[#0A68FF] hover:underline text-sm font-medium"
                      >
                        Xoá bộ lọc để xem tất cả
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-8">
                    {SERVICE_GROUPS.map((g) => {
                      const items = groupedServices[g.key] || [];
                      if (items.length === 0) return null;

                      // Nếu user đang chọn 1 loại cụ thể → chỉ hiện section khớp
                      if (serviceTypeFilter !== 'all' && !g.match(serviceTypeFilter)) return null;

                      const Icon = g.icon;
                      return (
                        <section key={g.key}>
                          <header className="flex items-center justify-between mb-4">
                            <h3 className="text-base md:text-lg font-bold text-gray-900 flex items-center gap-2">
                              <span className="w-9 h-9 rounded-lg bg-blue-50 text-[#0A68FF] flex items-center justify-center">
                                <Icon size={18} />
                              </span>
                              {g.title}
                              <span className="ml-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-xs font-semibold rounded-full">
                                {items.length}
                              </span>
                            </h3>
                          </header>

                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {items.map((s) => (
                              <ServiceCard
                                key={s.id}
                                id={s.id}
                                name={s.name}
                                location={s.location}
                                rating={s.rating}
                                reviewCount={s.reviewCount}
                                price={s.price}
                                originalPrice={s.originalPrice}
                                images={s.images}
                                amenities={s.amenities || []}
                                discount={s.discount}
                                serviceType={s.type || s.serviceType || 'hotel'}
                                originCity={s.originCity}
                                destinationCity={s.destinationCity}
                                departureTime={s.departureTime}
                                arrivalTime={s.arrivalTime}
                                flightNumber={s.flightNumber}
                                trainNumber={s.trainNumber}
                                busNumber={s.busNumber}
                              />
                            ))}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ==== REVIEWS TAB ==== */}
            {activeTab === 'reviews' && (
              <div className="space-y-6">
                {/* Rating summary */}
                {reviewsData.total > 0 && (
                  <div className="grid md:grid-cols-3 gap-5 bg-gradient-to-br from-blue-50 to-orange-50 rounded-xl p-5 md:p-6">
                    <div className="text-center md:border-r md:border-gray-200 md:pr-5 flex flex-col items-center justify-center">
                      <div className="text-5xl font-bold text-gray-900 leading-none mb-2">
                        {reviewsData.average > 0 ? reviewsData.average : provider.rating}
                      </div>
                      <RatingStars
                        rating={reviewsData.average > 0 ? reviewsData.average : provider.rating}
                        size="lg"
                        showValue={false}
                      />
                      <p className="text-sm text-gray-600 mt-2">
                        Dựa trên {reviewsData.total} đánh giá
                      </p>
                    </div>
                    <div className="md:col-span-2 space-y-2 flex flex-col justify-center">
                      {[5, 4, 3, 2, 1].map((star) => {
                        const count = ratingBreakdown[star] || 0;
                        const percent = reviewsData.total
                          ? Math.round((count / reviewsData.total) * 100)
                          : 0;
                        return (
                          <div key={star} className="flex items-center gap-3 text-sm">
                            <span className="w-12 text-gray-700 font-medium">{star} sao</span>
                            <div className="flex-1 h-2 bg-white rounded-full overflow-hidden border border-gray-100">
                              <div
                                className="h-full bg-yellow-400 transition-all"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                            <span className="w-10 text-right text-gray-600 tabular-nums">
                              {count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Reviews list */}
                {reviewsData.reviews.length === 0 ? (
                  <div className="py-12 text-center text-gray-500">
                    <Star className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    Chưa có đánh giá nào cho nhà cung cấp này.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reviewsData.reviews.map((review) => {
                      const st = SERVICE_TYPE_LABEL[review.serviceType] || {};
                      return (
                        <div
                          key={review.id}
                          className="border border-gray-200 rounded-xl p-4 hover:shadow-sm transition-shadow"
                        >
                          <div className="flex items-start gap-3">
                            <img
                              src={review.userAvatar}
                              alt={review.userName}
                              className="w-10 h-10 rounded-full object-cover"
                              onError={(e) => {
                                e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(review.userName)}&background=0A68FF&color=fff`;
                              }}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
                                <div>
                                  <span className="font-semibold text-gray-900">
                                    {review.userName}
                                  </span>
                                  <span className="text-xs text-gray-500 ml-2">
                                    {new Date(review.date).toLocaleDateString('vi-VN')}
                                  </span>
                                </div>
                                <RatingStars rating={review.rating} size="sm" showValue={false} />
                              </div>
                              {review.serviceName && (
                                <Link
                                  to={`/service/${review.serviceType}/${review.serviceId}`}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium mb-2 ${st.color || 'bg-gray-100 text-gray-700'}`}
                                >
                                  {st.emoji} {review.serviceName}
                                </Link>
                              )}
                              <p className="text-gray-700 text-sm leading-relaxed">
                                {review.comment}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ==== ABOUT TAB ==== */}
            {activeTab === 'about' && (
              <div className="space-y-6 max-w-3xl">
                <Section title="Giới thiệu" icon={<Building2 size={20} />}>
                  <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                    {provider.description || 'Đang cập nhật...'}
                  </p>
                </Section>

                {provider.policies && (
                  <Section title="Chính sách" icon={<Shield size={20} />}>
                    <div className="space-y-2">
                      {Object.entries(provider.policies).map(([key, value]) => (
                        <div key={key} className="flex items-start gap-2">
                          <CheckCircle2 size={18} className="text-green-500 mt-0.5 shrink-0" />
                          <div>
                            <p className="font-medium text-gray-900 capitalize">
                              {key === 'cancellation' && 'Huỷ đặt'}
                              {key === 'payment' && 'Thanh toán'}
                              {key === 'warranty' && 'Bảo hành'}
                            </p>
                            <p className="text-sm text-gray-600">{value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Section>
                )}

                {provider.languages && provider.languages.length > 0 && (
                  <Section title="Ngôn ngữ hỗ trợ" icon={<Languages size={20} />}>
                    <div className="flex flex-wrap gap-2">
                      {provider.languages.map((lang) => (
                        <span
                          key={lang}
                          className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  </Section>
                )}

                <Section title="Thông tin liên hệ" icon={<Phone size={20} />}>
                  <div className="space-y-2">
                    {provider.address && (
                      <ContactRow icon={<MapPin size={16} />} label="Địa chỉ" value={provider.address} />
                    )}
                    {provider.phone && (
                      <ContactRow
                        icon={<Phone size={16} />}
                        label="Điện thoại"
                        value={provider.phone}
                        link={`tel:${provider.phone}`}
                      />
                    )}
                    {provider.email && (
                      <ContactRow
                        icon={<Mail size={16} />}
                        label="Email"
                        value={provider.email}
                        link={`mailto:${provider.email}`}
                      />
                    )}
                    {provider.taxCode && (
                      <ContactRow icon={<Briefcase size={16} />} label="Mã số thuế" value={provider.taxCode} />
                    )}
                  </div>
                </Section>

                {provider.gallery && provider.gallery.length > 0 && (
                  <Section title="Hình ảnh" icon={<ImageIcon size={20} />}>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {provider.gallery.map((img, i) => (
                        <img
                          key={i}
                          src={img}
                          alt={`Gallery ${i + 1}`}
                          className="w-full aspect-square object-cover rounded-lg hover:scale-105 transition-transform cursor-pointer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ))}
                    </div>
                  </Section>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Chat modal */}
      <ChatModal
        isOpen={showChat}
        onClose={() => setShowChat(false)}
        provider={provider}
      />
    </div>
  );
}

// ============ Sub components ============
function StatBox({ icon, value, label, small }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3 text-center">
      <div className="flex justify-center mb-1">{icon}</div>
      <div className={`font-bold text-gray-900 ${small ? 'text-xs' : 'text-xl'}`}>
        {value}
      </div>
      <div className="text-xs text-gray-500 mt-0.5">{label}</div>
    </div>
  );
}

function Section({ title, icon, children }) {
  return (
    <div>
      <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
        <span className="text-[#0A68FF]">{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}

function ContactRow({ icon, label, value, link }) {
  const content = (
    <div className="flex items-start gap-3 py-1.5">
      <span className="text-gray-400 mt-0.5">{icon}</span>
      <div className="flex-1">
        <p className="text-xs text-gray-500">{label}</p>
        <p className={`text-sm ${link ? 'text-[#0A68FF] hover:underline' : 'text-gray-900'}`}>
          {value}
        </p>
      </div>
    </div>
  );
  if (link) {
    return <a href={link}>{content}</a>;
  }
  return content;
}
