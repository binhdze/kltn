import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Plane, Train as TrainIcon, Bus as BusIcon, Clock, Users,
  Check, ArrowRight, ArrowLeft, Shield, Phone, Calendar,
  Wifi, Tv, Armchair, ShoppingCart, Sparkles, X, Info,
  AlertCircle, Utensils, Coffee
} from 'lucide-react';
import { Button, ProviderCard, ChatModal } from '../../components/common';
import { flightService, trainService, busService, providerService } from '../../services/api';
import { bookingService } from '../../services/bookingService';
import { useSelector } from 'react-redux';
import { formatPrice } from '../../utils/format';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';
import RichTextRenderer from '../../components/common/RichTextRenderer';
import ContentImage from '../../components/common/ContentImage';
import PhotoCredit from '../../components/common/PhotoCredit';

const TYPE_CONFIG = {
  flight: {
    label: 'Vé máy bay',
    icon: Plane,
    color: 'blue',
    serviceName: 'Hãng hàng không',
    imageHero: CLOUDINARY_PLACEHOLDER_URL,
    gradient: 'from-blue-600 via-blue-500 to-indigo-600',
    // Map Tailwind classes tĩnh (vì Tailwind không nhận class động)
    text: 'text-blue-600',
    bg: 'bg-blue-600',
    border: 'border-blue-600',
    ring: 'ring-blue-100',
    gradientBtn: 'bg-gradient-to-r from-blue-600 to-blue-500',
    gradientBtnHover: 'hover:from-blue-700 hover:to-blue-600',
    bgLight: 'bg-blue-50',
    borderLight: 'border-blue-100',
    textLight: 'text-blue-600',
    bgLightSoft: 'bg-blue-50/40',
    borderLightSoft: 'border-blue-100',
    textMuted: 'text-blue-700',
  },
  train: {
    label: 'Vé tàu',
    icon: TrainIcon,
    color: 'green',
    serviceName: 'Đoàn tàu',
    imageHero: CLOUDINARY_PLACEHOLDER_URL,
    gradient: 'from-green-600 via-emerald-500 to-teal-600',
    text: 'text-green-600',
    bg: 'bg-green-600',
    border: 'border-green-600',
    ring: 'ring-green-100',
    gradientBtn: 'bg-gradient-to-r from-green-600 to-green-500',
    gradientBtnHover: 'hover:from-green-700 hover:to-green-600',
    bgLight: 'bg-green-50',
    borderLight: 'border-green-100',
    textLight: 'text-green-600',
    bgLightSoft: 'bg-green-50/40',
    borderLightSoft: 'border-green-100',
    textMuted: 'text-green-700',
  },
  bus: {
    label: 'Vé xe khách',
    icon: BusIcon,
    color: 'orange',
    serviceName: 'Nhà xe',
    imageHero: CLOUDINARY_PLACEHOLDER_URL,
    gradient: 'from-orange-600 via-amber-500 to-yellow-500',
    text: 'text-orange-600',
    bg: 'bg-orange-600',
    border: 'border-orange-600',
    ring: 'ring-orange-100',
    gradientBtn: 'bg-gradient-to-r from-orange-600 to-orange-500',
    gradientBtnHover: 'hover:from-orange-700 hover:to-orange-600',
    bgLight: 'bg-orange-50',
    borderLight: 'border-orange-100',
    textLight: 'text-orange-600',
    bgLightSoft: 'bg-orange-50/40',
    borderLightSoft: 'border-orange-100',
    textMuted: 'text-orange-700',
  },
};

const AMENITY_ICONS = {
  wifi: { icon: Wifi, label: 'Wifi miễn phí' },
  meals: { icon: Utensils, label: 'Bữa ăn' },
  entertainment: { icon: Tv, label: 'Giải trí' },
  ac: { icon: Info, label: 'Điều hòa' },
  lounge: { icon: Coffee, label: 'Phòng chờ VIP' },
  blanket: { icon: Info, label: 'Chăn' },
  water: { icon: Info, label: 'Nước uống' },
};

export default function TransportDetailPage({ transportType }) {
  const { id } = useParams();
  const type = transportType;
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);

  const [transport, setTransport] = useState(null);
  const [provider, setProvider] = useState(null);
  const [showChat, setShowChat] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showGallery, setShowGallery] = useState(false);
  const [departDate, setDepartDate] = useState('');
  const [adultCount, setAdultCount] = useState(1);
  const [childCount, setChildCount] = useState(0);
  const [selectedCabin, setSelectedCabin] = useState('');
  const [fareOptions, setFareOptions] = useState([]);
  const [fareError, setFareError] = useState('');
  const [cartNotice, setCartNotice] = useState(false);

  const config = TYPE_CONFIG[type] || TYPE_CONFIG.flight;
  const hasFareOptions = type === 'flight' || type === 'train';
  const Icon = config.icon;

  useEffect(() => {
    loadTransport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, type]);

  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

  const loadTransport = async () => {
    setIsLoading(true);
    setFareOptions([]);
    setFareError('');
    try {
      let res;
      if (type === 'flight') res = await flightService.getFlightById(id);
      else if (type === 'train') res = await trainService.getTrainById(id);
      else if (type === 'bus') res = await busService.getBusById(id);
      else res = { success: false, error: 'Unknown transport type' };

      if (res.success) {
        setTransport(res.data);
        // Cabin/carriage default
        if (hasFareOptions) {
          try {
            const fares = await bookingService.transportFares(id, type);
            if (!Array.isArray(fares) || !fares.length) throw new Error('Không có hạng vé khả dụng');
            setFareOptions(fares);
            setSelectedCabin(fares[0].cabinClass);
          } catch (error) {
            setSelectedCabin('');
            setFareError(error?.normalized?.message || 'Không tải được giá các hạng vé.');
          }
        } else if (type === 'bus') {
          setSelectedCabin(res.data.categoryExtra === 'airport' ? 'Xe đưa đón' : res.data.busType || 'Ghế ngồi');
        }
      }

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
    } catch (e) {
      console.error('Load transport error:', e);
    }
    setIsLoading(false);
  };

  const selectedFare = fareOptions.find((fare) => fare.cabinClass === selectedCabin);
  const adultPrice = hasFareOptions ? (selectedFare?.adultPrice ?? 0) : (transport?.price ?? 0);
  const childPrice = hasFareOptions ? (selectedFare?.childPrice ?? 0) : Math.round(adultPrice * 0.75);
  const fareUnavailable = hasFareOptions && !selectedFare;
  const originalAdultPrice = !fareUnavailable && adultPrice === transport?.price
    && transport.originalPrice > adultPrice ? transport.originalPrice : null;
  const totalQuantity = adultCount + childCount;
  const adultTotal = adultPrice * adultCount;
  const childTotal = childCount * childPrice;
  const totalPrice = adultTotal + childTotal;

  const discountPercent = originalAdultPrice
    ? Math.round(((originalAdultPrice - adultPrice) / originalAdultPrice) * 100)
    : 0;

  const validateBooking = () => {
    if (fareUnavailable) return false;
    if (!isAuthenticated) {
      navigate('/login');
      return false;
    }
    if (!departDate) {
      alert(`Vui lòng chọn ngày ${type === 'flight' ? 'bay' : type === 'train' ? 'khởi hành' : 'xuất phát'}`);
      return false;
    }
    if (totalQuantity === 0) {
      alert('Vui lòng chọn ít nhất 1 hành khách');
      return false;
    }
    return true;
  };

  const handleBookNow = () => {
    if (!validateBooking()) return;
    // Đặt vé ngay → chuyển thẳng tới CheckoutPage (chọn voucher + thanh toán)
    const guests = adultCount + childCount;
    navigate('/checkout', {
      state: {
        servicePublicId: id,
        serviceType: type, // flight / train / bus
        service: transport,
        serviceName: transport?.name,
        quantity: guests,
        adults: adultCount,
        children: childCount,
        serviceDate: departDate,
        cabin: selectedCabin,
        adultPrice,
        totalPrice,
        adultTotal,
        childTotal,
        childPrice,
      },
    });
  };

  const handleAddToCart = () => {
    if (fareUnavailable) return;
    if (!departDate) {
      alert(`Vui lòng chọn ngày ${type === 'flight' ? 'bay' : 'khởi hành'}`);
      return;
    }
    if (totalQuantity === 0) {
      alert('Vui lòng chọn ít nhất 1 hành khách');
      return;
    }
    try {
      const stored = JSON.parse(localStorage.getItem('bookingCart') || '[]');
      const orderId = `ORD-${Date.now()}`;
      const cartItem = {
        orderId,
        type,
        serviceType: type,
        transportId: transport.id,
        servicePublicId: transport.publicId || transport.public_id || id,
        transport,
        adultCount,
        childCount,
        departDate,
        cabin: selectedCabin,
        adultPrice,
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

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-10">
        <div className="animate-pulse">
          <div className="h-8 w-2/3 bg-gray-200 rounded mb-4" />
          <div className="h-96 bg-gray-200 rounded-2xl mb-6" />
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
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

  if (!transport) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <Icon size={64} className="mx-auto text-gray-300 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Không tìm thấy {config.label.toLowerCase()}</h2>
        <p className="text-gray-500 mb-6">{config.label} bạn tìm không tồn tại hoặc đã hết vé.</p>
        <Link to={`/search?type=${type}`}>
          <Button>Xem {config.label.toLowerCase()} khác</Button>
        </Link>
      </div>
    );
  }

  const isAirportTransfer = type === 'bus' && transport.categoryExtra === 'airport';
  const tripNumber = isAirportTransfer ? null : transport.flightNumber || transport.trainNumber || transport.busNumber;
  const transportName = isAirportTransfer
    ? transport.name
    : transport.airline || transport.operator || transport.trainName || transport.busName || transport.name;

  return (
    <div className="bg-gradient-to-b from-gray-50 to-white min-h-screen pb-16">
      {/* Hero */}
      <section className="relative h-72 md:h-80 overflow-hidden">
        <ContentImage
          src={transport.images?.[0]}
          fallback={config.imageHero}
          alt={transportName}
          className="w-full h-full object-cover"
        />
        <div className={`absolute inset-0 bg-gradient-to-r ${config.gradient} opacity-80`} />
        <div className="absolute inset-0 flex items-center">
          <div className="container mx-auto px-4">
            <Link to={`/search?type=${type}`} className="inline-flex items-center gap-1 text-white/90 hover:text-white text-sm mb-3">
              <ArrowLeft size={16} />
              Quay lại danh sách
            </Link>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-white/20 backdrop-blur text-white text-xs font-bold rounded-full">
                <Icon size={14} />
                {isAirportTransfer ? 'Xe đưa đón sân bay' : config.label}
              </span>
              {discountPercent > 0 && (
                <span className="px-3 py-1 bg-red-500 text-white text-xs font-bold rounded-full">
                  Giảm {discountPercent}%
                </span>
              )}
              {tripNumber && (
                <span className="px-3 py-1 bg-white/20 backdrop-blur text-white text-xs font-semibold rounded-full">
                  {tripNumber}
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-4xl font-bold text-white mt-3">
              {transportName}
            </h1>
            <p className="text-white/90 mt-2 text-sm md:text-base">
              {transport.originCity} → {transport.destinationCity}
            </p>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-8">
        <PhotoCredit src={transport.images?.[0]} linked className="mb-3" />
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main */}
          <div className="lg:col-span-2 space-y-6">
            {/* Trip info card */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
            >
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Icon size={20} className={config.text} />
                Thông tin chuyến
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="text-center md:text-left">
                  <p className="text-2xl md:text-3xl font-bold text-gray-900">{transport.departureTime || (isAirportTransfer ? 'Giờ đón theo xác nhận' : 'Chưa có giờ đi')}</p>
                  <p className="text-sm text-gray-600 mt-1 font-medium">{transport.originCity}</p>
                  <p className="text-xs text-gray-500">{!isAirportTransfer && (transport.originAirport || transport.originStation)}</p>
                </div>
                <div className="text-center px-2">
                  <p className="text-xs text-gray-500 mb-1">{transport.duration}</p>
                  <div className="flex items-center justify-center gap-2">
                    <div className={`h-1 flex-1 bg-gradient-to-r ${config.color === 'blue' ? 'from-blue-400 to-blue-600' : config.color === 'green' ? 'from-green-400 to-green-600' : 'from-orange-400 to-orange-600'} rounded-full`} />
                    <Icon size={20} className={config.text} />
                    <div className={`h-1 flex-1 bg-gradient-to-r ${config.color === 'blue' ? 'from-blue-600 to-blue-400' : config.color === 'green' ? 'from-green-600 to-green-400' : 'from-orange-600 to-orange-400'} rounded-full`} />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {type === 'flight' ? 'Bay thẳng' : type === 'train' ? 'Tàu hỏa' : 'Xe khách'}
                  </p>
                </div>
                <div className="text-center md:text-right">
                  <p className="text-2xl md:text-3xl font-bold text-gray-900">{transport.arrivalTime || (isAirportTransfer ? 'Giờ đến tùy lộ trình' : 'Chưa có giờ đến')}</p>
                  <p className="text-sm text-gray-600 mt-1 font-medium">{transport.destinationCity}</p>
                  <p className="text-xs text-gray-500">{!isAirportTransfer && (transport.destinationAirport || transport.destinationStation)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-6 border-t border-gray-100">
                {tripNumber && (
                  <div className="text-center">
                    <p className="text-xs text-gray-500">Mã chuyến</p>
                    <p className="font-bold text-gray-900">{tripNumber}</p>
                  </div>
                )}
                {type === 'flight' && transport.aircraft && (
                  <div className="text-center">
                    <p className="text-xs text-gray-500">Loại tàu bay</p>
                    <p className="font-bold text-gray-900">{transport.aircraft}</p>
                  </div>
                )}
                {type === 'train' && transport.carriageTypes?.length > 0 && (
                  <div className="text-center col-span-2">
                    <p className="text-xs text-gray-500">Loại toa</p>
                    <p className="font-bold text-gray-900 text-xs">{transport.carriageTypes.join(', ')}</p>
                  </div>
                )}
                {type === 'bus' && !isAirportTransfer && transport.busType && (
                  <div className="text-center col-span-2">
                    <p className="text-xs text-gray-500">Loại xe</p>
                    <p className="font-bold text-gray-900">{transport.busType}</p>
                  </div>
                )}
                {transport.baggage && (
                  <div className="text-center col-span-2">
                    <p className="text-xs text-gray-500">Hành lý</p>
                    <p className="font-bold text-gray-900 text-xs">{transport.baggage}</p>
                  </div>
                )}
                <div className="text-center">
                  <p className="text-xs text-gray-500">Ghế trống</p>
                  <p className="font-bold text-green-600">{transport.seatsAvailable}</p>
                </div>
              </div>
            </motion.div>

            {/* Description */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
            >
              <h2 className="text-lg font-bold text-gray-900 mb-3">Giới thiệu</h2>
              <RichTextRenderer
                className="text-gray-700 leading-relaxed prose prose-sm max-w-none"
                html={transport.description}
              />
            </motion.div>

            {/* Amenities */}
            {transport.amenities && transport.amenities.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
              >
                <h2 className="text-lg font-bold text-gray-900 mb-4">Tiện ích</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {transport.amenities.map((amenity) => {
                    const { icon: IconComp, label } = AMENITY_ICONS[amenity] || {};
                    return IconComp ? (
                      <div key={amenity} className={`flex items-center gap-3 p-3 bg-gradient-to-br ${config.bgLight} to-white rounded-xl border ${config.borderLight}`}>
                        <div className={`w-10 h-10 flex items-center justify-center ${config.bgLight} rounded-lg shrink-0`}>
                          <IconComp size={18} className={config.textLight} />
                        </div>
                        <span className="text-sm font-medium text-gray-700">{label}</span>
                      </div>
                    ) : null;
                  })}
                </div>
              </motion.div>
            )}

            {/* Cabin/Carriage selector */}
            {(type === 'train' || type === 'flight' || type === 'bus') && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
              >
                <h2 className="text-lg font-bold text-gray-900 mb-4">
                  Chọn {type === 'flight' ? 'hạng vé' : type === 'train' ? 'loại toa' : 'loại xe'}
                </h2>
                <div className="space-y-2">
                  {(hasFareOptions
                    ? fareOptions.map((fare) => fare.cabinClass)
                    : [isAirportTransfer ? 'Xe đưa đón' : transport.busType || 'Ghế ngồi']
                  ).map((cabin) => {
                    const fare = fareOptions.find((option) => option.cabinClass === cabin);
                    const cabinLabel = fare?.label || cabin;
                    return (
                      <button
                        key={cabin}
                        onClick={() => setSelectedCabin(cabin)}
                        className={`w-full p-4 rounded-xl border-2 transition-all flex items-center justify-between ${
                          selectedCabin === cabin
                            ? `${config.border} ${config.bgLight}`
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            selectedCabin === cabin ? `${config.bg} text-white` : 'bg-gray-100 text-gray-600'
                          }`}>
                            {selectedCabin === cabin ? <Check size={20} /> : <Armchair size={20} />}
                          </div>
                          <div className="text-left">
                            <p className="font-semibold text-gray-900">{cabinLabel}</p>
                            {type === 'flight' && cabin === 'business' && (
                              <p className="text-xs text-gray-500">Hạng thương gia với ghế ngồi rộng</p>
                            )}
                            {type === 'flight' && cabin === 'economy' && (
                              <p className="text-xs text-gray-500">Hạng phổ thông tiêu chuẩn</p>
                            )}
                          </div>
                        </div>
                        {fare && (
                          <span className="text-sm font-bold text-orange-600">
                            {formatPrice(fare.adultPrice)}/vé
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {fareError && <p role="alert" className="text-sm text-red-700">{fareError}{' '}
                    <button type="button" className="underline" onClick={loadTransport}>Thử lại</button>
                  </p>}
                </div>
              </motion.div>
            )}

            {/* Trust badges */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { icon: Shield, label: 'Thanh toán an toàn', sub: 'Đa dạng phương thức' },
                { icon: Phone, label: 'Hỗ trợ 24/7', sub: 'Tư vấn miễn phí' },
                { icon: Check, label: 'Xác nhận tức thì', sub: 'Qua email/SMS' },
                { icon: Sparkles, label: 'Giá tốt nhất', sub: 'Đảm bảo hoàn tiền' },
              ].map((item, i) => (
                <div key={i} className="p-3 bg-white rounded-xl border border-gray-100 text-center">
                  <item.icon size={22} className={`mx-auto ${config.text} mb-1.5`} />
                  <p className="text-xs font-semibold text-gray-900">{item.label}</p>
                  <p className="text-[10px] text-gray-500">{item.sub}</p>
                </div>
              ))}
            </div>

            {/* Provider */}
            {provider && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  {config.label} được cung cấp bởi
                </h3>
                <ProviderCard
                  provider={provider}
                  onMessageClick={() => setShowChat(true)}
                  serviceContext={{
                    publicId: transport.publicId || transport.id,
                    name: transport.airline || transport.operator || transport.trainName || transport.name,
                  }}
                />
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-2xl shadow-lg border border-gray-100 sticky top-24"
            >
              <div className="p-6">
                <div className="flex items-baseline gap-2 mb-1">
                  {originalAdultPrice && (
                    <span className="text-sm text-gray-400 line-through">
                      {formatPrice(originalAdultPrice)}
                    </span>
                  )}
                  <span data-testid="transport-adult-fare" className={`text-3xl font-bold ${config.text}`}>
                    {fareUnavailable ? 'Chưa có giá' : formatPrice(adultPrice)}
                  </span>
                  {!fareUnavailable && <span className="text-sm text-gray-500">/người lớn</span>}
                </div>
                <p className="text-xs text-gray-500 mb-6">Giá đã bao gồm thuế & phí sân bay (nếu có)</p>

                {/* Date picker */}
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Ngày {type === 'flight' ? 'bay' : type === 'train' ? 'khởi hành' : 'xuất phát'}
                  </label>
                  <div className="relative">
                    <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="date"
                      min={today}
                      value={departDate}
                      onChange={(e) => setDepartDate(e.target.value)}
                      className={`w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:${config.border} focus:ring-2 focus:${config.ring}`}
                    />
                  </div>
                </div>

                {/* Passengers */}
                <div className="mb-4 space-y-2">
                  <div className={`flex items-center justify-between p-3 ${config.bgLightSoft} border ${config.borderLightSoft} rounded-xl`}>
                    <div className="flex-1 min-w-0 pr-3">
                      <div className="flex items-center gap-1.5">
                        <Users size={14} className={config.textLight} />
                        <span className="text-sm font-semibold text-gray-900">Người lớn</span>
                      </div>
                      <p data-testid="transport-adult-unit-price" className="text-xs text-gray-500 mt-0.5">{fareUnavailable ? '—' : formatPrice(adultPrice)} / khách</p>
                    </div>
                    <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white">
                      <button
                        onClick={() => setAdultCount(Math.max(1, adultCount - 1))}
                        disabled={adultCount <= 1}
                        className="w-9 h-9 flex items-center justify-center text-lg font-bold text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        −
                      </button>
                      <span className="w-10 text-center font-bold text-base">{adultCount}</span>
                      <button
                        onClick={() => setAdultCount(adultCount + 1)}
                        disabled={totalQuantity >= transport.seatsAvailable}
                        className={`w-9 h-9 flex items-center justify-center text-lg font-bold ${config.text} hover:${config.bgLight} disabled:opacity-40 disabled:cursor-not-allowed`}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-amber-50/40 border border-amber-100 rounded-xl">
                    <div className="flex-1 min-w-0 pr-3">
                      <div className="flex items-center gap-1.5">
                        <Users size={14} className="text-amber-600" />
                        <span className="text-sm font-semibold text-gray-900">Trẻ em</span>
                        <span className="text-[10px] px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded-full font-medium">-25%</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{fareUnavailable ? '—' : formatPrice(childPrice)} / khách</p>
                    </div>
                    <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white">
                      <button
                        onClick={() => setChildCount(Math.max(0, childCount - 1))}
                        disabled={childCount <= 0}
                        className="w-9 h-9 flex items-center justify-center text-lg font-bold text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        −
                      </button>
                      <span className="w-10 text-center font-bold text-base">{childCount}</span>
                      <button
                        onClick={() => setChildCount(childCount + 1)}
                        disabled={totalQuantity >= transport.seatsAvailable}
                        className="w-9 h-9 flex items-center justify-center text-lg font-bold text-amber-600 hover:bg-amber-50"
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
                  <div className="flex justify-between items-baseline pt-2 border-t border-gray-100">
                    <span className="text-sm font-semibold text-gray-900">
                      Tổng cộng {totalQuantity > 0 && <span className="text-xs text-gray-500 font-normal">({totalQuantity} khách)</span>}
                    </span>
                    <span className={`text-2xl font-bold ${config.text}`}>{formatPrice(totalPrice)}</span>
                  </div>
                </div>

                {cartNotice && (
                  <div className="mb-3 px-3 py-2 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg flex items-center gap-2">
                    <Check size={16} className="text-green-600" />
                    Đã thêm vào giỏ đơn hàng
                  </div>
                )}

                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleAddToCart}
                  disabled={totalQuantity === 0 || fareUnavailable}
                  className={`w-full mb-3 ${config.border} ${config.text} hover:${config.bgLight} disabled:opacity-50`}
                  icon={<ShoppingCart size={18} />}
                >
                  Thêm vào giỏ
                </Button>
                <Button
                  onClick={handleBookNow}
                  disabled={totalQuantity === 0 || fareUnavailable}
                  className={`w-full py-3 ${config.gradientBtn} ${config.gradientBtnHover} text-white font-bold rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none`}
                  icon={<ArrowRight size={18} />}
                >
                  Đặt vé ngay
                </Button>
                <p className="text-xs text-center text-gray-500 mt-3">
                  ✓ Xác nhận tức thì · Vé điện tử qua email
                </p>

                {/* Notes */}
                <div className="mt-6 pt-6 border-t border-gray-100">
                  <div className="flex items-start gap-2 text-xs text-gray-600">
                    <AlertCircle size={14} className="text-orange-500 mt-0.5 shrink-0" />
                    <span>Mang theo giấy tờ tùy thân hợp lệ (CMND/CCCD/Hộ chiếu) khi {type === 'flight' ? 'bay' : 'lên xe'}.</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Gallery */}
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
              src={transport.images?.[selectedImage]}
              alt="Gallery"
              className="w-full max-h-[80vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}

      {/* Chat */}
      {provider && (
        <ChatModal
          isOpen={showChat}
          onClose={() => setShowChat(false)}
          provider={provider}
          serviceContext={{
            publicId: transport.publicId || transport.id,
            name: transport.airline || transport.operator || transport.trainName || transport.name,
          }}
        />
      )}
    </div>
  );
}
