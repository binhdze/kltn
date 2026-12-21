import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  MapPin, Star, Heart, Share2, Calendar, Users, Clock,
  Check, ArrowRight, ArrowLeft, Shield, Phone, Compass,
  Sparkles, Medal, Bus, Coffee, Hotel, Camera,
  ChevronLeft, ChevronRight, X, ThumbsUp, MessageCircle,
  Plane, TreePine, Sun, Waves, Mountain, ShoppingCart
} from 'lucide-react';
import { Button, ProviderCard, ChatModal } from '../../components/common';
import { tourService, providerService } from '../../services/api';
import { reviewService } from '../../services/reviewService';
import { useSelector } from 'react-redux';
import { formatPrice } from '../../utils/format';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';
import RichTextRenderer from '../../components/common/RichTextRenderer';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

const HIGHLIGHT_ICONS = [Camera, Sun, Waves, Mountain, TreePine, Compass];

const INCLUDE_ICONS = {
  'xe đưa đón': Bus,
  'khách sạn 3 sao': Hotel,
  'khách sạn 4 sao': Hotel,
  'ăn uống': Coffee,
  'hướng dẫn viên': Compass,
  'vé tham quan': Medal,
  'vé cáp treo Fansipan': Plane,
};

const MOCK_SCHEDULE = [
  { day: 1, title: 'Khởi hành & Đón khách', desc: 'Tập trung tại điểm hẹn, khởi hành đến điểm đến. Nhận phòng khách sạn, nghỉ ngơi.' },
  { day: 2, title: 'Tham quan điểm nổi bật', desc: 'Khám phá các địa danh nổi tiếng, check-in các điểm đến hot nhất trong ngày.' },
  { day: 3, title: 'Trải nghiệm địa phương', desc: 'Thưởng thức ẩm thực đặc sản, mua sắm đặc sản địa phương, tự do khám phá.' },
  { day: 4, title: 'Kết thúc tour', desc: 'Trả phòng, di chuyển về điểm khởi hành. Kết thúc hành trình đáng nhớ.' },
];

export default function TourDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);

  const [tour, setTour] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [provider, setProvider] = useState(null);
  const [showChat, setShowChat] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showGallery, setShowGallery] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [departDate, setDepartDate] = useState('');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [cartNotice, setCartNotice] = useState(false);

  useEffect(() => {
    loadTour();
  }, [id]);

  const loadTour = async () => {
    setIsLoading(true);
    try {
      const res = await tourService.getTourById(id);
      if (res.success) setTour(res.data);

      // Load reviews from real API
      try {
        const revRes = await reviewService.getByService(id);
        setReviews(Array.isArray(revRes) ? revRes : []);
      } catch (e) {
        console.error('Load reviews error:', e);
        setReviews([]);
      }

      // Load provider
      if (res.success) {
        const provRef = res.data?.partnerPublicId || res.data?.partnerId;
        if (provRef) {
          try {
            const provRes = await providerService.getProviderById(provRef);
            if (provRes.success) setProvider(provRes.data);
          } catch (e) {
            console.error('Load provider error:', e);
          }
        }
      }
    } catch (error) {
      console.error('Error loading tour:', error);
    }
    setIsLoading(false);
  };

  const discountPercent = tour?.originalPrice > tour?.price
    ? Math.round(((tour.originalPrice - tour.price) / tour.originalPrice) * 100)
    : 0;

  const adultPrice = tour?.price || 0;
  const childPrice = Math.round(adultPrice * 0.7);
  const totalPrice = adultPrice * adults + childPrice * children;

  const handleBookNow = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!departDate) {
      alert('Vui lòng chọn ngày khởi hành trước khi đặt tour');
      const dateEl = document.querySelector('input[type="date"]');
      if (dateEl) dateEl.focus();
      return;
    }
    // Đặt tour ngay → chuyển thẳng tới CheckoutPage (chọn voucher + thanh toán)
    navigate('/checkout', {
      state: {
        servicePublicId: id,
        serviceType: 'tour',
        service: tour,
        serviceName: tour?.name,
        adults,
        children,
        serviceDate: departDate,
        adultPrice,
        childPrice,
        totalPrice: adultPrice * adults + childPrice * children,
      },
    });
  };

  const handleAddToCart = () => {
    if (!departDate) {
      alert('Vui lòng chọn ngày khởi hành trước khi thêm vào giỏ');
      const dateEl = document.querySelector('input[type="date"]');
      if (dateEl) dateEl.focus();
      return;
    }
    try {
      const stored = JSON.parse(localStorage.getItem('bookingCart') || '[]');
      const orderId = `ORD-${Date.now()}`;
      const adultTotal = adultPrice * adults;
      const childTotal = childPrice * children;
      const totalPrice = adultTotal + childTotal;
      const cartItem = {
        orderId,
        type: 'tour',
        tourId: tour.id,
        tour,
        adults,
        children,
        departDate,
        adultPrice,
        childPrice,
        adultTotal,
        childTotal,
        totalPrice,
        addedAt: new Date().toISOString(),
      };
      stored.push(cartItem);
      localStorage.setItem('bookingCart', JSON.stringify(stored));
      window.dispatchEvent(new Event('bookingCartUpdated'));
      setCartNotice(true);
      setTimeout(() => setCartNotice(false), 2000);
    } catch (err) {
      console.error('Failed to save tour to cart:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-10">
        <div className="animate-pulse">
          <div className="h-8 w-2/3 bg-gray-200 rounded mb-4" />
          <div className="h-96 bg-gray-200 rounded-2xl mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-3">
              <div className="h-4 bg-gray-200 rounded w-full" />
              <div className="h-4 bg-gray-200 rounded w-5/6" />
              <div className="h-4 bg-gray-200 rounded w-4/6" />
            </div>
            <div className="h-64 bg-gray-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <Compass size={64} className="mx-auto text-gray-300 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Không tìm thấy tour</h2>
        <p className="text-gray-500 mb-6">Tour bạn đang tìm không tồn tại hoặc đã bị xóa.</p>
        <Link to="/search?type=tour">
          <Button>Xem các tour khác</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-b from-blue-50/40 to-white min-h-screen">
      {/* Top breadcrumb */}
      <div className="container mx-auto px-4 pt-6">
        <Link to="/search?type=tour" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-[#003399] transition">
          <ArrowLeft size={16} />
          Quay lại danh sách tour
        </Link>
      </div>

      {/* Hero gallery */}
      <section className="container mx-auto px-4 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 h-[420px]">
          <div className="md:col-span-2 md:row-span-2 relative rounded-2xl overflow-hidden cursor-pointer group">
            <img
              src={tour.images?.[selectedImage] || tour.images?.[0]}
              alt={tour.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
            <button
              onClick={() => setShowGallery(true)}
              className="absolute bottom-4 right-4 px-4 py-2 bg-white/90 backdrop-blur rounded-lg text-sm font-semibold text-gray-800 hover:bg-white transition flex items-center gap-2"
            >
              <Camera size={16} />
              Xem tất cả ảnh
            </button>
          </div>
          {(tour.images?.slice(1, 5) || []).map((img, i) => (
            <div
              key={i}
              onClick={() => setSelectedImage(i + 1)}
              className={`relative rounded-2xl overflow-hidden cursor-pointer group ${selectedImage === i + 1 ? 'ring-2 ring-[#FF6B35]' : ''}`}
            >
              <img
                src={img}
                alt={`${tour.name} ${i + 1}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Title + badges */}
      <section className="container mx-auto px-4 mt-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-[#FF6B35] to-[#FF9F1C] text-white text-xs font-bold rounded-full shadow-md">
                <Sparkles size={12} />
                Tour nổi bật
              </span>
              {discountPercent > 0 && (
                <span className="px-3 py-1 bg-red-50 text-red-600 text-xs font-bold rounded-full border border-red-200">
                  Giảm {discountPercent}%
                </span>
              )}
              <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full border border-blue-200">
                Khởi hành hàng tuần
              </span>
            </div>
            <h1 className="text-2xl md:text-4xl font-bold text-gray-900">{tour.name}</h1>
            <div className="flex items-center gap-4 mt-3 flex-wrap text-sm">
              <div className="flex items-center gap-1 text-gray-600">
                <MapPin size={16} className="text-[#FF6B35]" />
                {tour.location}
              </div>
              <div className="flex items-center gap-1">
                <Star size={16} className="fill-yellow-400 text-yellow-400" />
                <span className="font-semibold text-gray-900">{tour.rating}</span>
                <span className="text-gray-500">({tour.reviewCount} đánh giá)</span>
              </div>
              <div className="flex items-center gap-1 text-gray-600">
                <Clock size={16} className="text-[#003399]" />
                {tour.duration}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="w-10 h-10 flex items-center justify-center bg-white border border-gray-200 rounded-full hover:bg-red-50 hover:border-red-200 transition shadow-sm">
              <Heart size={18} className="text-gray-700 hover:text-red-500 hover:fill-red-500 transition" />
            </button>
            <button className="w-10 h-10 flex items-center justify-center bg-white border border-gray-200 rounded-full hover:bg-blue-50 hover:border-blue-200 transition shadow-sm">
              <Share2 size={18} className="text-gray-700 hover:text-blue-500 transition" />
            </button>
          </div>
        </div>
      </section>

      {/* Main content + sidebar */}
      <section className="container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {/* Tabs */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex border-b border-gray-100 overflow-x-auto">
              {[
                { key: 'overview', label: 'Tổng quan', icon: Compass },
                { key: 'schedule', label: 'Lịch trình', icon: Calendar },
                { key: 'includes', label: 'Bao gồm', icon: Check },
                { key: 'reviews', label: 'Đánh giá', icon: MessageCircle },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-5 py-4 text-sm font-semibold whitespace-nowrap transition-colors border-b-2 ${
                    activeTab === tab.key
                      ? 'border-[#FF6B35] text-[#FF6B35]'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <tab.icon size={16} />
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-6">
              {activeTab === 'overview' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <h3 className="text-lg font-bold text-gray-900 mb-3">Giới thiệu tour</h3>
                  <RichTextRenderer
                    className="text-gray-700 leading-relaxed mb-6 prose prose-sm max-w-none"
                    html={tour.description}
                  />

                  <h3 className="text-lg font-bold text-gray-900 mb-4">Điểm nổi bật</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                    {[
                      'Khám phá vịnh đẹp nhất Việt Nam',
                      'Trải nghiệm văn hóa địa phương',
                      'Ẩm thực đặc sản vùng miền',
                      'Hướng dẫn viên chuyên nghiệp',
                      'Khách sạn tiêu chuẩn',
                      'Chụp ảnh check-in cực đẹp',
                    ].map((item, i) => {
                      const Icon = HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length];
                      return (
                        <div key={i} className="flex items-center gap-3 p-3 bg-blue-50/50 rounded-xl">
                          <div className="w-9 h-9 flex items-center justify-center bg-white rounded-lg shadow-sm">
                            <Icon size={18} className="text-[#FF6B35]" />
                          </div>
                          <span className="text-sm font-medium text-gray-700">{item}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Provider mini card */}
                  {provider && (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                        Tour được cung cấp bởi
                      </h3>
                      <ProviderCard
                        provider={provider}
                        onMessageClick={() => setShowChat(true)}
                        serviceContext={{ publicId: tour.publicId || tour.id, name: tour.name }}
                      />
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'schedule' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Lịch trình chi tiết</h3>
                  <div className="space-y-4">
                    {MOCK_SCHEDULE.map((item, i) => (
                      <div key={i} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 flex items-center justify-center bg-gradient-to-br from-[#FF6B35] to-[#FF9F1C] text-white rounded-full font-bold shadow-md">
                            {item.day}
                          </div>
                          {i < MOCK_SCHEDULE.length - 1 && (
                            <div className="w-0.5 flex-1 bg-gradient-to-b from-[#FF6B35] to-gray-200 mt-1" />
                          )}
                        </div>
                        <div className="pb-6 flex-1">
                          <h4 className="font-bold text-gray-900 mb-1">Ngày {item.day}: {item.title}</h4>
                          <p className="text-sm text-gray-600">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTab === 'includes' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Dịch vụ bao gồm</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {tour.includes?.map((item, i) => {
                      const Icon = INCLUDE_ICONS[item] || Check;
                      return (
                        <div key={i} className="flex items-center gap-3 p-3 bg-green-50/50 rounded-xl border border-green-100">
                          <div className="w-8 h-8 flex items-center justify-center bg-green-100 rounded-lg">
                            <Icon size={16} className="text-green-600" />
                          </div>
                          <span className="text-sm font-medium text-gray-700">{item}</span>
                          <Check size={16} className="ml-auto text-green-600" />
                        </div>
                      );
                    })}
                  </div>

                  <h3 className="text-lg font-bold text-gray-900 mb-4 mt-8">Không bao gồm</h3>
                  <div className="space-y-2">
                    {['Chi phí cá nhân', 'Đồ uống có cồn', 'Tip cho hướng dẫn viên', 'Phí phát sinh ngoài chương trình'].map((item, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                        <X size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-600">{item}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTab === 'reviews' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="flex items-center gap-6 mb-6 p-4 bg-gradient-to-br from-yellow-50 to-white rounded-xl border border-yellow-100">
                    <div className="text-center">
                      <p className="text-4xl font-bold text-gray-900">{tour.rating}</p>
                      <div className="flex justify-center mt-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} size={14} className={s <= Math.round(tour.rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{tour.reviewCount} đánh giá</p>
                    </div>
                    <div className="flex-1 space-y-1">
                      {[5, 4, 3, 2, 1].map((star) => {
                        const pct = star === 5 ? 75 : star === 4 ? 18 : star === 3 ? 5 : 1;
                        return (
                          <div key={star} className="flex items-center gap-2 text-xs">
                            <span className="w-6">{star}★</span>
                            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="w-10 text-gray-500">{pct}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-4">
                    {reviews.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">Chưa có đánh giá nào</p>
                    ) : (
                      reviews.map((review) => (
                        <div key={review.publicId || review.id} className="p-4 bg-gray-50 rounded-xl">
                          <div className="flex items-start gap-3">
                            <img
                              src={review.userAvatar || `https://i.pravatar.cc/100?img=${(Number(review.userId) || 1) + 10}`}
                              alt={review.userName || 'Khách hàng'}
                              className="w-11 h-11 rounded-full object-cover"
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-gray-900">{review.userName || 'Khách hàng'}</span>
                                <div className="flex">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      size={12}
                                      className={s <= review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                                    />
                                  ))}
                                </div>
                                <span className="text-xs text-gray-500">
                                  {new Date(review.createdAt || review.date).toLocaleDateString('vi-VN')}
                                </span>
                              </div>
                              <p className="text-sm text-gray-700 mt-2 whitespace-pre-line">{review.comment}</p>
                              {review.partnerReplyText && (
                                <div className="mt-3 bg-blue-50 border-l-4 border-blue-400 rounded-lg p-3">
                                  <p className="text-xs font-bold text-blue-700 mb-1">💬 Phản hồi từ đối tác</p>
                                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{review.partnerReplyText}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          </div>

          {/* Trust badges */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            {[
              { icon: Shield, label: 'Hoàn tiền', sub: 'nếu tour hủy' },
              { icon: Phone, label: 'Hỗ trợ 24/7', sub: 'tư vấn miễn phí' },
              { icon: Medal, label: 'Đối tác uy tín', sub: 'đã xác minh' },
              { icon: Check, label: 'Thanh toán an toàn', sub: 'đa dạng' },
            ].map((item, i) => (
              <div key={i} className="p-4 bg-white rounded-xl border border-gray-100 text-center">
                <item.icon size={24} className="mx-auto text-[#003399] mb-2" />
                <p className="text-sm font-semibold text-gray-900">{item.label}</p>
                <p className="text-xs text-gray-500">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar booking */}
        <div className="lg:col-span-1">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-2xl shadow-lg border border-gray-100 sticky top-24"
          >
            <div className="p-6">
              <div className="flex items-baseline gap-2 mb-1">
                {tour.originalPrice > tour.price && (
                  <span className="text-sm text-gray-400 line-through">
                    {formatPrice(tour.originalPrice)}
                  </span>
                )}
                <span className="text-3xl font-bold text-[#FF6B35]">
                  {formatPrice(tour.price)}
                </span>
                <span className="text-sm text-gray-500">/khách</span>
              </div>
              <p className="text-xs text-gray-500 mb-6">Giá đã bao gồm thuế & phí dịch vụ</p>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Ngày khởi hành</label>
                  <div className="relative">
                    <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="date"
                      value={departDate}
                      onChange={(e) => setDepartDate(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#003399] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Người lớn</label>
                    <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                      <button onClick={() => setAdults(Math.max(1, adults - 1))} className="px-3 py-2 hover:bg-gray-50">-</button>
                      <span className="flex-1 text-center font-semibold">{adults}</span>
                      <button onClick={() => setAdults(adults + 1)} className="px-3 py-2 hover:bg-gray-50">+</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Trẻ em</label>
                    <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                      <button onClick={() => setChildren(Math.max(0, children - 1))} className="px-3 py-2 hover:bg-gray-50">-</button>
                      <span className="flex-1 text-center font-semibold">{children}</span>
                      <button onClick={() => setChildren(children + 1)} className="px-3 py-2 hover:bg-gray-50">+</button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 py-4 border-t border-gray-100">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">{adults} người lớn × {formatPrice(tour.price)}</span>
                  <span className="font-medium">{formatPrice(tour.price * adults)}</span>
                </div>
                {children > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">{children} trẻ em × {formatPrice(Math.round(tour.price * 0.7))}</span>
                    <span className="font-medium">{formatPrice(Math.round(tour.price * 0.7 * children))}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold pt-2 border-t border-gray-100">
                  <span>Tổng cộng</span>
                  <span className="text-[#FF6B35]">{formatPrice(totalPrice)}</span>
                </div>
              </div>

              {cartNotice && (
              <div className="mb-3 px-3 py-2 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg flex items-center gap-2">
                <Check size={16} className="text-green-600" />
                Đã thêm tour vào giỏ đơn hàng
              </div>
            )}

            <Button
              variant="outline"
              size="lg"
              onClick={handleAddToCart}
              className="w-full mb-3 border-[#FF6B35] text-[#FF6B35] hover:bg-orange-50"
              icon={<ShoppingCart size={18} />}
            >
              Thêm vào giỏ
            </Button>
            <Button
              onClick={handleBookNow}
              className="w-full py-3 bg-gradient-to-r from-[#FF6B35] to-[#FF9F1C] hover:from-[#FF6B35] hover:to-[#FF6B35] text-white font-bold rounded-xl shadow-lg"
              icon={<ArrowRight size={18} />}
            >
              Đặt tour ngay
            </Button>
            <p className="text-xs text-center text-gray-500 mt-3">
              ✓ Giữ chỗ miễn phí · Thanh toán sau
            </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Gallery Modal */}
      {showGallery && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <button
            onClick={() => setShowGallery(false)}
            className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full"
          >
            <X size={20} />
          </button>
          <div className="max-w-4xl w-full">
            <img
              src={tour.images?.[selectedImage]}
              alt={tour.name}
              className="w-full max-h-[80vh] object-contain rounded-lg"
            />
            <div className="flex justify-center gap-2 mt-4">
              <button
                onClick={() => setSelectedImage(Math.max(0, selectedImage - 1))}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg"
              >
                <ChevronLeft size={20} />
              </button>
              <span className="px-4 py-2 text-white">{selectedImage + 1} / {tour.images?.length || 1}</span>
              <button
                onClick={() => setSelectedImage(Math.min((tour.images?.length || 1) - 1, selectedImage + 1))}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat với nhà cung cấp */}
      {provider && (
        <ChatModal
          isOpen={showChat}
          onClose={() => setShowChat(false)}
          provider={provider}
          serviceContext={{ publicId: tour.publicId || tour.id, name: tour.name }}
        />
      )}
      </div>
  );
}
