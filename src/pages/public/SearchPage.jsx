import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SlidersHorizontal, Grid, List, MapPin, Search, Star, Wifi, Car, Coffee,
  Dumbbell, Waves, ChevronDown, X, Check, TrendingUp, Flame, Clock,
  Sparkles, Building2, Plane, Train, Bus, Compass, Ticket,
  RotateCcw, ArrowDownWideNarrow, Map as MapIcon, LocateFixed
} from 'lucide-react';
import { Button, ServiceCard, CardSkeleton } from '../../components/common';
import SearchMap from '../../components/common/SearchMap';
import { searchService, publicService, flightService, trainService, busService } from '../../services/api';
import httpClient, { getData } from '../../services/httpClient';

const AMENITY_OPTIONS = [
  { id: 'wifi', label: 'Wifi', icon: Wifi },
  { id: 'parking', label: 'Bãi đỗ', icon: Car },
  { id: 'restaurant', label: 'Nhà hàng', icon: Coffee },
  { id: 'gym', label: 'Gym', icon: Dumbbell },
  { id: 'pool', label: 'Hồ bơi', icon: Waves },
];

const SORT_OPTIONS = [
  { id: 'popularity', label: 'Phổ biến nhất', icon: Flame },
  { id: 'most_reviews', label: 'Nhiều đánh giá', icon: Star },
  { id: 'price_desc', label: 'Giá cao → thấp', icon: TrendingUp },
  { id: 'price_asc', label: 'Giá thấp → cao', icon: TrendingUp },
  { id: 'rating', label: 'Đánh giá cao', icon: Sparkles },
  { id: 'newest', label: 'Mới nhất', icon: Clock },
  { id: 'distance', label: 'Gần tôi nhất', icon: LocateFixed },
];

const SERVICE_TYPE_TABS = [
  { id: 'all', label: 'Tất cả', icon: Sparkles },
  { id: 'hotel', label: 'Khách sạn', icon: Building2 },
  { id: 'tour', label: 'Tour', icon: Compass },
  { id: 'activity', label: 'Hoạt động', icon: Ticket },
  { id: 'combo', label: 'Combo', icon: Sparkles },
  { id: 'flight', label: 'Bay', icon: Plane },
  { id: 'train', label: 'Tàu', icon: Train },
  { id: 'bus', label: 'Xe khách', icon: Bus },
];

const VALID_SERVICE_TYPES = new Set(SERVICE_TYPE_TABS.map((item) => item.id));
const CATEGORY_DEFAULT_TYPE = {
  'sinh-thai': 'activity',
  'vui-choi': 'activity',
  'tham-quan': 'activity',
  'nghi-duong': 'hotel',
  'luu-tru': 'hotel',
  'tour-tron-goi': 'tour',
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

// Sort client-side — BE public endpoint không hỗ trợ sort param
function sortResults(items, sortBy) {
  if (!Array.isArray(items)) return items;
  const arr = [...items];
  switch (sortBy) {
    case 'popularity':
      // Tổng hợp viewCount + reviewCount (mức độ quan tâm)
      return arr.sort((a, b) => {
        const pa = (a.viewCount || 0) * 1 + (a.reviewCount || 0) * 5;
        const pb = (b.viewCount || 0) * 1 + (b.reviewCount || 0) * 5;
        return pb - pa;
      });
    case 'most_reviews':
      return arr.sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0));
    case 'price_desc':
      return arr.sort((a, b) => (b.price || 0) - (a.price || 0));
    case 'price_asc':
      return arr.sort((a, b) => (a.price || 0) - (b.price || 0));
    case 'rating':
      return arr.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    case 'newest':
      return arr.sort((a, b) => {
        const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return db - da;
      });
    case 'distance':
      return arr.sort((a, b) => (a.distanceKm ?? Number.MAX_VALUE) - (b.distanceKm ?? Number.MAX_VALUE));
    default:
      return arr;
  }
}

function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (value) => value * Math.PI / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function SearchPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [destOpen, setDestOpen] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [destinations, setDestinations] = useState([]);
  const [headerHeight, setHeaderHeight] = useState(64);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [stayError, setStayError] = useState('');

  // URL → state
  const category = searchParams.get('category') || '';
  const requestedType = searchParams.get('type') || CATEGORY_DEFAULT_TYPE[category] || 'hotel';
  const searchType = VALID_SERVICE_TYPES.has(requestedType) ? requestedType : 'hotel';
  const searchQuery = searchParams.get('q') || '';
  const location = searchParams.get('location') || '';
  const destinationId = searchParams.get('destinationId') || '';
  const sortBy = searchParams.get('sort') || 'popularity';
  const stayStart = searchParams.get('checkIn') || '';
  const stayEnd = searchParams.get('checkOut') || '';
  const stayRooms = searchParams.get('rooms') || '1';
  const stayGuests = searchParams.get('guests') || '1';
  const minPriceParam = searchParams.get('minPrice');
  const maxPriceParam = searchParams.get('maxPrice');
  const ratingParam = searchParams.get('rating');
  const amenitiesParam = searchParams.get('amenities') || '';
  const latParam = searchParams.get('lat');
  const lngParam = searchParams.get('lng');
  const currentLat = latParam === null ? Number.NaN : Number(latParam);
  const currentLng = lngParam === null ? Number.NaN : Number(lngParam);
  const userLocation = useMemo(
    () => Number.isFinite(currentLat) && Number.isFinite(currentLng)
      ? { latitude: currentLat, longitude: currentLng }
      : null,
    [currentLat, currentLng],
  );
  const radiusKm = Number(searchParams.get('radius') || 0);

  // Filter states — sync with URL
  const [keyword, setKeyword] = useState(searchQuery);
  const [selectedDestination, setSelectedDestination] = useState(destinationId);
  const [priceRange, setPriceRange] = useState([
    minPriceParam ? Number(minPriceParam) : 0,
    maxPriceParam ? Number(maxPriceParam) : 10000000,
  ]);
  const [selectedRating, setSelectedRating] = useState(ratingParam ? Number(ratingParam) : null);
  const [selectedAmenities, setSelectedAmenities] = useState(
    amenitiesParam ? amenitiesParam.split(',').filter(Boolean) : []
  );

  // Đo chiều cao header sticky để filter panel mobile không đè lên
  useEffect(() => {
    const measure = () => {
      const h = document.querySelector('header.sticky') || document.querySelector('header');
      if (h) setHeaderHeight(h.getBoundingClientRect().height);
    };
    measure();
    window.addEventListener('resize', measure);
    // Re-measure sau khi layout settle
    const t1 = setTimeout(measure, 100);
    return () => {
      window.removeEventListener('resize', measure);
      clearTimeout(t1);
    };
  }, []);

  // Lock body scroll khi mobile filter mở
  useEffect(() => {
    if (showFilters) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [showFilters]);

  // Load destinations cho province filter (1 lần)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await searchService.getDestinations();
        if (!cancelled && res?.success && Array.isArray(res.data)) {
          setDestinations(res.data);
        }
      } catch {
        /* ignore — không show province filter nếu lỗi */
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Fetch search results khi URL params đổi
  useEffect(() => {
    let active = true;
    loadSearchResults(() => active);
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Sync keyword input khi URL q đổi (back/forward)
  useEffect(() => { setKeyword(searchQuery); }, [searchQuery]);
  useEffect(() => { setSelectedDestination(destinationId); }, [destinationId]);

  const applyFilters = useCallback(() => {
    // Filter đã auto-apply qua useEffect — hàm này giữ để không phải refactor các onClick.
    // Trigger ngay lập tức (không debounce) bằng cách set một URL tạm rồi revert.
    const params = new URLSearchParams();
    if (searchType === 'hotel') {
      for (const key of ['checkIn', 'checkOut', 'rooms', 'guests']) {
        if (searchParams.has(key)) params.set(key, searchParams.get(key));
      }
    }
    if (searchType) params.set('type', searchType);
    if (keyword.trim()) params.set('q', keyword.trim());
    if (location) params.set('location', location);
    if (category) params.set('category', category);
    if (selectedDestination) params.set('destinationId', selectedDestination);
    if (priceRange[0] > 0) params.set('minPrice', priceRange[0]);
    if (priceRange[1] < 10000000) params.set('maxPrice', priceRange[1]);
    if (selectedRating) params.set('rating', selectedRating);
    if (selectedAmenities.length > 0) params.set('amenities', selectedAmenities.join(','));
    if (sortBy && sortBy !== 'popularity') params.set('sort', sortBy);
    if (userLocation) {
      params.set('lat', String(userLocation.latitude));
      params.set('lng', String(userLocation.longitude));
      if (radiusKm > 0) params.set('radius', String(radiusKm));
    }
    setSearchParams(params);
  }, [searchType, keyword, location, category, selectedDestination, priceRange, selectedRating, selectedAmenities, sortBy, userLocation, radiusKm, setSearchParams, searchParams]);

  const loadSearchResults = async (isActive) => {
    setIsLoading(true);
    setStayError('');
    try {
      let response;
      // Đọc filter trực tiếp từ URL để tránh stale-closure khi state chưa kịp sync.
      const urlMinPrice = Number(searchParams.get('minPrice') || 0);
      const urlMaxPrice = Number(searchParams.get('maxPrice') || 10000000);
      const urlRating = Number(searchParams.get('rating') || 0) || null;
      const urlAmenities = (searchParams.get('amenities') || '')
        .split(',').map(s => s.trim()).filter(Boolean);
      const urlQ = searchParams.get('q') || '';
      const urlDestId = searchParams.get('destinationId') || '';
      const urlLoc = searchParams.get('location') || '';
      const urlOrigin = searchParams.get('origin') || '';
      const urlDestination = searchParams.get('destination') || '';
      const urlLatParam = searchParams.get('lat');
      const urlLngParam = searchParams.get('lng');
      const urlLat = urlLatParam === null ? Number.NaN : Number(urlLatParam);
      const urlLng = urlLngParam === null ? Number.NaN : Number(urlLngParam);
      const urlRadius = Number(searchParams.get('radius') || 0);
      const hasUserCoordinates = Number.isFinite(urlLat) && Number.isFinite(urlLng);

      const params = {
        location: urlLoc,
        q: urlQ,
        destinationId: urlDestId || undefined,
        size: 200,
      };
      // publicService.getServices truyền query thẳng xuống BE; endpoint public
      // chỉ hiểu `q`, không hiểu `location`. Ghép địa điểm vào q giống helper
      // buildServiceQuery để bộ lọc hoạt động nhất quán cho all/activity.
      const directServiceParams = {
        type: searchType === 'all' ? undefined : searchType,
        q: [urlLoc, urlQ].filter(Boolean).join(' ') || undefined,
        destinationId: urlDestId || undefined,
        size: 200,
      };

      if (searchType === 'all') {
        response = await publicService.getServices(directServiceParams);
      } else if (searchType === 'hotel') {
        response = await searchService.searchHotels(params);
      } else if (searchType === 'tour') {
        response = await searchService.searchTours(params);
      } else if (searchType === 'combo') {
        response = await searchService.searchCombos(params);
      } else if (searchType === 'activity') {
        response = await publicService.getServices(directServiceParams);
      } else if (searchType === 'flight') {
        response = await flightService.searchFlights({ origin: urlOrigin, destination: urlDestination, search: urlQ });
      } else if (searchType === 'train') {
        response = await trainService.searchTrains({ origin: urlOrigin, destination: urlDestination, search: urlQ });
      } else if (searchType === 'bus') {
        response = await busService.searchBuses({ origin: urlOrigin, destination: urlDestination, search: urlQ });
      }

      if (response?.success) {
        let data = response.data || [];
        if (searchType === 'hotel' && stayStart && stayEnd && data.length > 0) {
          const ids = data.map((item) => item.publicId || item.id).slice(0, 100);
          const quotes = await httpClient.get('/services/hotel-offers', {
            params: { ids: ids.join(','), from: stayStart, to: stayEnd, quantity: stayRooms, guests: stayGuests },
          }).then(getData);
          const offers = new Map(quotes.map((offer) => [offer.servicePublicId, offer]));
          data = data.flatMap((item) => {
            const offer = offers.get(item.publicId || item.id);
            if (!offer) return [];
            return [{
              ...item, price: offer.averageNightlyPrice, originalPrice: null, discount: null,
              stay: { total: offer.total, params: { checkIn: stayStart, checkOut: stayEnd, rooms: stayRooms, guests: stayGuests, roomId: offer.roomId } },
            }];
          });
        }

        // ===== Client-side filters (BE không hỗ trợ) =====

        // Keyword search (FE fallback khi BE search không khớp)
        if (urlQ) {
          const q = urlQ.toLowerCase();
          data = data.filter(item =>
            item.name?.toLowerCase().includes(q) ||
            item.location?.toLowerCase().includes(q) ||
            item.description?.toLowerCase().includes(q) ||
            item.shortDescription?.toLowerCase().includes(q) ||
            item.destinationName?.toLowerCase().includes(q)
          );
        }

        // Price range
        if (urlMinPrice > 0 || urlMaxPrice < 10000000) {
          data = data.filter(item => {
            const p = Number(item.price ?? item.originalPrice ?? 0);
            return p >= urlMinPrice && p <= urlMaxPrice;
          });
        }

        // Rating filter
        if (urlRating) {
          data = data.filter(item => (Number(item.rating) || 0) >= urlRating);
        }

        // Amenity filter — mỗi tiện ích phải có trong item.amenities
        if (urlAmenities.length > 0) {
          data = data.filter(item => {
            const list = item.amenities || [];
            const normalized = Array.isArray(list)
              ? list.map(a => String(a).toLowerCase())
              : String(list).toLowerCase().split(/[,;|]/).map(s => s.trim()).filter(Boolean);
            return urlAmenities.every(a => normalized.includes(a.toLowerCase()));
          });
        }

        // Khoảng cách từ GPS hiện tại (Haversine). Dịch vụ thiếu tọa độ vẫn được
        // hiển thị khi không lọc bán kính, nhưng xếp cuối khi sort gần nhất.
        if (hasUserCoordinates) {
          data = data.map((item) => {
            const lat = Number(item.latitude);
            const lng = Number(item.longitude);
            if (item.latitude == null || item.longitude == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return item;
            return { ...item, distanceKm: distanceKm(urlLat, urlLng, lat, lng) };
          });
          if (urlRadius > 0) {
            data = data.filter((item) => item.distanceKm != null && item.distanceKm <= urlRadius);
          }
        }

        // Client-side sort
        data = sortResults(data, sortBy);

        if (isActive()) setResults(data);
      } else {
        if (isActive()) setResults([]);
      }
    } catch (error) {
      if (isActive()) {
        setResults([]);
        if (searchType === 'hotel' && stayStart && stayEnd) {
          setStayError(error?.normalized?.message || 'Chưa kiểm tra được giá và phòng trống.');
        }
      }
    }
    if (isActive()) setIsLoading(false);
  };

  // ===== Auto-apply filters =====
  // Cập nhật URL params khi state filter đổi (dùng cho back-button + shareable URL).
  // Debounce 350ms cho các filter có thể gõ nhiều (priceRange, keyword).
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchType === 'hotel') {
      for (const key of ['checkIn', 'checkOut', 'rooms', 'guests']) {
        if (searchParams.has(key)) params.set(key, searchParams.get(key));
      }
    }
    if (searchType) params.set('type', searchType);
    if (keyword.trim()) params.set('q', keyword.trim());
    if (location) params.set('location', location);
    if (category) params.set('category', category);
    if (selectedDestination) params.set('destinationId', selectedDestination);
    if (priceRange[0] > 0) params.set('minPrice', priceRange[0]);
    if (priceRange[1] < 10000000) params.set('maxPrice', priceRange[1]);
    if (selectedRating) params.set('rating', selectedRating);
    if (selectedAmenities.length > 0) params.set('amenities', selectedAmenities.join(','));
    if (sortBy && sortBy !== 'popularity') params.set('sort', sortBy);
    if (userLocation) {
      params.set('lat', String(userLocation.latitude));
      params.set('lng', String(userLocation.longitude));
      if (radiusKm > 0) params.set('radius', String(radiusKm));
    }

    const t = setTimeout(() => {
      // Chỉ set nếu khác URL hiện tại để tránh re-trigger useEffect [searchParams]
      const next = params.toString();
      const current = searchParams.toString();
      if (next !== current) setSearchParams(params, { replace: true });
    }, 350);

    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchType, keyword, location, category, selectedDestination, priceRange[0], priceRange[1], selectedRating, selectedAmenities, sortBy, userLocation, radiusKm]);

  const locateMe = () => {
    if (!navigator.geolocation) {
      setGeoError('Trình duyệt không hỗ trợ định vị.');
      return;
    }
    setGeoLoading(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const params = new URLSearchParams(searchParams);
        params.set('lat', String(coords.latitude));
        params.set('lng', String(coords.longitude));
        params.set('radius', params.get('radius') || '25');
        params.set('sort', 'distance');
        setSearchParams(params);
        setGeoLoading(false);
      },
      () => {
        setGeoError('Không lấy được vị trí. Hãy cho phép quyền GPS rồi thử lại.');
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const setRadius = (value) => {
    const params = new URLSearchParams(searchParams);
    if (Number(value) > 0) params.set('radius', value);
    else params.delete('radius');
    setSearchParams(params);
  };

  const clearLocation = () => {
    const params = new URLSearchParams(searchParams);
    ['lat', 'lng', 'radius'].forEach((key) => params.delete(key));
    if (params.get('sort') === 'distance') params.delete('sort');
    setSearchParams(params);
    setGeoError('');
  };

  const toggleAmenity = (amenityId) => {
    setSelectedAmenities(prev =>
      prev.includes(amenityId) ? prev.filter(id => id !== amenityId) : [...prev, amenityId]
    );
  };

  const clearFilters = () => {
    setKeyword('');
    setSelectedDestination('');
    setPriceRange([0, 10000000]);
    setSelectedRating(null);
    setSelectedAmenities([]);
    setSearchParams({ type: searchType }, { replace: true });
  };

  const changeSort = (id) => {
    const params = new URLSearchParams(searchParams);
    if (id === 'popularity') params.delete('sort');
    else params.set('sort', id);
    setSearchParams(params);
  };

  const changeType = (id) => {
    const params = new URLSearchParams(searchParams);
    params.set('type', id);
    // reset province filter khi đổi type
    params.delete('destinationId');
    params.delete('category');
    setSearchParams(params);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (keyword.trim()) n++;
    if (location) n++;
    if (category) n++;
    if (selectedDestination) n++;
    if (priceRange[0] > 0 || priceRange[1] < 10000000) n++;
    if (selectedRating) n++;
    if (selectedAmenities.length > 0) n++;
    return n;
  }, [keyword, location, category, selectedDestination, priceRange, selectedRating, selectedAmenities]);

  const typeLabels = {
    all: 'dịch vụ',
    hotel: 'Khách sạn',
    flight: 'Vé máy bay',
    train: 'Vé tàu',
    tour: 'Tour',
    combo: 'Combo',
    activity: 'Hoạt động',
    bus: 'Vé xe',
    entertainment: 'Vui chơi',
  };

  const pageTitle = searchQuery
    ? `Kết quả cho "${searchQuery}"`
    : location
    ? `Tại "${location}"`
    : category
    ? `Danh mục "${category.replace(/-/g, ' ')}"`
    : `Tất cả ${typeLabels[searchType] || 'dịch vụ'}`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* ============ STICKY HEADER: search + service tabs ============ */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100">
        <div className="container mx-auto px-4">
          {/* Row 1: search + destination */}
          <form
            onSubmit={(e) => { e.preventDefault(); applyFilters(); }}
            className="flex items-center gap-2 pt-3 pb-2"
          >
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={t('search.keywordPlaceholder')}
                className="w-full pl-9 pr-9 py-2 bg-gray-100 border border-transparent rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:bg-white focus:border-gray-200 transition"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => setKeyword('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label="Clear"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Destination dropdown (tablet+) */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => { setDestOpen(!destOpen); setSortOpen(false); }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition min-w-[140px] ${
                  selectedDestination
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <MapPin size={14} className="shrink-0" />
                <span className="truncate flex-1 text-left">
                  {selectedDestination
                    ? destinations.find(d => String(d.publicId ?? d.id) === selectedDestination)?.name
                    : 'Tỉnh thành'}
                </span>
                {selectedDestination ? (
                  <X
                    size={12}
                    className="shrink-0"
                    onClick={(e) => { e.stopPropagation(); setSelectedDestination(''); }}
                  />
                ) : (
                  <ChevronDown size={12} className={`shrink-0 transition-transform ${destOpen ? 'rotate-180' : ''}`} />
                )}
              </button>
              <AnimatePresence>
                {destOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setDestOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-1.5 z-40 min-w-[220px] max-h-[320px] overflow-y-auto bg-white rounded-xl shadow-xl border border-gray-100 py-1.5"
                    >
                      <button
                        onClick={() => { setSelectedDestination(''); setDestOpen(false); }}
                        className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-gray-50 transition ${
                          !selectedDestination ? 'text-gray-900 font-semibold' : 'text-gray-700'
                        }`}
                      >
                        <MapPin size={13} className="text-gray-400" />
                        <span className="flex-1 text-left">Tất cả tỉnh thành</span>
                        {!selectedDestination && <Check size={12} />}
                      </button>
                      <div className="border-t border-gray-100 my-1" />
                      {destinations.map((d) => {
                        const id = String(d.publicId ?? d.id);
                        const active = selectedDestination === id;
                        return (
                          <button
                            key={id}
                            onClick={() => { setSelectedDestination(active ? '' : id); setDestOpen(false); }}
                            className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-gray-50 transition ${
                              active ? 'text-gray-900 font-semibold' : 'text-gray-700'
                            }`}
                          >
                            <MapPin size={13} className={active ? 'text-gray-900' : 'text-gray-400'} />
                            <span className="flex-1 text-left">{d.name}</span>
                            {active && <Check size={12} />}
                          </button>
                        );
                      })}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Filter button (mobile) */}
            <button
              onClick={() => setShowFilters(true)}
              className="md:hidden relative inline-flex items-center justify-center w-9 h-9 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-600 transition"
              aria-label="Bộ lọc"
            >
              <SlidersHorizontal size={16} />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B35] text-white text-[9px] font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </form>

          {/* Row 2: service type tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
            {SERVICE_TYPE_TABS.map((tab) => {
              const active = searchType === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => changeType(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
                    active
                      ? 'bg-gray-900 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <tab.icon size={12} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ============ RESULTS TOOLBAR ============ */}
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between gap-3 py-3 border-b border-gray-100">
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-gray-900 truncate">{pageTitle}</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {isLoading ? 'Đang tải...' : `${results.length} ${t('search.resultCount')}`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={userLocation ? clearLocation : locateMe}
              disabled={geoLoading}
              className={`flex items-center gap-1.5 px-3 py-1.5 border rounded-lg text-xs font-medium transition ${userLocation ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300'}`}
              title={userLocation ? 'Tắt lọc vị trí' : 'Lấy vị trí hiện tại'}
            >
              <LocateFixed size={13} className={geoLoading ? 'animate-pulse' : ''} />
              <span className="hidden lg:inline">{userLocation ? 'Đang dùng GPS' : 'Gần tôi'}</span>
            </button>

            {userLocation && (
              <select
                value={radiusKm || 0}
                onChange={(event) => setRadius(event.target.value)}
                className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700"
                aria-label="Bán kính tìm kiếm"
              >
                <option value="0">Mọi khoảng cách</option>
                <option value="5">Trong 5 km</option>
                <option value="10">Trong 10 km</option>
                <option value="25">Trong 25 km</option>
                <option value="50">Trong 50 km</option>
              </select>
            )}
            {/* Sort dropdown */}
            <div className="relative">
              <button
                onClick={() => setSortOpen(!sortOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 hover:border-gray-300 rounded-lg text-xs font-medium text-gray-700 transition"
              >
                <ArrowDownWideNarrow size={13} />
                <span className="hidden sm:inline">{SORT_OPTIONS.find(o => o.id === sortBy)?.label || 'Sắp xếp'}</span>
                <ChevronDown size={12} className={`transition-transform ${sortOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {sortOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setSortOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-1.5 z-40 min-w-[200px] bg-white rounded-xl shadow-xl border border-gray-100 py-1.5"
                    >
                      {SORT_OPTIONS.map((opt) => {
                        const active = sortBy === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => { changeSort(opt.id); setSortOpen(false); }}
                            className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-xs hover:bg-gray-50 transition ${
                              active ? 'text-gray-900 font-semibold' : 'text-gray-700'
                            }`}
                          >
                            <opt.icon size={13} className={active ? 'text-gray-900' : 'text-gray-400'} />
                            <span className="flex-1 text-left">{opt.label}</span>
                            {active && <Check size={12} />}
                          </button>
                        );
                      })}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* View toggle */}
            <div className="flex items-center bg-white border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 transition-colors ${viewMode === 'grid' ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}
                aria-label="Grid view"
              >
                <Grid size={14} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 transition-colors ${viewMode === 'list' ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}
                aria-label="List view"
              >
                <List size={14} />
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`p-1.5 transition-colors ${viewMode === 'map' ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600'}`}
                aria-label="Map view"
              >
                <MapIcon size={14} />
              </button>
            </div>
          </div>
        </div>
        {geoError && <p className="pb-2 text-xs text-red-600">{geoError}</p>}

        {/* Active filter chips (compact) */}
        {activeFilterCount > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap py-2">
            {keyword.trim() && (
              <FilterChip
                label={`"${keyword.trim()}"`}
                onRemove={() => { setKeyword(''); }}
              />
            )}
            {location && (
              <FilterChip
                label={location}
                onRemove={() => {
                  const params = new URLSearchParams(searchParams);
                  params.delete('location');
                  setSearchParams(params);
                }}
                icon={MapPin}
              />
            )}
            {category && (
              <FilterChip
                label={category.replace(/-/g, ' ')}
                onRemove={() => {
                  const params = new URLSearchParams(searchParams);
                  params.delete('category');
                  setSearchParams(params);
                }}
                icon={Compass}
              />
            )}
            {selectedDestination && (
              <FilterChip
                label={destinations.find(d => String(d.publicId ?? d.id) === selectedDestination)?.name || 'Tỉnh'}
                onRemove={() => setSelectedDestination('')}
                icon={MapPin}
              />
            )}
            {(priceRange[0] > 0 || priceRange[1] < 10000000) && (
              <FilterChip
                label={`${formatPrice(priceRange[0])} - ${formatPrice(priceRange[1])}`}
                onRemove={() => setPriceRange([0, 10000000])}
                icon={TrendingUp}
              />
            )}
            {selectedRating && (
              <FilterChip
                label={`${selectedRating}★+`}
                onRemove={() => setSelectedRating(null)}
                icon={Star}
              />
            )}
            {selectedAmenities.map((id) => {
              const a = AMENITY_OPTIONS.find(x => x.id === id);
              if (!a) return null;
              return (
                <FilterChip
                  key={id}
                  label={a.label}
                  onRemove={() => toggleAmenity(id)}
                  icon={a.icon}
                />
              );
            })}
            <button
              onClick={clearFilters}
              className="ml-0.5 text-xs text-gray-500 hover:text-gray-900 font-medium flex items-center gap-1"
            >
              <RotateCcw size={11} />
              {t('search.clearFilters')}
            </button>
          </div>
        )}
      </div>

      {/* ============ MAIN GRID ============ */}
      <div className="container mx-auto px-4 py-5">
        <div className="flex gap-6">
          {/* Desktop Sidebar */}
          <aside className="hidden md:block w-64 shrink-0">
            <div
              style={{ position: 'sticky', top: headerHeight + 16, alignSelf: 'flex-start', maxHeight: `calc(100vh - ${headerHeight + 24}px)`, overflowY: 'auto' }}
            >
              <FilterPanel
                t={t}
                priceRange={priceRange}
                setPriceRange={setPriceRange}
                selectedRating={selectedRating}
                setSelectedRating={setSelectedRating}
                selectedAmenities={selectedAmenities}
                toggleAmenity={toggleAmenity}
                formatPrice={formatPrice}
                onApply={applyFilters}
                onClear={clearFilters}
                onClose={() => setShowFilters(false)}
              />
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1 min-w-0">
            {searchType === 'hotel' && (
              <form key={[stayStart, stayEnd, stayRooms, stayGuests].join('|')} className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border bg-white p-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  const values = new FormData(event.currentTarget);
                  const next = new URLSearchParams(searchParams);
                  for (const key of ['checkIn', 'checkOut', 'rooms', 'guests']) next.set(key, values.get(key));
                  setSearchParams(next);
                }}>
                <label className="grid gap-1 text-xs font-semibold">Nhận phòng<input required type="date" name="checkIn" defaultValue={stayStart} className="rounded-lg border p-2 text-sm font-normal" /></label>
                <label className="grid gap-1 text-xs font-semibold">Trả phòng<input required type="date" name="checkOut" defaultValue={stayEnd} className="rounded-lg border p-2 text-sm font-normal" /></label>
                <label className="grid gap-1 text-xs font-semibold">Phòng<input required type="number" name="rooms" min={1} max={100} defaultValue={stayRooms} className="w-16 rounded-lg border p-2 text-sm font-normal" /></label>
                <label className="grid gap-1 text-xs font-semibold">Khách<input required type="number" name="guests" min={1} max={1000} defaultValue={stayGuests} className="w-16 rounded-lg border p-2 text-sm font-normal" /></label>
                <Button type="submit" size="sm">Kiểm tra phòng</Button>
                {(stayStart || stayEnd) && <button type="button" className="p-2 text-sm font-semibold text-blue-700" onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  ['checkIn', 'checkOut', 'rooms', 'guests'].forEach((key) => next.delete(key));
                  setSearchParams(next);
                }}>Bỏ ngày</button>}
              </form>
            )}
            {stayError && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{stayError}</p>}
            {isLoading ? (
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className={viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
                  : 'space-y-4'
                }
              >
                {[...Array(6)].map((_, index) => (
                  <motion.div key={index} variants={itemVariants}>
                    <CardSkeleton />
                  </motion.div>
                ))}
              </motion.div>
            ) : viewMode === 'map' ? (
              <SearchMap items={results} userLocation={userLocation} fallbackType={searchType} />
            ) : results.length > 0 ? (
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className={viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
                  : 'space-y-4'
                }
              >
                {results.map((item) => (
                  <motion.div key={item.id || item.publicId} variants={itemVariants}>
                    <ServiceCard {...item} serviceType={searchType === 'all' ? item.type : searchType} />
                  </motion.div>
                ))}
              </motion.div>
            ) : (
              <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Search className="text-gray-300" size={28} />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">{t('search.noResults')}</h3>
                <p className="text-gray-500 text-xs mb-4">{t('search.noResultsHint')}</p>
                <Button onClick={clearFilters} variant="outline" size="sm" leftIcon={<RotateCcw size={12} />}>
                  {t('search.clearFilters')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============ MOBILE FILTER DRAWER ============ */}
      <AnimatePresence>
        {showFilters && (
          <>
            <motion.div
              key="filter-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowFilters(false)}
              className="md:hidden fixed inset-0 bg-black/50 z-40"
              style={{ paddingTop: headerHeight }}
            />
            <motion.aside
              key="filter-panel"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 280 }}
              className="md:hidden fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-3xl shadow-2xl max-h-[85vh] overflow-hidden flex flex-col"
              style={{ paddingTop: 0 }}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={18} className="text-[#0A68FF]" />
                  <h3 className="font-bold text-base text-gray-900">{t('search.filters')}</h3>
                  {activeFilterCount > 0 && (
                    <span className="ml-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF6B35] text-white text-[10px] font-bold">
                      {activeFilterCount}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setShowFilters(false)}
                  className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition"
                  aria-label="Close filters"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-4">
                <FilterPanel
                  t={t}
                  priceRange={priceRange}
                  setPriceRange={setPriceRange}
                  selectedRating={selectedRating}
                  setSelectedRating={setSelectedRating}
                  selectedAmenities={selectedAmenities}
                  toggleAmenity={toggleAmenity}
                  formatPrice={formatPrice}
                  onApply={() => { applyFilters(); setShowFilters(false); }}
                  onClear={clearFilters}
                  onClose={() => setShowFilters(false)}
                  variant="drawer"
                />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ==================== FilterPanel ==================== */
function FilterPanel({
  t,
  priceRange,
  setPriceRange,
  selectedRating,
  setSelectedRating,
  selectedAmenities,
  toggleAmenity,
  formatPrice,
  onApply,
  onClear,
  variant = 'sidebar',
}) {
  return (
    <div className={variant === 'sidebar' ? 'bg-white rounded-2xl border border-gray-100 p-4 space-y-5' : 'space-y-5 pb-4'}>
      {/* Price Range */}
      <div>
        <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 mb-2">
          <TrendingUp size={12} className="text-gray-400" />
          {t('search.priceRange')}
        </label>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={priceRange[0]}
              onChange={(e) => setPriceRange([Math.max(0, Number(e.target.value) || 0), priceRange[1]])}
              placeholder="Từ"
              min={0}
              className="flex-1 min-w-0 px-2 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-gray-900/20 focus:border-gray-900"
            />
            <span className="text-gray-300 text-xs">→</span>
            <input
              type="number"
              value={priceRange[1]}
              onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value) || 0])}
              placeholder="Đến"
              min={0}
              className="flex-1 min-w-0 px-2 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-gray-900/20 focus:border-gray-900"
            />
          </div>
          <div className="flex justify-between text-[10px] text-gray-400 font-medium">
            <span>{formatPrice(priceRange[0])}</span>
            <span>{formatPrice(priceRange[1])}</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {[
              { label: '< 500K', min: 0, max: 500000 },
              { label: '500K-1tr', min: 500000, max: 1000000 },
              { label: '1-3 tr', min: 1000000, max: 3000000 },
              { label: '3-5 tr', min: 3000000, max: 5000000 },
              { label: '> 5 tr', min: 5000000, max: 10000000 },
            ].map((p) => {
              const active = priceRange[0] === p.min && priceRange[1] === p.max;
              return (
                <button
                  key={p.label}
                  onClick={() => setPriceRange([p.min, p.max])}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                    active
                      ? 'bg-gray-900 text-white'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Rating */}
      <div>
        <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 mb-2">
          <Star size={12} className="text-gray-400" />
          {t('search.rating')}
        </label>
        <div className="space-y-1">
          {[5, 4, 3].map((rating) => {
            const active = selectedRating === rating;
            return (
              <button
                key={rating}
                onClick={() => setSelectedRating(active ? null : rating)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition ${
                  active ? 'bg-gray-100' : 'hover:bg-gray-50'
                }`}
              >
                <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition ${
                  active ? 'border-gray-900 bg-gray-900' : 'border-gray-300'
                }`}>
                  {active && <Check size={9} className="text-white" strokeWidth={3} />}
                </div>
                <div className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={11}
                      className={i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}
                    />
                  ))}
                </div>
                <span className="text-[10px] text-gray-400">trở lên</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Amenities */}
      <div>
        <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 mb-2">
          <Sparkles size={12} className="text-gray-400" />
          {t('search.amenities')}
        </label>
        <div className="grid grid-cols-2 gap-1">
          {AMENITY_OPTIONS.map((amenity) => {
            const Icon = amenity.icon;
            const isSelected = selectedAmenities.includes(amenity.id);
            return (
              <button
                key={amenity.id}
                onClick={() => toggleAmenity(amenity.id)}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs transition ${
                  isSelected
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Icon size={11} />
                <span className="truncate">{amenity.label}</span>
                {isSelected && <Check size={10} className="ml-auto" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Action Buttons */}
      <div className={`flex gap-2 pt-1 ${variant === 'drawer' ? 'border-t border-gray-100 pt-3' : ''}`}>
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={onClear}
          leftIcon={<RotateCcw size={12} />}
        >
          {t('search.clearFilters')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          className="flex-1"
          onClick={onApply}
        >
          {t('search.applyFilters')}
        </Button>
      </div>
    </div>
  );
}

/* ==================== FilterChip ==================== */
function FilterChip({ label, onRemove, icon: Icon }) {
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-gray-200 rounded-full text-xs text-gray-700">
      {Icon && <Icon size={11} className="text-gray-400" />}
      <span className="font-medium truncate max-w-[120px]">{label}</span>
      <button
        onClick={onRemove}
        className="text-gray-400 hover:text-red-500 transition"
        aria-label="Remove filter"
      >
        <X size={12} />
      </button>
    </span>
  );
}
