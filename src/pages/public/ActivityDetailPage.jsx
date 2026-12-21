import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin, Star, Heart, Share2, Calendar, Users, Clock,
  Check, ArrowRight, ArrowLeft, Shield, Phone, Compass,
  Sparkles, Medal, Bus, Ticket as TicketIcon, Camera,
  ChevronLeft, ChevronRight, X, ThumbsUp, MessageCircle,
  Plane, TreePine, Sun, Waves, Mountain, Eye, Building2,
  HelpCircle, MapPinned, Car, Wifi, Coffee, Hotel, Package,
  ChevronDown, ChevronUp, Sparkle, CircleDot, Baby as BabyIcon,
  ShoppingCart
} from 'lucide-react';
import { Button, ProviderCard, ChatModal } from '../../components/common';
import { activityService, providerService } from '../../services/api';
import { reviewService } from '../../services/reviewService';
import { useSelector } from 'react-redux';
import { formatPrice } from '../../utils/format';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';
import RichTextRenderer from '../../components/common/RichTextRenderer';

const MOCK_TAGS = ['Check-in nhanh', 'Điện tử', 'Có hóa đơn', 'Hủy miễn phí trong 24h'];

// Nội dung mở rộng theo category
const ACTIVITY_CONTENT = {
  'theme-park': {
    highlights: [
      { icon: Sparkles, title: 'Hơn 100 trò chơi', desc: 'Từ cảm giác nhẹ đến cực đại, phù hợp mọi lứa tuổi' },
      { icon: Camera, title: '100+ góc check-in', desc: 'View đẹp, ánh sáng lung linh cho bộ ảnh hoàn hảo' },
      { icon: Users, title: 'Phù hợp gia đình', desc: 'Khu vực riêng cho trẻ em, người lớn đi cùng' },
      { icon: Coffee, title: 'Ẩm thực đa dạng', desc: '20+ nhà hàng, quầy đồ ăn nhanh, cà phê' },
      { icon: TicketIcon, title: 'Show diễn đặc sắc', desc: 'Nhiều show theo khung giờ trong ngày' },
      { icon: Shield, title: 'An toàn tuyệt đối', desc: 'Thiết bị chuẩn quốc tế, nhân viên giám sát 24/7' },
    ],
    schedule: [
      { time: '08:30', title: 'Mở cửa đón khách', desc: 'Check-in & nhận vòng tay RFID' },
      { time: '09:00', title: 'Bắt đầu trải nghiệm', desc: 'Các trò chơi, khu vực mở cửa' },
      { time: '12:00', title: 'Nghỉ trưa & ăn uống', desc: 'Khu nhà hàng chính phục vụ buffet & set menu' },
      { time: '14:00', title: 'Show diễn trưa', desc: 'Biểu diễn nhạc nước, ca múa đặc sắc' },
      { time: '17:00', title: 'Hoàng hôn trên cáp treo', desc: 'Ngắm toàn cảnh từ trên cao' },
      { time: '20:00', title: 'Đóng cửa', desc: 'Kết thúc ngày trải nghiệm' },
    ],
    includes: ['Vòng tay điện tử thông minh', 'Bảo hiểm du khách toàn diện', 'Wifi miễn phí toàn khu', 'Bản đồ & hướng dẫn viên', 'Show diễn đặc sắc miễn phí', 'Hỗ trợ y tế 24/7'],
    notIncludes: ['Đưa đón từ khách sạn', 'Ăn uống trong công viên', 'Trò chơi trả phí riêng (nếu có)'],
    faq: [
      { q: 'Có cần đặt vé trước không?', a: 'Nên đặt trước ít nhất 24h để đảm bảo có vé, đặc biệt vào cuối tuần và lễ Tết. Vé điện tử sẽ được gửi qua email ngay sau khi thanh toán.' },
      { q: 'Trẻ em cao bao nhiêu thì miễn phí?', a: 'Trẻ em dưới 1m miễn phí (đi kèm người lớn). Trẻ từ 1m - 1.4m mua vé trẻ em, từ 1.4m trở lên tính vé người lớn.' },
      { q: 'Có được mang đồ ăn từ ngoài vào không?', a: 'Để đảm bảo vệ sinh an toàn thực phẩm, khu vực không nhận đồ ăn từ bên ngoài. Bạn có thể dùng bữa tại các nhà hàng trong công viên.' },
      { q: 'Thời gian mở cửa thế nào?', a: 'Mở cửa từ 08:30 đến 20:00 tất cả các ngày trong tuần. Riêng các ngày lễ Tết có thể điều chỉnh, vui lòng kiểm tra lịch cụ thể.' },
    ],
  },
  'water-sport': {
    highlights: [
      { icon: Waves, title: 'Hướng dẫn chuyên nghiệp', desc: 'HDV có chứng chỉ quốc tế, hỗ trợ tận tình' },
      { icon: Shield, title: 'An toàn tuyệt đối', desc: 'Thiết bị chuyên dụng, đội cứu hộ túc trực' },
      { icon: Camera, title: 'Có nhiếp ảnh gia', desc: 'Lưu lại khoảnh khắc dưới nước đẹp nhất' },
      { icon: Coffee, title: 'Ăn nhẹ miễn phí', desc: 'Trái cây, nước uống sau khi kết thúc' },
      { icon: Users, title: 'Nhóm nhỏ', desc: 'Tối đa 10 khách/HDV để đảm bảo chất lượng' },
      { icon: Plane, title: 'Thiết bị cao cấp', desc: 'Mới, được bảo dưỡng định kỳ' },
    ],
    schedule: [
      { time: '07:30', title: 'Tập trung tại bãi biển', desc: 'Brief an toàn, phát thiết bị' },
      { time: '08:00', title: 'Khởi động & học kỹ năng', desc: 'Làm quen với thiết bị dưới nước' },
      { time: '08:30', title: 'Bắt đầu trải nghiệm', desc: 'Khám phá đại dương, san hô' },
      { time: '11:00', title: 'Nghỉ giữa giờ', desc: 'Ăn nhẹ, tắm tráng' },
      { time: '11:30', title: 'Tiếp tục hoạt động', desc: 'Phần 2 với nội dung mới' },
      { time: '13:00', title: 'Kết thúc', desc: 'Trả thiết bị, nhận ảnh kỷ niệm' },
    ],
    includes: ['HDV chuyên nghiệp suốt tour', 'Thiết bị lặn, kayak cao cấp', 'Bảo hiểm thể thao dưới nước', 'Ăn nhẹ & nước uống', 'Ảnh kỷ niệm qua Google Drive', 'Khăn tắm'],
    notIncludes: ['Đưa đón từ khách sạn', 'Bữa chính trưa', 'Chi phí cá nhân'],
    faq: [
      { q: 'Cần biết bơi không?', a: 'Không bắt buộc. Với các hoạt động như kayak, bạn sẽ được mặc áo phao. Lặn biển cần biết bơi cơ bản và có HDV kèm sát.' },
      { q: 'Mang theo gì?', a: 'Đồ bơi, khăn tắm, kem chống nắng, đồ thay. Có tủ locker miễn phí tại điểm tập trung.' },
      { q: 'Có an toàn không?', a: 'Tuyệt đối an toàn. Đội ngũ cứu hộ chuyên nghiệp túc trực, thiết bị đạt chuẩn quốc tế, có bảo hiểm cho mọi khách.' },
      { q: 'Thời tiết xấu thì sao?', a: 'Nếu thời tiết không thuận lợi, tour sẽ hoãn hoặc hoàn tiền 100%. Bạn sẽ được thông báo trước ít nhất 3 giờ.' },
    ],
  },
  'show': {
    highlights: [
      { icon: Sparkles, title: 'Show diễn hoành tráng', desc: 'Quy mô 200+ diễn viên chuyên nghiệp' },
      { icon: Camera, title: 'Nhiều góc chụp đẹp', desc: 'Đạo cụ, ánh sáng tạo nên bối cảnh tuyệt vời' },
      { icon: Coffee, title: 'Dịch vụ VIP', desc: 'Phòng chờ, nước uống, đồ ăn nhẹ' },
      { icon: Users, title: 'Khán giả giới hạn', desc: 'Số lượng vé giới hạn để đảm bảo trải nghiệm' },
      { icon: Eye, title: 'Đa ngôn ngữ', desc: 'Có tai nghe phiên dịch Anh - Việt - Trung' },
      { icon: Shield, title: 'An ninh 24/7', desc: 'Camera, nhân viên bảo vệ toàn khu vực' },
    ],
    schedule: [
      { time: '18:30', title: 'Mở cửa đón khách', desc: 'Check-in, nhận vé & đồ uống miễn phí' },
      { time: '19:00', title: 'Di chuyển vào khu vực xem', desc: 'Hướng dẫn chỗ ngồi' },
      { time: '19:30', title: 'Bắt đầu show diễn', desc: 'Hoành tráng 90 phút' },
      { time: '21:00', title: 'Kết thúc show', desc: 'Chụp ảnh với diễn viên (nếu có)' },
      { time: '21:30', title: 'Khu ẩm thực mở cửa', desc: 'Dùng bữa tối (tự túc)' },
      { time: '22:30', title: 'Đóng cửa', desc: 'Kết thúc dịch vụ' },
    ],
    includes: ['Vé xem show hạng Standard', 'Nước uống welcome drink', 'Tai nghe phiên dịch (nếu cần)', 'Bãi đỗ xe miễn phí', 'Check-in nhanh qua QR code'],
    notIncludes: ['Đưa đón từ khách sạn', 'Đồ ăn nhẹ & bữa chính', 'Nâng hạng ghế VIP (có thể mua thêm)'],
    faq: [
      { q: 'Show diễn ngôn ngữ gì?', a: 'Show diễn kết hợp nghệ thuật truyền thống và hiện đại, phù hợp mọi quốc tịch. Có tai nghe phiên dịch Anh - Việt - Trung miễn phí.' },
      { q: 'Có phù hợp với trẻ em không?', a: 'Phù hợp với trẻ từ 5 tuổi trở lên. Trẻ dưới 5 tuổi được miễn phí (ngồi cùng ghế với người lớn).' },
      { q: 'Đến muộn có vào được không?', a: 'Show diễn yêu cầu đúng giờ. Nếu đến muộn, bạn sẽ được hướng dẫn vào khu vực chờ và xem từ phần tiếp theo (không hoàn tiền).' },
      { q: 'Có chụp ảnh được không?', a: 'Được phép chụp ảnh không flash trong suốt show. Quay video phải tắt flash và không gây ảnh hưởng người xung quanh.' },
    ],
  },
};

export default function ActivityDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);

  const [activity, setActivity] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [provider, setProvider] = useState(null);
  const [showChat, setShowChat] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showGallery, setShowGallery] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [visitDate, setVisitDate] = useState('');
  const [adultCount, setAdultCount] = useState(1);
  const [childCount, setChildCount] = useState(0);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [cartNotice, setCartNotice] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);

  useEffect(() => {
    loadActivity();
  }, [id]);

  const loadActivity = async () => {
    setIsLoading(true);
    try {
      const res = await activityService.getActivityById(id);
      if (res.success) setActivity(res.data);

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
      console.error('Error loading activity:', error);
    }
    setIsLoading(false);
  };

  const discountPercent = activity?.originalPrice > activity?.price
    ? Math.round(((activity.originalPrice - activity.price) / activity.originalPrice) * 100)
    : 0;

  const CHILD_PRICE_RATIO = 0.7;
  const childPrice = activity ? Math.round(activity.price * CHILD_PRICE_RATIO) : 0;
  const totalQuantity = adultCount + childCount;
  const adultTotal = activity ? activity.price * adultCount : 0;
  const childTotal = childCount * childPrice;
  const totalPrice = adultTotal + childTotal;

  const handleBookNow = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setShowBookingModal(true);
  };

  const handleAddToCart = () => {
    if (totalQuantity === 0) {
      alert('Vui lòng chọn ít nhất 1 vé');
      return;
    }
    try {
      const stored = JSON.parse(localStorage.getItem('bookingCart') || '[]');
      const orderId = `ORD-${Date.now()}`;
      const cartItem = {
        orderId,
        type: 'activity',
        servicePublicId: activity.id || activity.publicId,
        activityId: activity.id,
        activity,
        serviceName: activity.name,
        adultCount,
        childCount,
        visitDate,
        totalPrice,
        adultTotal,
        childTotal,
        childPrice,
        addedAt: new Date().toISOString(),
      };
      stored.push(cartItem);
      localStorage.setItem('bookingCart', JSON.stringify(stored));
      window.dispatchEvent(new Event('bookingCartUpdated'));
      setCartNotice(true);
      setTimeout(() => setCartNotice(false), 2000);
    } catch (err) {
      console.error('Failed to save to cart:', err);
    }
  };

  // Thanh toán ngay → chuyển thẳng tới CheckoutPage (chọn voucher + thanh toán)
  const handleCheckoutNow = () => {
    setShowBookingModal(false);
    navigate('/checkout', {
      state: {
        servicePublicId: activity.id || activity.publicId,
        serviceType: 'activity',
        service: activity,
        serviceName: activity.name,
        quantity: totalQuantity,
        adults: adultCount,
        children: childCount,
        serviceDate: visitDate,
        totalPrice,
        adultTotal,
        childTotal,
        childPrice,
      },
    });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-10">
        <div className="animate-pulse">
          <div className="h-8 w-2/3 bg-gray-200 rounded mb-4" />
          <div className="h-96 bg-gray-200 rounded-2xl mb-6" />
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <TicketIcon size={64} className="mx-auto text-gray-300 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Không tìm thấy hoạt động</h2>
        <p className="text-gray-500 mb-6">Hoạt động bạn tìm không tồn tại hoặc đã hết vé.</p>
        <Link to="/search?type=activity">
          <Button>Xem hoạt động khác</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-b from-orange-50/30 to-white min-h-screen">
      {/* Breadcrumb */}
      <div className="container mx-auto px-4 pt-6">
        <Link to="/search?type=activity" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-[#FF6B35] transition">
          <ArrowLeft size={16} />
          Quay lại danh sách hoạt động
        </Link>
      </div>

      {/* Hero gallery */}
      <section className="container mx-auto px-4 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 h-[420px]">
          <div className="md:col-span-2 md:row-span-2 relative rounded-2xl overflow-hidden cursor-pointer group bg-gray-100">
            <img
              src={activity.images?.[selectedImage] || activity.images?.[0]}
              alt={activity.name}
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
          {(activity.images?.slice(0, 4) || []).map((img, i) => (
            <div
              key={i}
              onClick={() => setSelectedImage(i)}
              className={`relative rounded-2xl overflow-hidden cursor-pointer group ${selectedImage === i ? 'ring-2 ring-[#FF6B35]' : ''}`}
            >
              <img
                src={img}
                alt={`${activity.name} ${i + 1}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Title section */}
      <section className="container mx-auto px-4 mt-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-[#FF6B35] to-[#FF9F1C] text-white text-xs font-bold rounded-full shadow-md">
                <Sparkles size={12} />
                Hoạt động nổi bật
              </span>
              <span className="px-3 py-1 bg-orange-50 text-orange-700 text-xs font-semibold rounded-full border border-orange-200">
                {activity.categoryName}
              </span>
              {discountPercent > 0 && (
                <span className="px-3 py-1 bg-red-50 text-red-600 text-xs font-bold rounded-full border border-red-200">
                  Giảm {discountPercent}%
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-4xl font-bold text-gray-900">{activity.name}</h1>
            <div className="flex items-center gap-4 mt-3 flex-wrap text-sm">
              <div className="flex items-center gap-1 text-gray-600">
                <MapPin size={16} className="text-[#FF6B35]" />
                {activity.location}
              </div>
              <div className="flex items-center gap-1">
                <Star size={16} className="fill-yellow-400 text-yellow-400" />
                <span className="font-semibold text-gray-900">{activity.rating}</span>
                <span className="text-gray-500">({activity.reviewCount} đánh giá)</span>
              </div>
              <div className="flex items-center gap-1 text-gray-600">
                <Clock size={16} className="text-[#FF6B35]" />
                {activity.duration}
              </div>
            </div>
            {activity.tags && (
              <div className="flex flex-wrap gap-2 mt-3">
                {activity.tags.map((tag, i) => (
                  <span key={i} className="text-xs px-2.5 py-1 bg-orange-50 text-orange-700 rounded-full border border-orange-100">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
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

      {/* Main + Sidebar */}
      <section className="container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {/* Tabs */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex border-b border-gray-100 overflow-x-auto">
              {[
                { key: 'overview', label: 'Giới thiệu', icon: Compass },
                { key: 'schedule', label: 'Lịch trình', icon: Calendar },
                { key: 'info', label: 'Thông tin vé', icon: TicketIcon },
                { key: 'reviews', label: 'Đánh giá', icon: MessageCircle },
                { key: 'faq', label: 'Hỏi đáp', icon: HelpCircle },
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
                  <h3 className="text-lg font-bold text-gray-900 mb-3">Mô tả hoạt động</h3>
                  <RichTextRenderer
                    className="text-gray-700 leading-relaxed mb-6 prose prose-sm max-w-none"
                    html={activity.description}
                  />

                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Sparkles size={18} className="text-[#FF6B35]" />
                    Trải nghiệm nổi bật
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                    {(ACTIVITY_CONTENT[activity.category]?.highlights || ACTIVITY_CONTENT['theme-park'].highlights).map((item, i) => (
                      <div key={i} className="flex items-start gap-3 p-4 bg-gradient-to-br from-orange-50/50 to-white rounded-xl border border-orange-100/50 hover:border-orange-200 hover:shadow-sm transition">
                        <div className="w-10 h-10 flex items-center justify-center bg-gradient-to-br from-[#FF6B35] to-[#FF9F1C] rounded-lg shadow-sm shrink-0">
                          <item.icon size={20} className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 text-sm">{item.title}</p>
                          <p className="text-xs text-gray-600 mt-0.5">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Why choose us */}
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Medal size={18} className="text-[#FF6B35]" />
                    Vì sao chọn dịch vụ của chúng tôi?
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { icon: Shield, label: 'Hoàn tiền', sub: 'nếu hết vé' },
                      { icon: TicketIcon, label: 'Vé điện tử', sub: 'gửi trong 5 phút' },
                      { icon: Phone, label: 'Hỗ trợ 24/7', sub: 'tiếng Việt/Anh' },
                      { icon: Camera, label: 'Ảnh HD', sub: 'từ khách đã đi' },
                    ].map((item, i) => (
                      <div key={i} className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 text-center">
                        <item.icon size={20} className="mx-auto text-blue-600 mb-1.5" />
                        <p className="text-sm font-semibold text-gray-900">{item.label}</p>
                        <p className="text-xs text-gray-500">{item.sub}</p>
                      </div>
                    ))}
                  </div>

                  {/* Provider mini card */}
                  {provider && (
                    <div className="mt-6 pt-6 border-t border-gray-200">
                      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                        Hoạt động được cung cấp bởi
                      </h3>
                      <ProviderCard
                        provider={provider}
                        onMessageClick={() => setShowChat(true)}
                        serviceContext={activity.name}
                      />
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'schedule' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <h3 className="text-lg font-bold text-gray-900 mb-1">Lịch trình gợi ý</h3>
                  <p className="text-sm text-gray-500 mb-6">Lịch trình có thể thay đổi tùy theo điều kiện thực tế</p>

                  <div className="relative">
                    {/* Vertical line */}
                    <div className="absolute left-[19px] top-2 bottom-2 w-0.5 bg-gradient-to-b from-[#FF6B35] via-orange-200 to-orange-100" />

                    <div className="space-y-4">
                      {(ACTIVITY_CONTENT[activity.category]?.schedule || ACTIVITY_CONTENT['theme-park'].schedule).map((item, i) => (
                        <div key={i} className="flex gap-4 items-start relative">
                          <div className="w-10 h-10 flex items-center justify-center bg-gradient-to-br from-[#FF6B35] to-[#FF9F1C] text-white rounded-full shrink-0 shadow-md z-10 relative">
                            <span className="text-xs font-bold">{item.time}</span>
                          </div>
                          <div className="flex-1 bg-white border border-gray-100 rounded-xl p-4 hover:shadow-md transition">
                            <div className="flex items-center gap-2 mb-1">
                              <CircleDot size={14} className="text-[#FF6B35]" />
                              <h4 className="font-bold text-gray-900">{item.title}</h4>
                            </div>
                            <p className="text-sm text-gray-600">{item.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'info' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Thông tin & Quy định</h3>

                  <div className="space-y-4">
                    <div className="p-5 bg-gradient-to-br from-blue-50 to-white rounded-xl border border-blue-100">
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <div className="w-7 h-7 flex items-center justify-center bg-blue-100 rounded-lg">
                          <Check size={16} className="text-blue-600" />
                        </div>
                        Bao gồm trong vé
                      </h4>
                      <ul className="space-y-2 text-sm text-gray-700">
                        {(ACTIVITY_CONTENT[activity.category]?.includes || ACTIVITY_CONTENT['theme-park'].includes).map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check size={14} className="text-green-600 mt-0.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-5 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-100">
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <div className="w-7 h-7 flex items-center justify-center bg-gray-200 rounded-lg">
                          <X size={16} className="text-gray-500" />
                        </div>
                        Không bao gồm
                      </h4>
                      <ul className="space-y-2 text-sm text-gray-600">
                        {(ACTIVITY_CONTENT[activity.category]?.notIncludes || ACTIVITY_CONTENT['theme-park'].notIncludes).map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <X size={14} className="text-gray-400 mt-0.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-5 bg-gradient-to-br from-yellow-50 to-white rounded-xl border border-yellow-100">
                      <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <div className="w-7 h-7 flex items-center justify-center bg-yellow-100 rounded-lg">
                          <HelpCircle size={16} className="text-yellow-600" />
                        </div>
                        Quy định quan trọng
                      </h4>
                      <ul className="space-y-2 text-sm text-gray-700">
                        <li className="flex items-start gap-2"><CircleDot size={14} className="text-yellow-600 mt-1 shrink-0" />Mang theo CMND/CCCD để xác minh danh tính</li>
                        <li className="flex items-start gap-2"><CircleDot size={14} className="text-yellow-600 mt-1 shrink-0" />Trẻ em dưới 1m miễn phí (đi kèm người lớn)</li>
                        <li className="flex items-start gap-2"><CircleDot size={14} className="text-yellow-600 mt-1 shrink-0" />Xuất trình voucher điện tử tại quầy check-in</li>
                        <li className="flex items-start gap-2"><CircleDot size={14} className="text-yellow-600 mt-1 shrink-0" />Không hoàn tiền sau khi đã sử dụng dịch vụ</li>
                        <li className="flex items-start gap-2"><CircleDot size={14} className="text-yellow-600 mt-1 shrink-0" />Giá vé có thể thay đổi theo mùa và ngày lễ</li>
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'faq' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <h3 className="text-lg font-bold text-gray-900 mb-1">Câu hỏi thường gặp</h3>
                  <p className="text-sm text-gray-500 mb-6">Giải đáp những thắc mắc phổ biến nhất</p>

                  <div className="space-y-3">
                    {(ACTIVITY_CONTENT[activity.category]?.faq || ACTIVITY_CONTENT['theme-park'].faq).map((item, i) => (
                      <div key={i} className="border border-gray-200 rounded-xl overflow-hidden hover:border-orange-200 transition">
                        <button
                          onClick={() => setOpenFaq(openFaq === i ? null : i)}
                          className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-orange-50/30 transition"
                        >
                          <div className="flex items-start gap-3 flex-1">
                            <div className="w-7 h-7 flex items-center justify-center bg-orange-100 text-[#FF6B35] rounded-full shrink-0 text-xs font-bold">
                              {i + 1}
                            </div>
                            <span className="font-semibold text-gray-900 text-sm">{item.q}</span>
                          </div>
                          {openFaq === i ? <ChevronUp size={18} className="text-[#FF6B35] shrink-0" /> : <ChevronDown size={18} className="text-gray-400 shrink-0" />}
                        </button>
                        {openFaq === i && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="px-4 pb-4 pl-14 text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-3"
                          >
                            {item.a}
                          </motion.div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 p-4 bg-gradient-to-r from-orange-50 to-yellow-50 rounded-xl border border-orange-100">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 flex items-center justify-center bg-white rounded-full shrink-0">
                        <Phone size={18} className="text-[#FF6B35]" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">Vẫn còn thắc mắc?</p>
                        <p className="text-xs text-gray-600 mt-0.5">Liên hệ hotline <strong className="text-[#FF6B35]">1900 6868</strong> hoặc chat trực tiếp với chúng tôi.</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'reviews' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="flex items-center gap-6 mb-6 p-4 bg-gradient-to-br from-yellow-50 to-white rounded-xl border border-yellow-100">
                    <div className="text-center">
                      <p className="text-4xl font-bold text-gray-900">{activity.rating}</p>
                      <div className="flex justify-center mt-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} size={14} className={s <= Math.round(activity.rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{activity.reviewCount} đánh giá</p>
                    </div>
                    <div className="flex-1 space-y-1">
                      {[5, 4, 3, 2, 1].map((star) => {
                        const pct = star === 5 ? 78 : star === 4 ? 16 : star === 3 ? 4 : 1;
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
              { icon: TicketIcon, label: 'Vé điện tử', sub: 'gửi qua email/SMS' },
              { icon: Shield, label: 'Đảm bảo giá', sub: 'rẻ nhất thị trường' },
              { icon: Check, label: 'Xác nhận tức thì', sub: 'trong vài phút' },
              { icon: Phone, label: 'Hỗ trợ 24/7', sub: 'tư vấn miễn phí' },
            ].map((item, i) => (
              <div key={i} className="p-4 bg-white rounded-xl border border-gray-100 text-center">
                <item.icon size={24} className="mx-auto text-[#FF6B35] mb-2" />
                <p className="text-sm font-semibold text-gray-900">{item.label}</p>
                <p className="text-xs text-gray-500">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-2xl shadow-lg border border-orange-100 sticky top-24"
          >
            <div className="p-6">
              <div className="flex items-baseline gap-2 mb-1">
                {activity.originalPrice > activity.price && (
                  <span className="text-sm text-gray-400 line-through">
                    {formatPrice(activity.originalPrice)}
                  </span>
                )}
                <span className="text-3xl font-bold text-[#FF6B35]">
                  {formatPrice(activity.price)}
                </span>
                <span className="text-sm text-gray-500">/vé</span>
              </div>
              <p className="text-xs text-gray-500 mb-6">Giá đã bao gồm VAT & phí dịch vụ</p>

              {/* Date picker */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Ngày sử dụng</label>
                <div className="relative">
                  <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#FF6B35] focus:ring-2 focus:ring-orange-100"
                  />
                </div>
              </div>

              {/* Quantity: Adult & Child */}
              <div className="mb-4 space-y-2">
                {/* Adult */}
                <div className="flex items-center justify-between p-3 bg-orange-50/40 border border-orange-100 rounded-xl">
                  <div className="flex-1 min-w-0 pr-3">
                    <div className="flex items-center gap-1.5">
                      <Users size={14} className="text-[#FF6B35]" />
                      <span className="text-sm font-semibold text-gray-900">Người lớn</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{formatPrice(activity.price)} / vé</p>
                  </div>
                  <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white">
                    <button
                      onClick={() => setAdultCount(Math.max(1, adultCount - 1))}
                      disabled={adultCount <= 1}
                      className="w-9 h-9 flex items-center justify-center text-lg font-bold text-gray-600 hover:bg-orange-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      −
                    </button>
                    <span className="w-10 text-center font-bold text-base">{adultCount}</span>
                    <button
                      onClick={() => setAdultCount(adultCount + 1)}
                      className="w-9 h-9 flex items-center justify-center text-lg font-bold text-[#FF6B35] hover:bg-orange-50 transition"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Child */}
                <div className="flex items-center justify-between p-3 bg-blue-50/40 border border-blue-100 rounded-xl">
                  <div className="flex-1 min-w-0 pr-3">
                    <div className="flex items-center gap-1.5">
                      <BabyIcon size={14} className="text-blue-600" />
                      <span className="text-sm font-semibold text-gray-900">Trẻ em</span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium">-30%</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{formatPrice(childPrice)} / vé</p>
                  </div>
                  <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white">
                    <button
                      onClick={() => setChildCount(Math.max(0, childCount - 1))}
                      disabled={childCount <= 0}
                      className="w-9 h-9 flex items-center justify-center text-lg font-bold text-gray-600 hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      −
                    </button>
                    <span className="w-10 text-center font-bold text-base">{childCount}</span>
                    <button
                      onClick={() => setChildCount(childCount + 1)}
                      className="w-9 h-9 flex items-center justify-center text-lg font-bold text-blue-600 hover:bg-blue-50 transition"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Total */}
              <div className="space-y-2 py-4 border-t border-gray-100">
                {adultCount > 0 && (
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{adultCount} × Người lớn</span>
                    <span>{formatPrice(adultTotal)}</span>
                  </div>
                )}
                {childCount > 0 && (
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>{childCount} × Trẻ em</span>
                    <span>{formatPrice(childTotal)}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline pt-2">
                  <span className="text-sm font-semibold text-gray-900">
                    Tổng cộng {totalQuantity > 0 && <span className="text-xs text-gray-500 font-normal">({totalQuantity} vé)</span>}
                  </span>
                  <span className="text-2xl font-bold text-[#FF6B35]">{formatPrice(totalPrice)}</span>
                </div>
              </div>

              <Button
                variant="outline"
                size="lg"
                onClick={handleAddToCart}
                disabled={totalQuantity === 0}
                className="w-full mb-3 border-[#FF6B35] text-[#FF6B35] hover:bg-orange-50 disabled:opacity-50"
                icon={<ShoppingCart size={18} />}
              >
                Thêm vào giỏ
              </Button>
              <Button
                onClick={handleBookNow}
                disabled={totalQuantity === 0}
                className="w-full py-3 bg-gradient-to-r from-[#FF6B35] to-[#FF9F1C] hover:from-[#FF6B35] hover:to-[#FF6B35] text-white font-bold rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                icon={<ArrowRight size={18} />}
              >
                Đặt vé ngay
              </Button>
              <p className="text-xs text-center text-gray-500 mt-3">
                ✓ Xác nhận tức thì · Vé điện tử qua email
              </p>

              {/* Tags */}
              <div className="mt-6 pt-6 border-t border-gray-100 space-y-2">
                {MOCK_TAGS.map((tag, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-gray-600">
                    <Check size={14} className="text-green-600" />
                    {tag}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Gallery modal */}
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
              src={activity.images?.[selectedImage]}
              alt={activity.name}
              className="w-full max-h-[80vh] object-contain rounded-lg"
            />
            <div className="flex justify-center gap-2 mt-4">
              <button
                onClick={() => setSelectedImage(Math.max(0, selectedImage - 1))}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg"
              >
                <ChevronLeft size={20} />
              </button>
              <span className="px-4 py-2 text-white">{selectedImage + 1} / {activity.images?.length || 1}</span>
              <button
                onClick={() => setSelectedImage(Math.min((activity.images?.length || 1) - 1, selectedImage + 1))}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking modal */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl max-w-md w-full p-6"
          >
            <div className="text-center">
              <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Check size={32} className="text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Xác nhận đặt vé</h3>
              <p className="text-gray-600 mb-4">
                Đặt {adultCount + childCount} vé <strong>{activity.name}</strong>{visitDate && ` cho ngày ${visitDate}`}.
                {adultCount > 0 && childCount > 0 && (
                  <span className="block text-sm text-gray-500 mt-1">
                    ({adultCount} người lớn, {childCount} trẻ em)
                  </span>
                )}
              </p>
              <p className="text-2xl font-bold text-[#FF6B35] mb-6">{formatPrice(totalPrice)}</p>

              {cartNotice && (
                <div className="mb-4 px-3 py-2 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg">
                  ✓ Đã thêm vào giỏ đơn hàng
                </div>
              )}

              <div className="flex flex-col gap-3">
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setShowBookingModal(false)} className="flex-1">Hủy</Button>
                  <Button
                    variant="outline"
                    onClick={handleAddToCart}
                    className="flex-1 border-[#FF6B35] text-[#FF6B35] hover:bg-orange-50"
                    icon={<ShoppingCart size={16} />}
                  >
                    Thêm giỏ
                  </Button>
                </div>
                <Button
                  onClick={handleCheckoutNow}
                  className="w-full bg-[#FF6B35] hover:bg-[#E85A2A]"
                >
                  Thanh toán ngay
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Chat với nhà cung cấp */}
      {provider && (
        <ChatModal
          isOpen={showChat}
          onClose={() => setShowChat(false)}
          provider={provider}
          serviceContext={activity.name}
        />
      )}
    </div>
  );
}
