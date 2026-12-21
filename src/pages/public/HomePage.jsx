import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight, Star, ArrowRight, TrendingUp, Percent, Gift,
  Smartphone, Ticket, Zap, Shield, Search, Calendar, Users, ChevronLeft,
  User, LogOut, Settings, History, Bell, Plane, Train, Bus, MapPin, ArrowUpDown,
  Building2, Car, Clock, Heart, Eye, Compass, Filter, Sparkles, TicketIcon,
  TreePine, BookOpen, Award, Tag, Hash, Copy, Globe, ArrowUpRight, Download
} from 'lucide-react';
import { Button, ServiceCard, HorizontalCarousel, FavoriteButton } from '../../components/common';
import { mockBanners, mockDestinations } from '../../services/mockData';
import { TRAVEL_GUIDES, GUIDE_CATEGORIES } from '../../services/travelGuideData';
import { adminService, publicService, searchService } from '../../services/api';
import { voucherService } from '../../services/voucherService';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';
import ContentImage from '../../components/common/ContentImage';
import { guideImagesFor } from '../../services/catalogMedia';
import { apiMediaUrl } from '../../services/httpClient';

function BannerCard({ banner }) {
  return (
    <div className="flex-shrink-0 w-80 snap-start group">
      {banner.link ? (
        <Link to={banner.link}>
          <div className="relative rounded-2xl overflow-hidden h-48 shadow-lg group-hover:shadow-xl transition-shadow">
            <ContentImage
              src={banner.image}
              fallback={CLOUDINARY_PLACEHOLDER_URL}
              loading="lazy"
              alt={banner.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-orange-500 to-red-500 rounded-full text-xs font-semibold mb-2 w-fit shadow-lg">
                <Zap size={12} />
                {banner.title}
              </span>
              <h3 className="text-white font-bold text-lg leading-tight">{banner.subtitle}</h3>
            </div>
          </div>
        </Link>
      ) : (
        <div className="relative rounded-2xl overflow-hidden h-48 shadow-lg group-hover:shadow-xl transition-shadow">
          <ContentImage
            src={banner.image}
            fallback={CLOUDINARY_PLACEHOLDER_URL}
            loading="lazy"
            alt={banner.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-end p-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-orange-500 to-red-500 rounded-full text-xs font-semibold mb-2 w-fit shadow-lg">
              <Zap size={12} />
              {banner.title}
            </span>
            <h3 className="text-white font-bold text-lg leading-tight">{banner.subtitle}</h3>
          </div>
        </div>
      )}
    </div>
  );
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

// Không dùng banner mặc định — dữ liệu hero slide phải đến từ DB (site_settings.hero.slides).
// Admin quản lý ở /admin/hero-banners, seed qua scripts/seed-hero-slides.mjs.

const TRANSPORT_HUBS = [
  'Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Nha Trang', 'Phú Quốc',
  'Hải Phòng', 'Cần Thơ', 'Huế', 'Đà Lạt', 'Vinh', 'Quy Nhơn', 'Buôn Ma Thuột',
];

function isBannerImage(source) {
  return typeof source === 'string'
    && /^(?:https?:\/\/|\/images\/catalog\/|\/api\/files\/)/i.test(source)
    && !source.includes('sample.jpg')
    && !source.includes('test-1790');
}

export default function HomePage() {
  const dispatch = useDispatch();
  const [banners, setBanners] = useState([]);
  const [heroSlides, setHeroSlides] = useState([]); // load từ DB qua adminService.getPublicHeroSlides()
  const [destinations, setDestinations] = useState([]);
  const [featuredHotels, setFeaturedHotels] = useState([]);
  const [featuredTours, setFeaturedTours] = useState([]);
  const [featuredActivities, setFeaturedActivities] = useState([]);
  const [guides, setGuides] = useState([]);
  const [guideCategories, setGuideCategories] = useState([]); // loaded from BE, dùng để map code → label/icon
  const [searchCategory, setSearchCategory] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [promoCodes, setPromoCodes] = useState([]);
  
  // Simulate auth state - in real app, get from auth context
  const isLoggedIn = !!localStorage.getItem('token');
  const userName = localStorage.getItem('userName') || 'Người dùng';
  
  const userMenuRef = useRef(null);
  const navigate = useNavigate();
  const transportDestinations = useMemo(() => {
    const byName = new Map(destinations.map((item) => [item.name, item]));
    TRANSPORT_HUBS.forEach((name) => {
      if (!byName.has(name)) byName.set(name, { id: `transport-${name}`, name });
    });
    return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [destinations]);
  
  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Banner slider state
  const [currentBanner, setCurrentBanner] = useState(0);
  const [currentPromo, setCurrentPromo] = useState(0);
  const [searchType, setSearchType] = useState('hotel'); // hotel, flight, train, bus

  // Auto-slide hero banner every 5 seconds
  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentBanner((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [heroSlides.length]);

  // Auto-slide promo every 5 seconds
  useEffect(() => {
    if (promoCodes.length <= 1) return undefined;
    const interval = setInterval(() => {
      setCurrentPromo((prev) => (prev + 1) % promoCodes.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [promoCodes.length]);

useEffect(() => {
    loadHomeData();
  }, []);

  const loadHomeData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Tải song song các API công khai
      const [heroRes, bannersRes, promosRes, destRes, hotelsRes, toursRes, actsRes, guidesRes, guidesCatRes, vouchersRes] = await Promise.all([
        adminService.getPublicHeroSlides().catch(() => ({ success: false })),
        publicService.getBanners().catch(() => ({ success: false, data: [] })),
        publicService.getPromotions().catch(() => ({ success: false, data: [] })),
        publicService.getDestinations().catch(() => ({ success: false, data: mockDestinations })),
        searchService.searchHotels({ featured: true, size: 10 }).catch(() => ({ success: false, data: [] })),
        searchService.searchTours({ featured: true, size: 10 }).catch(() => ({ success: false, data: [] })),
        publicService.getServices({ type: 'activity', size: 12 }).catch(() => ({ success: false, data: [] })),
        publicService.getGuides({ size: 8 }).catch(() => ({ success: false, data: [] })),
        publicService.getGuideCategories().catch(() => ({ success: false, data: [] })),
        voucherService.listActive().catch(() => []),
      ]);

      // Hero slides (cấu hình bởi admin) - lọc URL hợp lệ. Nếu admin chưa cấu
      // hình hero, dùng chính banner khuyến mãi thật thay vì render <img> rỗng.
      let hasConfiguredHero = false;
      if (heroRes?.success && Array.isArray(heroRes.data) && heroRes.data.length > 0) {
        const validHero = heroRes.data.flatMap(slide => {
          const image = slide.image || slide.imageUrl || slide.url;
          return isBannerImage(image) ? [{ ...slide, image: apiMediaUrl(image) }] : [];
        });
        if (validHero.length > 0) {
          hasConfiguredHero = true;
          setHeroSlides(validHero);
        }
      }
      // Banners (carousel khuyến mãi) - lấy từ DB admin cấu hình
      if (bannersRes?.success && bannersRes.data) {
        const list = Array.isArray(bannersRes.data) ? bannersRes.data : [];
        if (list.length > 0) {
          // Map về shape FE render cần: { id, image, title, subtitle, link }
          const serviceLists = {
            hotel: Array.isArray(hotelsRes?.data) ? hotelsRes.data : [],
            tour: Array.isArray(toursRes?.data) ? toursRes.data : [],
            activity: Array.isArray(actsRes?.data) ? actsRes.data : [],
          };
          const resolveCampaignLink = (rawLink) => {
            if (!rawLink || !rawLink.startsWith('/search')) return rawLink || '/search';
            try {
              const parsed = new URL(rawLink, window.location.origin);
              const destination = parsed.searchParams.get('location');
              const requestedType = parsed.searchParams.get('type') || 'hotel';
              if (!destination || !serviceLists[requestedType]) return rawLink;
              const needle = destination.toLocaleLowerCase('vi');
              const hasDestination = (items) => items.some((item) =>
                String(item.location || item.destinationName || '')
                  .toLocaleLowerCase('vi')
                  .includes(needle)
              );
              if (hasDestination(serviceLists[requestedType])) return rawLink;
              const availableType = ['hotel', 'tour', 'activity']
                .find((type) => hasDestination(serviceLists[type]));
              if (!availableType) return rawLink;
              parsed.searchParams.set('type', availableType);
              return `${parsed.pathname}?${parsed.searchParams.toString()}`;
            } catch {
              return rawLink;
            }
          };
          const mapped = list
            .map((b, i) => ({
              id: b.publicId ?? b.id ?? `banner-${i}`,
              image: b.imageUrl || b.image || b.url,
              title: b.title || b.name,
              subtitle: b.subtitle || b.description || '',
              link: resolveCampaignLink(b.link),
            }))
            .filter((b) => isBannerImage(b.image))
            .map((b) => ({ ...b, image: apiMediaUrl(b.image) }));
          if (mapped.length > 0) {
            setBanners(mapped);
            if (!hasConfiguredHero) setHeroSlides(mapped);
          } else {
            const fallbackBanners = mockBanners.slice(0, 6);
            setBanners(fallbackBanners);
            if (!hasConfiguredHero) setHeroSlides(fallbackBanners);
          }
        } else {
          const fallbackBanners = mockBanners.slice(0, 6);
          setBanners(fallbackBanners);
          if (!hasConfiguredHero) setHeroSlides(fallbackBanners);
        }
      } else {
        const fallbackBanners = mockBanners.slice(0, 6);
        setBanners(fallbackBanners);
        if (!hasConfiguredHero) setHeroSlides(fallbackBanners);
      }
      // Destinations
      if (destRes?.success && Array.isArray(destRes.data) && destRes.data.length > 0) {
        setDestinations(
          destRes.data.map((d) => ({
            id: d.publicId ?? d.id ?? d.slug,
            name: d.name,
            image: apiMediaUrl(d.imageUrl || d.image) || '',
            count: d.serviceCount || d.count || 0,
          }))
        );
      } else {
        setDestinations(mockDestinations);
      }

      // Featured services – mỗi type gọi riêng
      const hotels = Array.isArray(hotelsRes?.data) ? hotelsRes.data.slice(0, 10).map((s) => ({ ...s, serviceType: 'hotel' })) : [];
      const tours = Array.isArray(toursRes?.data) ? toursRes.data.slice(0, 10).map((s) => ({ ...s, serviceType: 'tour' })) : [];
      const acts = Array.isArray(actsRes?.data) ? actsRes.data.slice(0, 12).map((s) => ({ ...s, serviceType: 'activity' })) : [];
      setFeaturedHotels(hotels);
      setFeaturedTours(tours);
      setFeaturedActivities(acts);

      // Voucher codes đang active (hiển thị ở section "Giảm đến 12% cho người mới")
      const voucherList = Array.isArray(vouchersRes) ? vouchersRes : (Array.isArray(vouchersRes?.data) ? vouchersRes.data : []);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const upcoming = voucherList
        .filter((v) => {
          if (!v) return false;
          if (v.status && v.status !== 'active') return false;
          const remaining = Math.max(0, (v.quantity || 0) - (v.used || 0));
          if (remaining <= 0) return false;
          if (v.validTo) {
            const end = new Date(v.validTo + 'T23:59:59');
            if (!Number.isNaN(end.getTime()) && end < today) return false;
          }
          return true;
        })
        .slice(0, 8);
      setPromoCodes(upcoming);
      // Guides — lấy từ backend, fallback TRAVEL_GUIDES mock khi rỗng
      // Map BE GuideDTO → FE shape; hỗ trợ cả Page{content} lẫn array thuần.
      if (guidesCatRes?.success && Array.isArray(guidesCatRes.data)) {
        setGuideCategories(guidesCatRes.data);
      }
      if (guidesRes?.success) {
        const raw = guidesRes.data;
        const guideList = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.items) ? raw.items
          : Array.isArray(raw?.content) ? raw.content
          : [];
        if (guideList.length > 0) {
          setGuides(
            guideList.map((g) => ({
              id: g.publicId ?? g.id ?? g.slug,
              publicId: g.publicId,
              slug: g.slug,
              title: g.title,
              excerpt: g.excerpt ?? g.shortDescription ?? g.description?.slice(0, 120),
              heroImage: g.heroImage ?? g.coverImage ?? g.imageUrl ?? g.image,
              category: g.categoryCode ?? g.category ?? g.categoryId,
              categoryCode: g.categoryCode,
              categoryLabel: g.categoryLabel,
              tags: g.tags || [],
              readTime: g.readTime ?? g.readingTime ?? 5,
              author: g.author ?? { name: g.authorName || 'VinTravel Team', avatar: g.authorAvatar || '' },
              authorName: g.authorName,
              authorAvatar: g.authorAvatar,
              featured: !!g.featured,
              status: g.status,
              publishedAt: g.publishedAt,
              createdAt: g.createdAt,
              sections: g.sections || [],
              gallery: g.gallery || [],
            }))
          );
        } else {
          setGuides(TRAVEL_GUIDES);
        }
      } else {
        setGuides(TRAVEL_GUIDES);
      }
      setIsLoading(false);
    } catch (error) {
      console.error('Error loading home data:', error);
      setError('Không thể tải dữ liệu');
      setIsLoading(false);
    }
  };

  const goToBanner = useCallback((index) => {
    setCurrentBanner(index);
  }, []);

  const nextBanner = useCallback(() => {
    if (heroSlides.length === 0) return;
    setCurrentBanner((prev) => (prev + 1) % heroSlides.length);
  }, [heroSlides.length]);

  const prevBanner = useCallback(() => {
    if (heroSlides.length === 0) return;
    setCurrentBanner((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  }, [heroSlides.length]);

  // Search form state
  const [searchForm, setSearchForm] = useState({
    location: '',
    origin: '',
    destination: '',
    checkIn: '',
    checkOut: '',
    guests: 1
  });

  const handleSearch = () => {
    const params = new URLSearchParams();
    // hotel/tour/combo/activity: dùng 'location' làm keyword
    // flight/train/bus: dùng 'origin' + 'destination'
    const isTransport = ['flight', 'train', 'bus'].includes(searchType);
    if (isTransport) {
      if (searchForm.origin) params.set('origin', searchForm.origin);
      if (searchForm.destination) params.set('destination', searchForm.destination);
    } else {
      if (searchForm.location) params.set('location', searchForm.location);
    }
    if (searchForm.checkIn) params.set('checkIn', searchForm.checkIn);
    if (searchForm.checkOut) params.set('checkOut', searchForm.checkOut);
    params.set('guests', searchForm.guests);
    if (searchType !== 'hotel') params.set('type', searchType);
    if (searchCategory !== 'all') params.set('category', searchCategory);
    navigate(`/search?${params.toString()}`);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    setUserMenuOpen(false);
    navigate('/');
  };

  // Lookup category hiển thị: ưu tiên category BE (đồng bộ với admin), fallback GUIDE_CATEGORIES mock.
  const findCategory = (code) => {
    if (!code) return null;
    const dyn = guideCategories.find((c) => c.code === code || c.id === code || String(c.id) === String(code));
    if (dyn) return dyn;
    const mock = GUIDE_CATEGORIES.find((c) => c.id === code || c.code === code);
    return mock || { label: code, icon: '📝' };
  };

  // Điểm đến có thể chỉ có tour/hoạt động mà không có khách sạn. Chọn loại
  // dịch vụ thật sự có dữ liệu để người dùng không bị đưa tới trang rỗng.
  const destinationSearchLink = (destinationName) => {
    const needle = String(destinationName || '').toLocaleLowerCase('vi');
    const hasLocation = (items) => items.some((item) =>
      String(item.location || item.destinationName || '')
        .toLocaleLowerCase('vi')
        .includes(needle)
    );
    const type = hasLocation(featuredHotels)
      ? 'hotel'
      : hasLocation(featuredTours)
        ? 'tour'
        : hasLocation(featuredActivities)
          ? 'activity'
          : 'hotel';
    return `/search?type=${type}&location=${encodeURIComponent(destinationName)}`;
  };

  return (
    <div className="min-h-screen">
      {/* ========== HERO SECTION WITH BANNER SLIDER ========== */}
      <section className="relative">
        {/* Banner Slider */}
        <div className="relative h-[560px] md:h-[600px] lg:h-[640px] overflow-hidden bg-slate-900">
          {/* Decorative gradient mesh in background */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(10,104,255,0.15),transparent_50%),radial-gradient(circle_at_80%_70%,rgba(255,107,53,0.12),transparent_50%)] pointer-events-none z-10" />

          <AnimatePresence mode="wait">
            <motion.div
              key={currentBanner}
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              className="absolute inset-0"
            >
              {/* Ken Burns subtle zoom */}
              <motion.img
                src={heroSlides[currentBanner]?.image}
                alt={heroSlides[currentBanner]?.title}
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
                initial={{ scale: 1 }}
                animate={{ scale: 1.08 }}
                transition={{ duration: 8, ease: 'linear' }}
              />
              {/* Layered gradient overlay for premium look */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-transparent" />
              {/* Subtle decorative dots */}
              <div className="absolute top-10 right-10 w-72 h-72 bg-white/5 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-10 left-10 w-96 h-96 bg-[#FF6B35]/10 rounded-full blur-3xl pointer-events-none" />
            </motion.div>
          </AnimatePresence>

          {/* Banner Content */}
          <div className="absolute inset-0 flex items-center z-10">
            <div className="container mx-auto px-4">
              <div className="max-w-2xl">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentBanner}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                  >
                    {heroSlides[currentBanner]?.link ? (
                      <Link to={heroSlides[currentBanner].link} className="block group">
                        <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/15 backdrop-blur-md text-white rounded-full text-xs font-bold mb-5 border border-white/25 group-hover:bg-white/25 transition-all">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6B35] opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF6B35]" />
                          </span>
                          <Zap size={14} className="text-[#FF6B35]" />
                          Ưu đãi đặc biệt
                          <ChevronRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                        </span>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-4 leading-[1.1] drop-shadow-2xl tracking-tight">
                          {heroSlides[currentBanner]?.title}
                        </h1>
                        <p className="text-lg md:text-xl text-white/90 mb-8 max-w-xl leading-relaxed drop-shadow-lg">
                          {heroSlides[currentBanner]?.subtitle}
                        </p>
                        <span className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#FF6B35] to-orange-500 hover:from-orange-600 hover:to-[#FF6B35] text-white text-sm font-bold rounded-full shadow-2xl shadow-orange-500/40 group-hover:scale-105 group-hover:shadow-orange-500/60 transition-all duration-300">
                          Khám phá ngay
                          <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                        </span>
                      </Link>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/15 backdrop-blur-md text-white rounded-full text-xs font-bold mb-5 border border-white/25">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6B35] opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF6B35]" />
                          </span>
                          <Zap size={14} className="text-[#FF6B35]" />
                          Ưu đãi đặc biệt
                        </span>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-4 leading-[1.1] drop-shadow-2xl tracking-tight">
                          {heroSlides[currentBanner]?.title}
                        </h1>
                        <p className="text-lg md:text-xl text-white/90 mb-8 max-w-xl leading-relaxed drop-shadow-lg">
                          {heroSlides[currentBanner]?.subtitle}
                        </p>
                      </>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Navigation Arrows */}
          <button
            onClick={prevBanner}
            disabled={heroSlides.length <= 1}
            className="hidden md:flex absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/15 hover:bg-white/30 backdrop-blur-md rounded-full items-center justify-center text-white transition-all duration-300 disabled:opacity-30 border border-white/25 hover:scale-110 hover:shadow-xl z-20"
            aria-label="Slide trước"
          >
            <ChevronLeft size={22} strokeWidth={2.5} />
          </button>
          <button
            onClick={nextBanner}
            disabled={heroSlides.length <= 1}
            className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/15 hover:bg-white/30 backdrop-blur-md rounded-full items-center justify-center text-white transition-all duration-300 disabled:opacity-30 border border-white/25 hover:scale-110 hover:shadow-xl z-20"
            aria-label="Slide tiếp theo"
          >
            <ChevronRight size={22} strokeWidth={2.5} />
          </button>

          {/* Slide Counter (top-right) */}
          {heroSlides.length > 1 && (
            <div className="absolute top-6 right-6 px-3.5 py-1.5 bg-black/30 backdrop-blur-md rounded-full text-white text-xs font-bold border border-white/20 z-20">
              <span className="text-[#FF6B35]">{String(currentBanner + 1).padStart(2, '0')}</span>
              <span className="text-white/60 mx-1.5">/</span>
              <span className="text-white/80">{String(heroSlides.length).padStart(2, '0')}</span>
            </div>
          )}

          {/* Dot Indicators */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
            {heroSlides.map((_, index) => (
              <button
                key={index}
                onClick={() => goToBanner(index)}
                aria-label={`Slide ${index + 1}`}
                className={`relative rounded-full transition-all duration-300 overflow-hidden ${
                  index === currentBanner
                    ? 'w-10 h-2 bg-white/30'
                    : 'w-2 h-2 bg-white/50 hover:bg-white/80'
                }`}
              >
                {index === currentBanner && (
                  <motion.div
                    layoutId="dot-progress"
                    className="absolute inset-0 bg-gradient-to-r from-[#FF6B35] to-orange-400 rounded-full"
                    transition={{ duration: 5, ease: 'linear' }}
                    key={`progress-${currentBanner}`}
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Scroll cue (only on first slide visual) */}
          <div className="hidden md:flex absolute bottom-6 right-6 items-center gap-2 text-white/70 text-xs font-medium z-20">
            <span className="flex flex-col items-center gap-1">
              <span className="w-px h-6 bg-white/40" />
              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="w-1 h-1 bg-white rounded-full"
              />
            </span>
            Cuộn xuống
          </div>
        </div>

        {/* Search Box - Overlap the banner */}
        <div className="container mx-auto px-4 -mt-20 md:-mt-24 relative z-10">
          <div className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.35)] border border-white/40 overflow-hidden">
            {/* Service Tabs */}
            <div className="relative flex items-center gap-1 overflow-x-auto p-2 bg-gradient-to-r from-slate-50/80 via-white/60 to-slate-50/80 border-b border-gray-100 scrollbar-hide">
              {[
                { id: 'hotel', label: 'Khách sạn', icon: Building2 },
                { id: 'flight', label: 'Vé máy bay', icon: Plane },
                { id: 'train', label: 'Tàu hỏa', icon: Train },
                { id: 'bus', label: 'Vé xe khách', icon: Bus },
              ].map(({ id, label, icon: Icon }) => {
                const active = searchType === id;
                return (
                  <button
                    key={id}
                    onClick={() => setSearchType(id)}
                    className={`group relative flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold whitespace-nowrap transition-all duration-300 ${
                      active
                        ? 'bg-gradient-to-r from-[#0A68FF] to-[#003399] text-white shadow-lg shadow-blue-500/30 scale-[1.02]'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <Icon size={16} className={`transition-transform duration-300 ${active ? 'scale-110' : 'group-hover:scale-110'}`} />
                    {label}
                    {active && (
                      <span className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#0A68FF] to-[#003399] opacity-20 blur-xl -z-10" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Search Form */}
            <div className="p-5 bg-gradient-to-br from-white via-white to-slate-50/50">
              <div className="flex flex-col lg:flex-row gap-3">
                {/* Location / From-To */}
                <div className="flex-1 flex flex-col md:flex-row gap-3">
                  {searchType === 'hotel' ? (
                    <div className="flex-1 group">
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mb-1.5 px-1 tracking-wide uppercase">
                        <MapPin size={12} className="text-[#0A68FF]" />
                        Điểm đến
                      </label>
                      <div className="relative transition-all duration-200 focus-within:ring-2 focus-within:ring-[#0A68FF]/30 focus-within:shadow-lg rounded-xl">
                        <MapPin size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10 group-focus-within:text-[#0A68FF] transition-colors" />
                        <select
                            aria-label="Điểm đến khách sạn"
                          value={searchForm.location}
                          onChange={(e) => setSearchForm({...searchForm, location: e.target.value})}
                          className="w-full pl-11 pr-10 py-3.5 bg-gray-50 hover:bg-white border border-gray-200 rounded-xl text-gray-900 font-medium focus:outline-none focus:bg-white focus:border-[#0A68FF] cursor-pointer appearance-none transition-all"
                          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%230A68FF' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center' }}
                        >
                          <option value="">Chọn thành phố / điểm đến</option>
                          {destinations.map((d) => (
                            <option key={`hotel-loc-${d.id}`} value={d.name}>{d.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex-1 group">
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mb-1.5 px-1 tracking-wide uppercase">
                          <MapPin size={12} className="text-[#0A68FF]" />
                          Điểm đi
                        </label>
                        <div className="relative">
                          <Plane size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10 group-focus-within:text-[#0A68FF] transition-colors" />
                          <select
                            aria-label="Điểm đi"
                            value={searchForm.origin}
                            onChange={(e) => setSearchForm({...searchForm, origin: e.target.value, destination: searchForm.destination === e.target.value ? '' : searchForm.destination})}
                            className="w-full pl-11 pr-10 py-3.5 bg-gray-50 hover:bg-white border border-gray-200 rounded-xl text-gray-900 font-medium focus:outline-none focus:bg-white focus:border-[#0A68FF] focus:ring-2 focus:ring-[#0A68FF]/20 cursor-pointer appearance-none transition-all"
                            style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%230A68FF' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center' }}
                          >
                            <option value="">Chọn điểm đi</option>
                            {transportDestinations.map((d) => (
                              <option key={`origin-${d.id}`} value={d.name}>{d.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSearchForm({...searchForm, origin: searchForm.destination, destination: searchForm.origin})}
                        className="self-end mb-1 p-2.5 rounded-full bg-gradient-to-br from-[#0A68FF] to-[#003399] hover:from-[#003399] hover:to-[#0A68FF] text-white transition-all duration-300 shadow-md hover:shadow-lg hover:scale-110 active:scale-95"
                        aria-label="Hoán đổi điểm đi và điểm đến"
                      >
                        <ArrowUpDown size={16} />
                      </button>
                      <div className="flex-1 group">
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mb-1.5 px-1 tracking-wide uppercase">
                          <MapPin size={12} className="text-[#FF6B35]" />
                          Điểm đến
                        </label>
                        <div className="relative">
                          <MapPin size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10 group-focus-within:text-[#FF6B35] transition-colors" />
                          <select
                            aria-label="Điểm đến"
                            value={searchForm.destination}
                            onChange={(e) => setSearchForm({...searchForm, destination: e.target.value})}
                            className="w-full pl-11 pr-10 py-3.5 bg-gray-50 hover:bg-white border border-gray-200 rounded-xl text-gray-900 font-medium focus:outline-none focus:bg-white focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/20 cursor-pointer appearance-none transition-all"
                            style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23FF6B35' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center' }}
                          >
                            <option value="">Chọn điểm đến</option>
                            {transportDestinations
                              .filter((d) => d.name !== searchForm.origin)
                              .map((d) => (
                                <option key={`dest-${d.id}`} value={d.name}>{d.name}</option>
                              ))}
                          </select>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Date */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="group">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mb-1.5 px-1 tracking-wide uppercase">
                      <Calendar size={12} className="text-[#0A68FF]" />
                      {searchType === 'hotel' ? 'Nhận phòng' : 'Ngày đi'}
                    </label>
                    <div className="relative">
                      <Calendar size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10 group-focus-within:text-[#0A68FF] transition-colors" />
                      <input
                        type="date"
                        value={searchForm.checkIn}
                        onChange={(e) => setSearchForm({...searchForm, checkIn: e.target.value})}
                        className="w-full sm:w-48 pl-11 pr-3 py-3.5 bg-gray-50 hover:bg-white border border-gray-200 rounded-xl text-gray-900 font-medium focus:outline-none focus:bg-white focus:border-[#0A68FF] focus:ring-2 focus:ring-[#0A68FF]/20 transition-all"
                      />
                    </div>
                  </div>

                  {searchType === 'hotel' && (
                    <div className="group">
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mb-1.5 px-1 tracking-wide uppercase">
                        <Calendar size={12} className="text-[#FF6B35]" />
                        Trả phòng
                      </label>
                      <div className="relative">
                        <Calendar size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10 group-focus-within:text-[#FF6B35] transition-colors" />
                        <input
                          type="date"
                          value={searchForm.checkOut}
                          onChange={(e) => setSearchForm({...searchForm, checkOut: e.target.value})}
                          className="w-full sm:w-48 pl-11 pr-3 py-3.5 bg-gray-50 hover:bg-white border border-gray-200 rounded-xl text-gray-900 font-medium focus:outline-none focus:bg-white focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/20 transition-all"
                        />
                      </div>
                    </div>
                  )}

                  <div className="group">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mb-1.5 px-1 tracking-wide uppercase">
                      <Users size={12} className="text-[#0A68FF]" />
                      Khách & Phòng
                    </label>
                    <div className="relative">
                      <Users size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10 group-focus-within:text-[#0A68FF] transition-colors" />
                      <select
                        value={searchForm.guests}
                        onChange={(e) => setSearchForm({...searchForm, guests: parseInt(e.target.value)})}
                        className="w-full sm:w-48 pl-11 pr-10 py-3.5 bg-gray-50 hover:bg-white border border-gray-200 rounded-xl text-gray-900 font-medium focus:outline-none focus:bg-white focus:border-[#0A68FF] focus:ring-2 focus:ring-[#0A68FF]/20 cursor-pointer appearance-none transition-all"
                        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%230A68FF' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center' }}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                          <option key={num} value={num}>
                            {searchType === 'hotel'
                              ? `${num} người lớn`
                              : searchType === 'flight' || searchType === 'train' || searchType === 'bus'
                              ? `${num} vé`
                              : `${num} khách`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Search Button */}
                <div className="flex items-end">
                  <button
                    onClick={handleSearch}
                    className="group relative w-full lg:w-14 h-14 bg-gradient-to-br from-[#FF6B35] via-[#ff7e4d] to-[#e55a2b] hover:from-[#e55a2b] hover:via-[#FF6B35] hover:to-[#ff7e4d] text-white rounded-xl transition-all duration-300 shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-500/50 hover:scale-105 active:scale-95 flex items-center justify-center overflow-hidden"
                    aria-label="Tìm kiếm"
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/30 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                    <Search size={22} className="relative z-10" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Banner Carousel - Horizontal Scroll */}
      {banners.length > 0 && (
        <section className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
                <Ticket className="text-white" size={20} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Khuyến mãi nổi bật</h2>
            </div>
          </div>
          <div className="relative">
            <div className="flex gap-4 overflow-x-auto pb-4 scroll-smooth scrollbar-hide snap-x snap-mandatory">
              {banners.map((banner) => (
                <BannerCard key={banner.id} banner={banner} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Promo Codes Section */}
      <section className="relative bg-gradient-to-br from-slate-900 via-[#0a1e3f] to-[#003399] py-12 md:py-14 overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#FF6B35]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,107,53,0.08),transparent_60%)] pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-8"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur rounded-full border border-white/20 mb-4">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6B35] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF6B35]" />
              </span>
              <Ticket size={14} className="text-[#FF6B35]" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">Ưu đãi hot</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-2 tracking-tight">
              Giảm đến <span className="bg-gradient-to-r from-[#FF6B35] to-orange-300 bg-clip-text text-transparent">12%</span> cho người mới
            </h2>
            <p className="text-blue-100/80 text-sm md:text-base">
              Hiệu lực cho giao dịch đầu tiên trên ứng dụng VinTravel — áp dụng đến hết quý này
            </p>
          </motion.div>

          <div className="relative overflow-hidden">
            <div
              className="flex gap-5 transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${currentPromo * 320}px)` }}
            >
              {promoCodes.length === 0 ? (
                <div className="flex-shrink-0 w-full text-center py-10 text-blue-100/70">
                  Hiện chưa có mã khuyến mãi nào đang hoạt động. Vui lòng quay lại sau.
                </div>
              ) : (
                promoCodes.map((promo, index) => {
                  const isPercent = promo.discountType === 'percentage';
                  const color = isPercent
                    ? (promo.discountValue >= 30 ? 'bg-gradient-to-br from-red-500 to-pink-500' : promo.discountValue >= 15 ? 'bg-gradient-to-br from-[#FF6B35] to-orange-400' : 'bg-gradient-to-br from-blue-500 to-cyan-400')
                    : (promo.discountValue >= 500000 ? 'bg-gradient-to-br from-purple-500 to-fuchsia-500' : 'bg-gradient-to-br from-emerald-500 to-teal-400');
                  const headline = promo.title || (isPercent ? `Giảm ${promo.discountValue}%` : `Giảm ${Number(promo.discountValue || 0).toLocaleString('vi-VN')}đ`);
                  const subline = promo.description || `Đơn tối thiểu ${Number(promo.minOrderValue || 0).toLocaleString('vi-VN')}đ`;
                  const remaining = Math.max(0, (promo.quantity || 0) - (promo.used || 0));
                  return (
                    <motion.div
                      key={promo.publicId || promo.code}
                      initial={{ opacity: 0, scale: 0.9 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      whileHover={{ y: -6 }}
                      className="flex-shrink-0 w-[300px] relative bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-5 hover:bg-white/15 hover:border-white/30 transition-all duration-300 overflow-hidden"
                    >
                      {/* Decorative glow */}
                      <div className={`absolute -top-12 -right-12 w-32 h-32 ${color} opacity-50 blur-2xl rounded-full pointer-events-none`} />

                      {/* Top section: icon + title + info */}
                      <div className="relative flex items-start gap-3 mb-4 pb-4 border-b border-dashed border-white/25">
                        <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg`}>
                          <Sparkles size={16} className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white font-bold text-sm leading-tight mb-1 line-clamp-2">
                            {headline}
                          </p>
                          <p className="text-blue-100/70 text-xs line-clamp-1">
                            {subline}
                          </p>
                          {remaining > 0 && remaining <= 20 && (
                            <p className="text-orange-300 text-xs mt-1.5 font-semibold">⚡ Chỉ còn {remaining} lượt</p>
                          )}
                        </div>
                      </div>

                      {/* Bottom section: code + copy button */}
                      <div className="relative flex items-center justify-between">
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-black/30 rounded-lg">
                          <span className="font-mono text-white font-bold tracking-wider text-sm">
                            {promo.code}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(promo.code);
                              dispatch(showToast({ type: 'success', message: `Đã sao chép mã ${promo.code}` }));
                            } catch {
                              dispatch(showToast({ type: 'info', message: `Mã: ${promo.code}` }));
                            }
                          }}
                          className="px-4 py-2 bg-gradient-to-r from-[#FF6B35] to-orange-400 hover:from-orange-500 hover:to-[#FF6B35] text-white text-xs font-bold transition-all shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-105 active:scale-95 rounded-lg flex items-center gap-1.5"
                        >
                          <Copy size={12} />
                          Copy
                        </button>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>

            {/* Navigation arrows */}
            {promoCodes.length > 1 && (
              <>
                <button
                  onClick={() => setCurrentPromo((prev) => (prev - 1 + promoCodes.length) % promoCodes.length)}
                  className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 w-11 h-11 bg-white rounded-full flex items-center justify-center text-[#003399] shadow-2xl hover:bg-[#003399] hover:text-white transition-all hover:scale-110"
                >
                  <ChevronLeft size={20} strokeWidth={2.5} />
                </button>
                <button
                  onClick={() => setCurrentPromo((prev) => (prev + 1) % promoCodes.length)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 w-11 h-11 bg-white rounded-full flex items-center justify-center text-[#003399] shadow-2xl hover:bg-[#003399] hover:text-white transition-all hover:scale-110"
                >
                  <ChevronRight size={20} strokeWidth={2.5} />
                </button>
              </>
            )}
          </div>
        </div>
      </section>

            {/* Popular Destinations */}
      <section className="relative py-10 md:py-12 bg-gradient-to-b from-white via-blue-50/40 to-white overflow-hidden">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-200/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-20 right-10 w-72 h-72 bg-orange-200/20 rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-end justify-between mb-8 flex-wrap gap-4"
          >
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/80 backdrop-blur rounded-full border border-blue-100 mb-3 shadow-sm">
                <Globe size={14} className="text-[#FF6B35]" />
                <span className="text-xs font-bold text-[#003399] uppercase tracking-wider">Điểm đến</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2 tracking-tight">
                Điểm đến <span className="bg-gradient-to-r from-[#FF6B35] to-orange-400 bg-clip-text text-transparent">phổ biến</span>
              </h2>
              <p className="text-gray-600">Khám phá những điểm đến hot nhất hiện nay</p>
            </div>
            <Link
              to="/search"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white border border-gray-200 rounded-full text-sm font-bold text-gray-700 hover:bg-[#003399] hover:text-white hover:border-[#003399] transition-all shadow-sm hover:shadow-lg"
            >
              Xem tất cả
              <ChevronRight size={16} />
            </Link>
          </motion.div>

          <HorizontalCarousel cardWidth="w-44" gap="gap-5">
            {destinations.map((dest, index) => (
              <Link
                key={dest.id}
                to={destinationSearchLink(dest.name)}
                className="group block"
              >
                <motion.div
                  whileHover={{ y: -6 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                  className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 shadow-md group-hover:shadow-2xl transition-all duration-300"
                >
                  <ContentImage
                    src={dest.image}
                    fallback={CLOUDINARY_PLACEHOLDER_URL}
                    alt={dest.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute inset-0 flex flex-col justify-end p-3">
                    <h3 className="text-white font-bold text-sm leading-tight mb-0.5">{dest.name}</h3>
                    <p className="text-white/85 text-[11px] flex items-center gap-1">
                      <Building2 size={10} />
                        {dest.count} dịch vụ
                    </p>
                  </div>
                  {/* Top-right small badge */}
                  <div className="absolute top-2.5 right-2.5 w-7 h-7 bg-white/90 backdrop-blur rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
                    <ArrowUpRight size={14} className="text-[#003399]" />
                  </div>
                </motion.div>
              </Link>
            ))}
          </HorizontalCarousel>
        </div>
      </section>

      {/* Featured Tours - Beautiful Tour Section */}
      <section className="relative bg-gradient-to-br from-orange-50/60 via-blue-50/60 to-indigo-50/60 py-10 md:py-12 overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute top-10 left-10 w-72 h-72 bg-orange-200/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-blue-300/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-pink-200/20 rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto px-4 relative">
          {/* Section header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8"
          >
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/80 backdrop-blur rounded-full border border-orange-100 mb-3 shadow-sm">
                <Compass size={14} className="text-[#FF6B35]" />
                <span className="text-xs font-bold text-[#003399] uppercase tracking-wider">Khám phá</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2 tracking-tight">
                Tour du lịch <span className="bg-gradient-to-r from-[#FF6B35] to-orange-400 bg-clip-text text-transparent">nổi bật</span>
              </h2>
              <p className="text-gray-600 max-w-xl">
                Những hành trình được du khách yêu thích nhất — trọn gói, giá tốt, khởi hành hàng tuần.
              </p>
            </div>
            <Link
              to="/search?type=tour"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 rounded-full text-sm font-bold text-gray-700 hover:bg-[#003399] hover:text-white hover:border-[#003399] transition-all shadow-sm hover:shadow-lg"
            >
              Xem tất cả tour
              <ChevronRight size={16} />
            </Link>
          </motion.div>

          {/* Featured Tours */}
          <HorizontalCarousel cardWidth="w-72" gap="gap-5">
            {featuredTours.map((tour, index) => (
              <motion.div
                key={tour.id}
                variants={itemVariants}
                whileHover={{ y: -8 }}
                transition={{ type: 'spring', stiffness: 300 }}
                className="group"
              >
                <Link
                  to={`/service/tour/${tour.id}`}
                  className="block bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 h-full"
                >
                  {/* Image */}
                  <div className="relative h-56 overflow-hidden bg-gray-100">
                    <img
                      src={tour.images?.[0]}
                      alt={tour.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      onError={(e) => {
                        e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL;
                      }}
                    />
                    {/* Gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                    {/* Discount badge */}
                    {tour.discount > 0 && (
                      <div className="absolute top-3 left-3 z-10 px-2.5 py-1 bg-gradient-to-r from-[#FF6B35] to-[#FF9F1C] text-white text-xs font-bold rounded-lg shadow-lg">
                        -{tour.discount}%
                      </div>
                    )}

                    {/* Top right: heart (FavoriteButton) */}
                    <FavoriteButton serviceId={tour.id} className="absolute top-3 right-3 z-10" iconSize={16} />

                    {/* Duration badge bottom */}
                    <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2.5 py-1 bg-white/90 backdrop-blur rounded-full text-xs font-semibold text-gray-800">
                      <Clock size={12} />
                      {tour.duration}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-5">
                    {/* Location */}
                    <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
                      <MapPin size={13} className="text-[#FF6B35]" />
                      <span className="line-clamp-1">{tour.location}</span>
                    </div>

                    {/* Name */}
                    <h3 className="font-bold text-gray-900 line-clamp-2 mb-3 group-hover:text-[#003399] transition-colors min-h-[3rem]">
                      {tour.name}
                    </h3>

                    {/* Includes preview */}
                    {tour.includes && tour.includes.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {tour.includes.slice(0, 2).map((inc, i) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full border border-blue-100">
                            {inc}
                          </span>
                        ))}
                        {tour.includes.length > 2 && (
                          <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                            +{tour.includes.length - 2}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Rating */}
                    <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-100">
                      <div className="flex items-center gap-1">
                        <Star size={14} className="fill-yellow-400 text-yellow-400" />
                        <span className="text-sm font-bold text-gray-900">{tour.rating}</span>
                      </div>
                      <span className="text-xs text-gray-500">({tour.reviewCount} đánh giá)</span>
                      {index === 0 && (
                        <span className="ml-auto text-[10px] px-2 py-0.5 bg-red-50 text-red-600 font-semibold rounded-full">
                          🔥 Hot
                        </span>
                      )}
                    </div>

                    {/* Price + CTA */}
                    <div className="flex items-end justify-between">
                      <div>
                        {tour.originalPrice > tour.price && (
                          <p className="text-xs text-gray-400 line-through">
                            {tour.originalPrice.toLocaleString('vi-VN')}đ
                          </p>
                        )}
                        <p className="text-lg font-bold text-[#FF6B35]">
                          {tour.price.toLocaleString('vi-VN')}đ
                          <span className="text-xs text-gray-500 font-normal">/khách</span>
                        </p>
                      </div>
                      <div className="w-9 h-9 flex items-center justify-center bg-[#003399] text-white rounded-full group-hover:bg-[#FF6B35] transition-colors">
                        <ArrowRight size={16} />
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </HorizontalCarousel>

          {/* Bottom stats bar — compact */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mt-6 relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#003399] via-[#0A68FF] to-[#003399] px-6 py-5 shadow-lg shadow-blue-500/20"
          >
            {/* Subtle decorative glow */}
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-[#FF6B35]/20 rounded-full blur-2xl" />
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-cyan-400/20 rounded-full blur-2xl" />

            <div className="relative grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {[
                { label: 'Điểm đến', value: '50+', icon: MapPin, color: 'from-orange-400 to-pink-500' },
                { label: 'Tour trọn gói', value: '200+', icon: Compass, color: 'from-cyan-400 to-blue-500' },
                { label: 'Khách hài lòng', value: '15K+', icon: Star, color: 'from-yellow-400 to-orange-500' },
                { label: 'Đánh giá 5★', value: '98%', icon: Heart, color: 'from-pink-400 to-rose-500' },
              ].map((stat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                  className="flex items-center gap-3 group"
                >
                  <div className={`shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-md shadow-black/20 group-hover:scale-110 transition-transform`}>
                    <stat.icon size={18} className="text-white" strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xl md:text-2xl font-extrabold text-white tracking-tight leading-none mb-0.5">
                      {stat.value}
                    </p>
                    <p className="text-[10px] md:text-xs text-blue-100/90 font-medium tracking-wide leading-none truncate">
                      {stat.label}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Featured Hotels */}
      <section className="relative bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/40 py-10 md:py-12 overflow-hidden">
        <div className="absolute top-10 left-10 w-72 h-72 bg-blue-200/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-72 h-72 bg-indigo-200/25 rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8"
          >
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/80 backdrop-blur rounded-full border border-blue-100 mb-3 shadow-sm">
                <Building2 size={14} className="text-[#003399]" />
                <span className="text-xs font-bold text-[#003399] uppercase tracking-wider">Lưu trú</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2 tracking-tight">
                Khách sạn <span className="bg-gradient-to-r from-[#003399] to-blue-500 bg-clip-text text-transparent">nổi bật</span>
              </h2>
              <p className="text-gray-600">Ưu đãi đặc biệt từ các khách sạn hàng đầu</p>
            </div>
            <Link
              to="/search?type=hotel"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 rounded-full text-sm font-bold text-gray-700 hover:bg-[#003399] hover:text-white hover:border-[#003399] transition-all shadow-sm hover:shadow-lg"
            >
              Xem tất cả
              <ChevronRight size={16} />
            </Link>
          </motion.div>

          <HorizontalCarousel cardWidth="w-72" gap="gap-5">
            {featuredHotels.map((hotel) => (
              <motion.div key={hotel.id} variants={itemVariants} className="h-full">
                <ServiceCard
                  {...hotel}
                  serviceType="hotel"
                />
              </motion.div>
            ))}
          </HorizontalCarousel>

          <div className="mt-6 text-center md:hidden">
            <Link to="/search?type=hotel">
              <Button variant="outline" rightIcon={<ArrowRight size={18} />}>
                Xem tất cả
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Activities */}
      <section className="py-10 md:py-12 bg-gradient-to-b from-white via-orange-50/30 to-white relative overflow-hidden">
        <div className="absolute top-20 right-10 w-72 h-72 bg-orange-200/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-20 left-10 w-72 h-72 bg-blue-200/20 rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10">
          {/* Section header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8"
          >
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-orange-50 rounded-full border border-orange-100 mb-3 shadow-sm">
                <TicketIcon size={14} className="text-[#FF6B35]" />
                <span className="text-xs font-bold text-[#FF6B35] uppercase tracking-wider">Vui chơi & Trải nghiệm</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2 tracking-tight">
                Hoạt động <span className="bg-gradient-to-r from-[#FF6B35] to-orange-400 bg-clip-text text-transparent">du lịch</span>
              </h2>
              <p className="text-gray-600">Vé vui chơi, trải nghiệm độc đáo khắp Việt Nam</p>
            </div>
            <Link
              to="/search?type=activity"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 rounded-full text-sm font-bold text-gray-700 hover:bg-[#FF6B35] hover:text-white hover:border-[#FF6B35] transition-all shadow-sm hover:shadow-lg"
            >
              Xem tất cả
              <ChevronRight size={16} />
            </Link>
          </motion.div>

          {/* Activity horizontal carousel */}
          <HorizontalCarousel cardWidth="w-72" gap="gap-5">
            {featuredActivities.slice(0, 12).map((activity, index) => {
              // BE trả snake_case (public_id), map sang camelCase + lấy publicId làm id để route
              const aId = activity.publicId || activity.public_id || activity.id;
              return (
              <motion.div
                key={aId}
                variants={itemVariants}
                whileHover={{ y: -6 }}
                transition={{ type: 'spring', stiffness: 300 }}
                className="h-full"
              >
                <Link
                  to={`/service/activity/${aId}`}
                  className="block bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 h-full border border-gray-100"
                >
                  {/* Image */}
                  <div className="relative h-48 overflow-hidden bg-gray-100">
                    <img
                      src={activity.images?.[0]}
                      alt={activity.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 hover:scale-110"
                      onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                    {/* Discount badge */}
                    {(activity.discountPercent || activity.discount || 0) > 0 && (
                      <div className="absolute top-3 left-3 z-10 px-2.5 py-1 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-lg shadow-lg">
                        -{(activity.discountPercent || activity.discount)}%
                      </div>
                    )}

                    {/* Category badge — góc trái dưới ảnh (dưới discount nếu có) */}
                    <div className="absolute bottom-3 left-3 z-10 px-2.5 py-1 bg-white/90 backdrop-blur text-xs font-semibold text-gray-700 rounded-lg">
                      {activity.categoryName || (activity.categoryExtra ? activity.categoryExtra.replace('-', ' ') : 'Hoạt động')}
                    </div>

                    {/* Top right: heart (FavoriteButton) */}
                    <FavoriteButton serviceId={aId} className="absolute top-3 right-3 z-10" iconSize={16} />

                    {/* Image count */}
                    {activity.images?.length > 1 && (
                      <div className="absolute bottom-3 right-3 flex items-center gap-1 px-2 py-1 bg-black/60 text-white text-xs rounded-md">
                        <Eye size={11} />
                        {activity.images.length}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-4">
                    {/* Location */}
                    <div className="flex items-center gap-1 text-xs text-gray-500 mb-2">
                      <MapPin size={12} className="text-[#FF6B35]" />
                      <span className="line-clamp-1">{activity.location}</span>
                    </div>

                    {/* Name */}
                    <h3 className="font-bold text-gray-900 line-clamp-2 mb-3 hover:text-[#FF6B35] transition-colors min-h-[3rem] text-sm">
                      {activity.name}
                    </h3>

                    {/* Tags */}
                    {activity.tags && activity.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {activity.tags.slice(0, 3).map((tag, i) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 bg-orange-50 text-orange-700 rounded-full border border-orange-100">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Rating */}
                    <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-100">
                      <div className="flex items-center gap-1">
                        <Star size={12} className="fill-yellow-400 text-yellow-400" />
                        <span className="text-xs font-bold text-gray-900">{activity.rating || 0}</span>
                      </div>
                      <span className="text-xs text-gray-500">({activity.reviewCount || 0})</span>
                      <span className="ml-auto text-xs px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">
                        <Clock size={10} className="inline mr-1" />
                        {activity.duration}
                      </span>
                    </div>

                    {/* Price */}
                    <div className="flex items-end justify-between">
                      <div>
                        {activity.originalPrice > activity.price && (
                          <p className="text-xs text-gray-400 line-through">
                            {(activity.originalPrice || 0).toLocaleString('vi-VN')}đ
                          </p>
                        )}
                        <p className="text-base font-bold text-[#FF6B35]">
                          {(activity.price || 0).toLocaleString('vi-VN')}đ
                          <span className="text-xs text-gray-500 font-normal">/vé</span>
                        </p>
                      </div>
                      <div className="px-3 py-1.5 bg-gradient-to-r from-[#FF6B35] to-[#FF9F1C] text-white text-xs font-bold rounded-lg shadow-sm hover:shadow-md transition">
                        Đặt vé
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
              );
            })}
          </HorizontalCarousel>
        </div>
      </section>

      {/* Featured Travel Guide */}
      <section className="relative bg-gradient-to-br from-blue-50/70 via-white to-orange-50/60 py-10 md:py-12 overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute -top-10 -left-10 w-72 h-72 bg-blue-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-10 -right-10 w-72 h-72 bg-orange-200/30 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 w-64 h-64 bg-indigo-200/15 rounded-full blur-3xl pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10">
          {/* Section header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex items-end justify-between mb-6 flex-wrap gap-4"
          >
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100/80 rounded-full text-xs font-bold text-blue-700 mb-2 shadow-sm">
                <BookOpen size={13} className="text-blue-600" />
                Cẩm nang du lịch
                <span className="ml-1 px-1.5 py-0.5 bg-white/80 rounded-full text-[10px] text-blue-600 font-extrabold">NEW</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-1 tracking-tight leading-tight">
                Cẩm nang & <span className="bg-gradient-to-r from-[#FF6B35] via-orange-500 to-amber-500 bg-clip-text text-transparent">Kinh nghiệm</span> hay
              </h2>
              <p className="text-gray-600 max-w-2xl text-sm">
                Tổng hợp những bài viết hữu ích giúp bạn tự tin hơn trong mỗi chuyến đi ✈️
              </p>
            </div>
            <Link
              to="/travel-guide"
              className="group inline-flex items-center gap-2 px-5 py-2.5 bg-gray-900 hover:bg-[#FF6B35] text-white rounded-full text-sm font-bold transition-all shadow-lg shadow-gray-900/10 hover:shadow-[#FF6B35]/30 hover:scale-105"
            >
              Xem tất cả
              <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>

          {/* Hero featured (full width) */}
          {guides.length > 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-4"
            >
              <Link
                to={`/travel-guide/${guides[0].slug}`}
                className="group relative block bg-white rounded-2xl overflow-hidden border border-gray-100/80 hover:shadow-xl hover:shadow-orange-500/10 transition-all duration-500"
              >
              <div className="relative aspect-[21/8] overflow-hidden">
                <ContentImage
                  src={guides[0]?.heroImage}
                  fallback={guideImagesFor(guides[0]?.slug)[0]}
                  loading="lazy"
                  alt={guides[0]?.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[1200ms] ease-out"
                />
                {/* Multi-stop gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-transparent" />

                {/* Top-left badge */}
                <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/15 backdrop-blur-md border border-white/20 rounded-full text-xs font-bold text-white shadow-lg">
                  <Sparkles size={13} className="text-amber-300" />
                  Nổi bật tuần này
                </div>

                {/* Top-right readtime */}
                <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 bg-black/30 backdrop-blur-md rounded-full text-xs font-semibold text-white">
                  <Clock size={11} />
                  {guides[0]?.readTime} phút đọc
                </div>

                {/* Bottom content */}
                <div className="absolute bottom-0 left-0 right-0 p-5 md:p-7 text-white">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-[#FF6B35] to-orange-500 rounded-full text-xs font-bold mb-3 shadow-lg">
                    <span>{findCategory(guides[0]?.category)?.icon}</span>
                    {findCategory(guides[0]?.category)?.label}
                  </div>
                  <h3 className="text-xl md:text-2xl lg:text-3xl font-extrabold leading-[1.15] mb-2 line-clamp-1 group-hover:text-amber-300 transition-colors duration-300 max-w-3xl">
                    {guides[0]?.title}
                  </h3>
                  <p className="text-white/90 text-xs md:text-sm line-clamp-1 mb-4 max-w-2xl">
                    {guides[0]?.excerpt}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-white/85 flex-wrap">
                    <span className="flex items-center gap-2">
                      <img
                        src={guides[0]?.author?.avatar}
                        alt=""
                        className="w-7 h-7 rounded-full object-cover border-2 border-white/40"
                      />
                      <span className="font-semibold">{guides[0]?.author?.name}</span>
                    </span>
                    <span className="w-1 h-1 rounded-full bg-white/50" />
                    <span className="flex items-center gap-1.5">
                      <Calendar size={13} />
                      {new Date(guides[0]?.publishedAt).toLocaleDateString('vi-VN')}
                    </span>
                    <span className="hidden md:flex items-center gap-2 ml-auto px-3.5 py-1.5 bg-white text-gray-900 rounded-full text-xs font-bold group-hover:bg-amber-300 group-hover:text-gray-900 transition-colors">
                      Đọc tiếp
                      <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>
              </div>
              </Link>
            </motion.div>
          ) : (
            <div className="mb-4 rounded-2xl border border-dashed border-blue-200 bg-white/80 px-6 py-10 text-center shadow-sm">
              <BookOpen size={32} className="mx-auto mb-3 text-blue-500" />
              <h3 className="font-bold text-gray-900">Cẩm nang đang được cập nhật</h3>
              <p className="mt-1 text-sm text-gray-500">Các bài viết và kinh nghiệm du lịch mới sẽ sớm xuất hiện tại đây.</p>
            </div>
          )}

          {/* Grid 3 cards + CTA */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {guides.slice(1, 4).map((guide, i) => (
              <motion.div
                key={guide.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.08 * i }}
              >
                <Link
                  to={`/travel-guide/${guide.slug}`}
                  className="group block bg-white rounded-xl overflow-hidden border border-gray-100 hover:border-orange-200 hover:shadow-lg hover:shadow-orange-500/10 hover:-translate-y-0.5 transition-all duration-300 h-full"
                >
                  <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                    <ContentImage
                      src={guide.heroImage}
                      fallback={guideImagesFor(guide.slug)[0]}
                      loading="lazy"
                      alt={guide.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                    />
                    {/* Subtle overlay on hover */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    {/* Category badge top-left */}
                    <div className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 bg-white/95 backdrop-blur rounded-full text-[9px] font-bold text-gray-800 shadow-md">
                      <span>{findCategory(guide.category)?.icon}</span>
                      {findCategory(guide.category)?.label}
                    </div>
                  </div>
                  <div className="p-3 flex flex-col">
                    <h4 className="font-bold text-gray-900 text-[13px] leading-snug line-clamp-2 group-hover:text-[#FF6B35] transition-colors mb-1.5 min-h-[2.4em]">
                      {guide.title}
                    </h4>
                    <div className="mt-auto flex items-center justify-between text-[10px] text-gray-500 pt-2 border-t border-gray-100">
                      <span className="flex items-center gap-1 font-medium">
                        <Clock size={10} />
                        {guide.readTime}p
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        <Calendar size={10} />
                        {new Date(guide.publishedAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}

            {/* CTA mini card */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.32 }}
            >
              <Link
                to="/travel-guide"
                className="group relative rounded-xl p-4 text-white flex flex-col justify-between hover:shadow-xl hover:shadow-blue-500/20 transition-all h-full min-h-[180px] overflow-hidden bg-gradient-to-br from-[#003399] via-blue-700 to-indigo-800"
              >
                {/* Decorative pattern */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-700" />
                <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-cyan-400/20 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-700" />
                <div className="absolute top-2 right-2 opacity-10">
                  <BookOpen size={60} />
                </div>

                <div className="relative z-10">
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/15 backdrop-blur rounded-full text-[9px] font-bold uppercase tracking-wider mb-2">
                    <Sparkles size={9} />
                    Khám phá thêm
                  </div>
                  <p className="text-3xl font-extrabold mb-0.5 leading-none">
                    {guides.length}<span className="text-amber-300">+</span>
                  </p>
                  <p className="text-white/80 text-xs font-medium">bài viết hiện có</p>
                </div>

                <div className="relative z-10 mt-3 flex items-center justify-between">
                  <p className="text-[10px] text-white/70 max-w-[110px] leading-tight">
                    Đọc tất cả cẩm nang
                  </p>
                  <span className="flex items-center justify-center w-8 h-8 bg-white text-[#003399] rounded-full group-hover:bg-amber-300 group-hover:scale-110 transition-all shadow-lg shrink-0">
                    <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </Link>
            </motion.div>
          </div>

          {/* Popular tags */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="mt-10 pt-8 border-t border-gray-200/70"
          >
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <span className="text-sm font-bold text-gray-700 flex items-center gap-1.5">
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#FF6B35] to-orange-400 flex items-center justify-center">
                  <Tag size={12} className="text-white" />
                </span>
                Chủ đề phổ biến:
              </span>
              {['Phú Quốc', 'Đà Nẵng', 'Nha Trang', 'Hạ Long', 'Sapa', 'Bali', 'Nhật Bản', 'visa', 'checklist', 'mẹo tiết kiệm'].map((tag) => (
                <Link
                  key={tag}
                  to={`/travel-guide?tag=${encodeURIComponent(tag)}`}
                  className="inline-flex items-center gap-0.5 px-3 py-1.5 bg-white border border-gray-200 hover:border-[#FF6B35] hover:bg-orange-50 hover:text-[#FF6B35] text-gray-700 text-xs font-medium rounded-full transition-all shadow-sm"
                >
                  <Hash size={10} />
                  {tag}
                </Link>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* App Download CTA — WOW */}
      <section className="relative py-14 md:py-16 overflow-hidden bg-[#050816]">
        {/* Animated mesh background */}
        <div className="absolute inset-0">
          {/* Base gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#0a1e3f] via-[#001a4d] to-[#050816]" />

          {/* Animated blobs */}
          <motion.div
            animate={{ x: [0, 60, 0], y: [0, -40, 0], scale: [1, 1.15, 1] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-500/30 rounded-full blur-[120px]"
          />
          <motion.div
            animate={{ x: [0, -50, 0], y: [0, 50, 0], scale: [1, 1.2, 1] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
            className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-500/30 rounded-full blur-[120px]"
          />
          <motion.div
            animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-cyan-500/20 rounded-full blur-[100px]"
          />

          {/* Grid pattern overlay */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: 'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
              backgroundSize: '60px 60px',
            }}
          />

          {/* Vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#050816] via-transparent to-transparent" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16">
            {/* Left content */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="text-center lg:text-left max-w-xl"
            >
              {/* Badge with shimmer */}
              <div className="relative inline-flex items-center gap-2 px-4 py-2 bg-white/5 backdrop-blur-xl rounded-full border border-white/10 mb-6 overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                <Smartphone size={16} className="text-cyan-300" />
                <span className="text-sm font-semibold tracking-wide">Ứng dụng VinTravel</span>
                <span className="ml-1 px-2 py-0.5 text-[10px] font-bold bg-gradient-to-r from-orange-400 to-pink-500 rounded-full">NEW</span>
              </div>

              {/* Headline */}
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-extrabold mb-5 leading-[1.05] tracking-tight">
                <span className="block text-white">Tải app</span>
                <span className="block bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300 bg-clip-text text-transparent animate-gradient-x">
                  VinTravel
                </span>
                <span className="block text-white text-2xl md:text-3xl font-bold mt-2">mọi lúc, mọi nơi.</span>
              </h2>

              <p className="text-base md:text-lg text-blue-100/70 mb-8 leading-relaxed">
                Nhận thêm ưu đãi độc quyền khi đặt qua ứng dụng. Đặt tour, khách sạn siêu tốc với giao diện hiện đại.
              </p>

              {/* CTA buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start mb-8">
                <motion.button
                  type="button"
                  onClick={() => navigate('/info/mobile-app')}
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className="group relative flex items-center justify-center gap-3 px-6 py-3.5 bg-white text-gray-900 rounded-2xl font-semibold shadow-2xl shadow-blue-500/30 overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-cyan-400 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                  <div className="relative flex items-center gap-3">
                    <svg viewBox="0 0 24 24" className="w-7 h-7 fill-current" aria-hidden="true">
                      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                    </svg>
                    <div className="text-left">
                      <p className="text-[10px] text-gray-500 leading-none">Tải trên</p>
                      <p className="text-base font-bold leading-tight">App Store</p>
                    </div>
                  </div>
                </motion.button>

                <motion.button
                  type="button"
                  onClick={() => navigate('/info/mobile-app')}
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className="group relative flex items-center justify-center gap-3 px-6 py-3.5 bg-white text-gray-900 rounded-2xl font-semibold shadow-2xl shadow-purple-500/30 overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-pink-400 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                  <div className="relative flex items-center gap-3">
                    <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
                      <path fill="#34A853" d="M3 20.5V3.5c0-.6.3-1.1.7-1.4l10.1 9.9-10.1 9.9c-.4-.3-.7-.8-.7-1.4z"/>
                      <path fill="#FBBC04" d="M16.8 14.7l-2.6-2.6L4.4 2.6c.3-.2.7-.3 1.1-.3.4 0 .8.1 1.2.4l11.5 6.6-1.4 5.4z"/>
                      <path fill="#EA4335" d="M16.8 14.7l1.4-5.4 2.6 1.5c.6.3.9 1 .7 1.6-.1.3-.3.6-.7.8l-4 1.5z"/>
                      <path fill="#4285F4" d="M16.8 14.7l-11.5 6.6c-.4.3-.8.4-1.2.4-.4 0-.8-.1-1.1-.3l9.8-9.5 4 2.8z"/>
                    </svg>
                    <div className="text-left">
                      <p className="text-[10px] text-gray-500 leading-none">Tải trên</p>
                      <p className="text-base font-bold leading-tight">Google Play</p>
                    </div>
                  </div>
                </motion.button>
              </div>

              {/* Trust indicators */}
              <div className="flex items-center gap-6 justify-center lg:justify-start text-blue-100/60">
                <div className="flex items-center gap-1.5">
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={14} className="fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <span className="text-sm font-semibold text-white">4.9</span>
                  <span className="text-xs">• 12K reviews</span>
                </div>
                <div className="hidden sm:block w-px h-4 bg-white/20" />
                <div className="hidden sm:flex items-center gap-1.5">
                  <Download size={14} className="text-cyan-300" />
                  <span className="text-sm font-semibold">500K+ lượt tải</span>
                </div>
              </div>
            </motion.div>

            {/* Right — 3D Phone mockup */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="relative"
              style={{ perspective: '1200px' }}
            >
              {/* Glow behind */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/40 via-purple-500/30 to-cyan-500/30 blur-3xl scale-90" />

              {/* Floating orbit ring */}
              <div className="absolute inset-0 -m-12 pointer-events-none">
                <div className="absolute inset-0 border-2 border-dashed border-white/10 rounded-full animate-spin-slow" />
              </div>

              {/* Phone frame */}
              <motion.div
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="relative w-64 h-[500px] bg-gradient-to-b from-zinc-800 to-black rounded-[3rem] border-[3px] border-zinc-700 shadow-2xl overflow-hidden"
                style={{ transform: 'rotateY(-12deg) rotateX(8deg)' }}
              >
                {/* Phone notch */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-b-2xl z-30" />

                {/* Screen */}
                <div className="absolute inset-2 rounded-[2.4rem] overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700">
                  {/* Status bar */}
                  <div className="absolute top-0 left-0 right-0 h-8 flex items-center justify-between px-6 text-[10px] text-white/90 font-semibold z-20">
                    <span>9:41</span>
                    <div className="flex items-center gap-1">
                      <div className="flex gap-0.5">
                        <div className="w-0.5 h-1.5 bg-white rounded-full" />
                        <div className="w-0.5 h-2 bg-white rounded-full" />
                        <div className="w-0.5 h-2.5 bg-white rounded-full" />
                        <div className="w-0.5 h-3 bg-white rounded-full" />
                      </div>
                      <svg viewBox="0 0 16 12" className="w-3 h-2.5 fill-white ml-1">
                        <path d="M8 1.5c2.5 0 4.7.9 6.5 2.5L16 2.5C13.9.7 11.1-.4 8-.4S2.1.7 0 2.5L1.5 4C3.3 2.4 5.5 1.5 8 1.5zm0 3c1.7 0 3.2.6 4.5 1.7L14 4.7C12.4 3.3 10.3 2.5 8 2.5S3.6 3.3 2 4.7L3.5 6.2C4.8 5.1 6.3 4.5 8 4.5zm0 3c.9 0 1.7.3 2.4.9L12 7c-1.1-.9-2.5-1.5-4-1.5s-2.9.6-4 1.5l1.6 1.4c.7-.6 1.5-.9 2.4-.9z"/>
                      </svg>
                    </div>
                  </div>

                  {/* Screen content */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pt-10 pb-6 px-5">
                    {/* Logo */}
                    <motion.div
                      animate={{ scale: [1, 1.08, 1] }}
                      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                      className="w-20 h-20 bg-white/20 backdrop-blur-xl rounded-3xl flex items-center justify-center mb-4 border border-white/20 shadow-2xl"
                    >
                      <span className="text-4xl font-black text-white drop-shadow-lg">V</span>
                    </motion.div>
                    <p className="text-white font-extrabold text-xl tracking-tight">VinTravel</p>
                    <p className="text-blue-100 text-xs mt-1 font-medium">Du lịch thông minh</p>

                    {/* Mini stats */}
                    <div className="grid grid-cols-3 gap-2 mt-6 w-full">
                      {[
                        { v: '500+', l: 'Điểm đến' },
                        { v: '24/7', l: 'Hỗ trợ' },
                        { v: '4.9★', l: 'Đánh giá' },
                      ].map((s, i) => (
                        <div key={i} className="bg-white/15 backdrop-blur rounded-xl py-2 px-1 border border-white/10">
                          <p className="text-white font-bold text-xs leading-none">{s.v}</p>
                          <p className="text-blue-100/80 text-[9px] mt-0.5">{s.l}</p>
                        </div>
                      ))}
                    </div>

                    {/* CTA pill */}
                    <div className="mt-5 px-5 py-2 bg-white rounded-full text-gray-900 text-xs font-bold shadow-lg">
                      Bắt đầu ngay →
                    </div>
                  </div>
                </div>

                {/* Glass shine overlay */}
                <div className="absolute inset-2 rounded-[2.4rem] bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
              </motion.div>

              {/* Floating badge — top left */}
              <motion.div
                animate={{ y: [0, -10, 0], rotate: [0, -3, 0] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -left-6 top-16 bg-white rounded-2xl shadow-2xl shadow-black/40 px-4 py-3 flex items-center gap-2.5 border border-gray-100"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-emerald-500 rounded-xl flex items-center justify-center">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-medium leading-none mb-0.5">Thanh toán</p>
                  <p className="text-sm font-extrabold text-gray-900 leading-none">An toàn 100%</p>
                </div>
              </motion.div>

              {/* Floating badge — bottom right */}
              <motion.div
                animate={{ y: [0, 10, 0], rotate: [0, 3, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                className="absolute -right-6 bottom-24 bg-white rounded-2xl shadow-2xl shadow-black/40 px-4 py-3 flex items-center gap-2.5 border border-gray-100"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-medium leading-none mb-0.5">Booking</p>
                  <p className="text-sm font-extrabold text-gray-900 leading-none">Siêu tốc 3s</p>
                </div>
              </motion.div>

              {/* Floating badge — top right small */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                className="absolute -right-4 top-4 bg-gradient-to-br from-pink-500 to-rose-500 text-white rounded-full shadow-2xl shadow-pink-500/40 px-3 py-1.5 flex items-center gap-1 text-xs font-bold"
              >
                <Gift size={14} />
                <span>-30%</span>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Why Choose Us — Clean & Simple */}
      <section className="container mx-auto px-4 py-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="text-center mb-8"
        >
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-1">
            Tại sao chọn <span className="text-[#0A68FF]">VinTravel</span>?
          </h2>
          <p className="text-sm text-gray-500">Cam kết mang đến trải nghiệm du lịch tốt nhất</p>
        </motion.div>

        {/* 3 simple cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: TrendingUp,
              title: 'Giá tốt nhất',
              desc: 'Cam kết hoàn tiền nếu tìm được giá rẻ hơn',
              color: 'text-blue-600',
              bg: 'bg-blue-50',
            },
            {
              icon: Shield,
              title: 'An toàn & Bảo mật',
              desc: 'Thanh toán mã hóa, bảo vệ thông tin khách hàng',
              color: 'text-emerald-600',
              bg: 'bg-emerald-50',
            },
            {
              icon: Gift,
              title: 'Nhiều ưu đãi',
              desc: 'Mã giảm giá, khuyến mãi cập nhật mỗi ngày',
              color: 'text-orange-600',
              bg: 'bg-orange-50',
            },
          ].map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
              whileHover={{ y: -3 }}
              className="group bg-white border border-gray-100 rounded-xl p-5 hover:shadow-md hover:border-gray-200 transition-all"
            >
              <div className={`w-11 h-11 ${item.bg} rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                <item.icon size={20} className={item.color} strokeWidth={2.5} />
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">{item.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
