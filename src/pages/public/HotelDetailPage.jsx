import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin, Heart, Share2, Calendar, Users,
  Check, Wifi, Car, Coffee, Dumbbell, Waves,
  ChevronLeft, ChevronRight, Clock, Shield, Phone,
  Bed, ShoppingCart
} from 'lucide-react';
import { Button, RatingStars, Modal, Skeleton, HotelGallery, ProviderCard, ChatModal } from '../../components/common';
import HotelAvailabilityCalendar from '../../components/common/HotelAvailabilityCalendar';
import RichTextRenderer from '../../components/common/RichTextRenderer';
import { hotelService, providerService } from '../../services/api';
import { useDispatch, useSelector } from 'react-redux';
import { addFavorite, removeFavorite } from '../../store/slices/userSlice';

const AMENITY_ICONS = {
  wifi: { icon: Wifi, label: 'Wifi miễn phí' },
  parking: { icon: Car, label: 'Bãi đỗ xe' },
  restaurant: { icon: Coffee, label: 'Nhà hàng' },
  gym: { icon: Dumbbell, label: 'Phòng gym' },
  pool: { icon: Waves, label: 'Hồ bơi' },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

export default function HotelDetailPage() {
  const { type, id } = useParams();
  const [searchParams] = useSearchParams();
  const offeredRoomId = searchParams.get('roomId');
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { favorites } = useSelector((state) => state.user);
  const { isAuthenticated } = useSelector((state) => state.auth);

  const [hotel, setHotel] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [provider, setProvider] = useState(null);
  const [showChat, setShowChat] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showGallery, setShowGallery] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [cartNotice, setCartNotice] = useState(false);
  const [checkIn, setCheckIn] = useState(() => searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(() => searchParams.get('checkOut') || '');
  const [checkInTime, setCheckInTime] = useState('14:00');
  const [checkOutTime, setCheckOutTime] = useState('12:00');
  const [guests, setGuests] = useState(() => Math.max(1, Number(searchParams.get('guests') || 2) || 2));
  const [roomsCount, setRoomsCount] = useState(() => Math.max(1, Number(searchParams.get('rooms') || 1) || 1));
  const [stay, setStay] = useState(null);
  const roomId = selectedRoom?.id;
  const stayKey = [id, roomId, checkIn, checkOut].join('/');
  const currentStay = stay?.key === stayKey ? stay : null;

  useEffect(() => {
    if (!roomId || !checkIn || checkOut <= checkIn) return;
    let active = true;
    hotelService.getRoomAvailability(id, roomId, checkIn, checkOut).then((result) => {
      if (!active) return;
      setStay(result.success ? { key: stayKey, nights: result.data.days } : { key: stayKey, error: result.error });
    }).catch(() => { if (active) setStay({ key: stayKey, error: 'Không kiểm tra được lịch phòng' }); });
    return () => { active = false; };
  }, [id, roomId, checkIn, checkOut, stayKey]);

  const isFavorite = favorites.includes(id);

  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());

  const getServiceTypeLabel = () => {
    switch (type) {
      case 'villa': return 'Biệt thự';
      case 'apartment': return 'Căn hộ';
      case 'resort': return 'Khu nghỉ dưỡng';
      default: return 'Khách sạn';
    }
  };

  const loadHotelData = useCallback(async (isCurrent) => {
    setIsLoading(true);
    setSelectedRoom(null);
    setProvider(null);
    try {
      const [hotelRes, roomsRes, reviewsRes] = await Promise.all([
        hotelService.getHotelById(id),
        hotelService.getHotelRooms(id),
        hotelService.getHotelReviews(id),
      ]);

      if (!isCurrent()) return;
      if (hotelRes.success) setHotel(hotelRes.data);
      if (roomsRes.success) {
        setRooms(roomsRes.data);
        const offered = roomsRes.data.find((room) => String(room.id) === offeredRoomId);
        if (offered) setSelectedRoom(offered);
      }
      if (reviewsRes.success) setReviews(reviewsRes.data.reviews);

      if (hotelRes.success) {
        // Sau khi qua normalizeService(), backend trả `partner_public_id` đã được
        // đổi thành camelCase `partnerPublicId`; fallback sang `partnerId` (numeric)
        // chỉ để hiển thị — nhưng API /providers/{id} chỉ chấp nhận UUID public_id.
        const provRef = hotelRes.data?.partnerPublicId || hotelRes.data?.partnerId;
        if (provRef) {
          try {
            const provRes = await providerService.getProviderById(provRef);
            if (isCurrent() && provRes.success) setProvider(provRes.data);
          } catch (e) {
            console.error('Load provider error:', e);
          }
        }
      }
    } catch (error) {
      console.error('Error loading hotel:', error);
    }
    if (isCurrent()) setIsLoading(false);
  }, [id, offeredRoomId]);

  useEffect(() => {
    let active = true;
    loadHotelData(() => active);
    return () => { active = false; };
  }, [loadHotelData]);

  const handleFavorite = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (isFavorite) {
      dispatch(removeFavorite(id));
    } else {
      dispatch(addFavorite(id));
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const nights = checkIn && checkOut ? Math.max(0, (Date.parse(checkOut) - Date.parse(checkIn)) / 86400000) : 0;
  const baseCapacity = selectedRoom ? selectedRoom.maxGuests * roomsCount : 0;
  const extraGuests = selectedRoom && guests > baseCapacity ? guests - baseCapacity : 0;
  const stayBlocked = currentStay?.nights?.some((day) => day.remaining < roomsCount);
  const roomTotal = currentStay?.nights
    ? currentStay.nights.reduce((sum, day) => sum + (day.nightlyPrice ?? selectedRoom.price), 0) * roomsCount
    : selectedRoom && nights > 0 ? selectedRoom.price * nights * roomsCount : 0;
  const totalPrice = roomTotal;

  const handleBookNow = () => {
    if (stayBlocked || currentStay?.error) {
      alert(currentStay?.error || 'Không còn đủ phòng trong khoảng ngày đã chọn.');
      return;
    }
    if (!selectedRoom) {
      alert('Vui lòng chọn phòng');
      return;
    }
    if ((selectedRoom.available || 0) <= 0) {
      alert('Phòng này hiện đã hết phòng trống. Vui lòng chọn phòng khác.');
      return;
    }
    if (!checkIn || !checkOut) {
      alert('Vui lòng chọn ngày nhận/trả phòng');
      return;
    }
    if (nights < 1) {
      alert('Ngày trả phòng phải sau ngày nhận phòng');
      return;
    }
    if (guests > selectedRoom.maxGuests * roomsCount) {
      alert(`Phòng ${selectedRoom.type} chỉ chứa tối đa ${selectedRoom.maxGuests * roomsCount} khách`);
      return;
    }
    // Đặt đơn ngay → chuyển thẳng tới CheckoutPage (chọn voucher + thanh toán)
    navigate('/checkout', {
      state: {
        servicePublicId: id,
        serviceType: type,
        service: hotel,
        serviceName: hotel?.name,
        room: { ...selectedRoom, quantity: roomsCount },
        checkIn,
        checkOut,
        checkInTime,
        checkOutTime,
        nights,
        guests,
        totalPrice,
      },
    });
  };

  const handleAddToCart = () => {
    if (stayBlocked || currentStay?.error) {
      alert(currentStay?.error || 'Không còn đủ phòng trong khoảng ngày đã chọn.');
      return;
    }
    if (!selectedRoom) {
      alert('Vui lòng chọn phòng');
      return;
    }
    if ((selectedRoom.available || 0) <= 0) {
      alert('Phòng này hiện đã hết phòng trống. Vui lòng chọn phòng khác.');
      return;
    }
    if (!checkIn || !checkOut) {
      alert('Vui lòng chọn ngày nhận/trả phòng');
      return;
    }
    if (nights < 1) {
      alert('Ngày trả phòng phải sau ngày nhận phòng');
      return;
    }
    if (guests > selectedRoom.maxGuests * roomsCount) {
      alert(`Phòng ${selectedRoom.type} chỉ chứa tối đa ${selectedRoom.maxGuests * roomsCount} khách`);
      return;
    }
    try {
      const stored = JSON.parse(localStorage.getItem('bookingCart') || '[]');
      const orderId = `ORD-${Date.now()}`;
      const cartItem = {
        orderId,
        type: 'hotel',
        serviceId: id,
        serviceType: type,
        service: hotel,
        room: { ...selectedRoom, quantity: roomsCount },
        checkIn,
        checkOut,
        checkInTime,
        checkOutTime,
        nights,
        guests,
        totalPrice,
        roomTotal,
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
      <div className="container mx-auto px-4 py-8">
        <Skeleton variant="thumbnail" className="w-full h-96 mb-8" />
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton variant="title" />
            <Skeleton variant="text" />
            <Skeleton variant="text" />
          </div>
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Không tìm thấy dịch vụ</h2>
        <Button onClick={() => navigate('/')}>Quay về trang chủ</Button>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen pb-16">
      {/* Image Gallery */}
      <section className="bg-white">
        <div className="container mx-auto px-4 py-4">
          {hotel.images && hotel.images.length > 0 ? (
            <HotelGallery images={hotel.images} name={hotel.name} onOpen={() => setShowGallery(true)} />
          ) : (
            <div className="w-full h-96 bg-gray-200 rounded-2xl flex items-center justify-center text-gray-400">
              Chưa có ảnh
            </div>
          )}
        </div>
      </section>

      {/* Gallery Modal */}
      <Modal
        isOpen={showGallery}
        onClose={() => setShowGallery(false)}
        size="full"
        title={hotel.name}
      >
        {hotel.images && hotel.images.length > 0 ? (
          <div className="relative">
            <div className="relative bg-black rounded-xl overflow-hidden" style={{ minHeight: '60vh' }}>
              <img
                src={hotel.images[selectedImage]}
                alt={hotel.name}
                className="w-full max-h-[70vh] object-contain mx-auto"
              />
            </div>
            {hotel.images.length > 1 && (
              <>
                <button
                  onClick={() => setSelectedImage((prev) => (prev - 1 + hotel.images.length) % hotel.images.length)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-lg transition-all hover:scale-110"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  onClick={() => setSelectedImage((prev) => (prev + 1) % hotel.images.length)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-lg transition-all hover:scale-110"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
            <div className="text-center text-sm text-gray-500 mt-3">
              {selectedImage + 1} / {hotel.images.length}
            </div>
            <div className="flex justify-center gap-2 mt-4 flex-wrap">
              {hotel.images.map((img, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                    index === selectedImage ? 'border-[#0A68FF] scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`thumb ${index + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center text-gray-500 py-12">Chưa có ảnh</div>
        )}
      </Modal>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Header */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              <motion.div variants={itemVariants} className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 bg-[#E8F1FF] text-[#0A68FF] text-sm font-medium rounded-full">
                      {getServiceTypeLabel()}
                    </span>
                    {hotel.discount && (
                      <span className="px-3 py-1 bg-[#FF3B5C] text-white text-sm font-medium rounded-full">
                        Giảm {hotel.discount}%
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                    {hotel.name}
                  </h1>
                  <div className="flex items-center gap-4 text-gray-600">
                    <div className="flex items-center gap-1">
                      <MapPin size={16} />
                      <span>{hotel.location}</span>
                    </div>
                    <RatingStars rating={hotel.rating} />
                    <span className="text-gray-500">({hotel.reviewCount} đánh giá)</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={handleFavorite}>
                    <Heart className={isFavorite ? 'fill-red-500 text-red-500' : ''} size={20} />
                  </Button>
                  <Button variant="ghost">
                    <Share2 size={20} />
                  </Button>
                </div>
              </motion.div>

              <motion.div variants={itemVariants} className="mt-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-3">Mô tả</h2>
                <RichTextRenderer
                  className="text-gray-600 leading-relaxed prose prose-sm max-w-none"
                  html={hotel.description}
                />
              </motion.div>

              <motion.div variants={itemVariants} className="mt-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Tiện ích</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {hotel.amenities?.map((amenity) => {
                    const { icon: Icon, label } = AMENITY_ICONS[amenity] || {};
                    return Icon ? (
                      <div key={amenity} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                        <Icon size={24} className="text-[#0A68FF]" />
                        <span className="text-sm font-medium text-gray-700">{label}</span>
                      </div>
                    ) : null;
                  })}
                </div>
              </motion.div>

              {/* Provider mini card */}
              {provider && (
                <motion.div variants={itemVariants} className="mt-6">
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                    Cung cấp bởi
                  </h3>
                  <ProviderCard
                    provider={provider}
                    onMessageClick={() => setShowChat(true)}
                    serviceContext={hotel.name}
                  />
                </motion.div>
              )}
            </motion.div>

            {/* Rooms */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="bg-white rounded-2xl p-6 shadow-sm"
            >
              <motion.h2 variants={itemVariants} className="text-xl font-semibold text-gray-900 mb-6">
                Chọn phòng
              </motion.h2>
              <div className="space-y-4">
                {rooms.map((room) => {
                  const cardRoomTotal = nights > 0 ? (selectedRoom?.id === room.id ? roomTotal : room.price * nights * roomsCount) : null;
                  return (
                  <motion.div
                    key={room.id}
                    variants={itemVariants}
                    className={`p-4 border-2 rounded-xl transition-all ${
                      (room.available || 0) <= 0
                        ? 'opacity-50 cursor-not-allowed border-gray-200 bg-gray-50'
                        : `cursor-pointer ${selectedRoom?.id === room.id
                            ? 'border-[#0A68FF] bg-[#E8F1FF]'
                            : 'border-gray-200 hover:border-gray-300'}`
                    }`}
                    onClick={() => (room.available || 0) > 0 && setSelectedRoom(room)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-gray-900">{room.type}</h3>
                          {selectedRoom?.id === room.id && (
                            <span className="text-xs px-2 py-0.5 bg-[#0A68FF] text-white rounded-full font-medium">
                              ✓ Đã chọn
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-sm text-gray-500 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Users size={14} />
                            Tối đa {room.maxGuests} người
                          </span>
                          {room.beds && (
                            <span className="flex items-center gap-1">
                              <Bed size={14} />
                              {room.beds} {room.beds > 1 ? 'giường' : 'giường'} {room.bedType ? `· ${room.bedType}` : ''}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {room.amenities?.map((amenity) => (
                            <span key={amenity} className="text-xs text-gray-500 flex items-center gap-1">
                              <Check size={12} className="text-green-500" />
                              {amenity}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xl font-bold text-[#FF6B35]">
                          {formatPrice(room.price)}
                        </p>
                        <p className="text-sm text-gray-500">/đêm</p>
                        <p className={`text-xs mt-1 ${(room.available || 0) > 0 ? 'text-green-600' : 'text-red-600 font-semibold'}`}>
                          {(room.available || 0) > 0 ? `${room.available} phòng trống` : 'Hết phòng'}
                        </p>
                        {cardRoomTotal !== null && (
                          <div className="mt-2 pt-2 border-t border-gray-200">
                            <p className="text-sm font-semibold text-gray-900">
                              Tổng: {formatPrice(cardRoomTotal)}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                  );
                })}
              </div>
            </motion.div>

            {/* Reviews */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="bg-white rounded-2xl p-6 shadow-sm"
            >
              <motion.h2 variants={itemVariants} className="text-xl font-semibold text-gray-900 mb-6">
                Đánh giá từ khách hàng
              </motion.h2>
              <div className="space-y-6">
                {reviews.length > 0 ? reviews.map((review) => (
                  <div key={review.publicId || review.id} className="pb-6 border-b border-gray-100 last:border-0">
                    <div className="flex items-start gap-4">
                      <img
                        src={review.userAvatar || `https://i.pravatar.cc/100?img=${Number(String(review.userId || '').slice(-1)) || 1}`}
                        alt={review.userName || 'Khách hàng'}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold text-gray-900">{review.userName || 'Khách hàng'}</h4>
                          <span className="text-sm text-gray-500">
                            {new Date(review.date || review.createdAt).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                        <RatingStars rating={review.rating} size="sm" className="mt-1" />
                        <p className="mt-2 text-gray-600 whitespace-pre-wrap">{review.comment}</p>
                        {review.partnerReplyText && (
                          <div className="mt-3 bg-blue-50 border-l-4 border-blue-400 rounded-lg p-3">
                            <p className="text-xs font-bold text-blue-700 mb-1">
                              💬 Phản hồi từ đối tác
                              {review.partnerRepliedAt && (
                                <span className="text-xs font-normal text-gray-500 ml-2">
                                  {new Date(review.partnerRepliedAt).toLocaleDateString('vi-VN')}
                                </span>
                              )}
                            </p>
                            <p className="text-sm text-gray-700 whitespace-pre-wrap">
                              {review.partnerReplyText}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )) : (
                  <p className="text-gray-500 text-center py-8">Chưa có đánh giá nào</p>
                )}
              </div>
            </motion.div>
          </div>

          {/* Booking Sidebar */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-6 shadow-lg sticky top-24"
            >
              <div className="mb-6">
                {selectedRoom && nights > 0 && (
                  <div className="p-3 bg-gradient-to-br from-[#E8F1FF] to-white rounded-xl border border-blue-100">
                    <p className="text-xs text-gray-600 mb-1">Tổng thanh toán</p>
                    <p className="text-2xl font-bold text-[#0A68FF]">
                      {formatPrice(totalPrice)}
                    </p>
                    <div className="mt-2 space-y-1 text-xs text-gray-600">
                      <div className="flex justify-between">
                        <span>Phòng ({roomsCount}×{nights} đêm)</span>
                        <span>{formatPrice(roomTotal)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nhận phòng</label>
                    <input
                      type="date"
                      min={today}
                      value={checkIn}
                      onChange={(e) => {
                        setCheckIn(e.target.value);
                        if (checkOut && e.target.value >= checkOut) {
                          const next = new Date(e.target.value);
                          next.setDate(next.getDate() + 1);
                          setCheckOut(next.toISOString().split('T')[0]);
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Trả phòng</label>
                    <input
                      type="date"
                      min={checkIn || today}
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF] text-sm"
                    />
                  </div>
                </div>

                <HotelAvailabilityCalendar
                  serviceId={id}
                  roomId={selectedRoom?.id}
                  quantity={roomsCount}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  onChange={(nextCheckIn, nextCheckOut) => {
                    setCheckIn(nextCheckIn);
                    setCheckOut(nextCheckOut);
                  }}
                />

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Clock size={12} className="inline mr-1" />
                      Giờ nhận
                    </label>
                    <input
                      type="time"
                      value={checkInTime}
                      onChange={(e) => setCheckInTime(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Clock size={12} className="inline mr-1" />
                      Giờ trả
                    </label>
                    <input
                      type="time"
                      value={checkOutTime}
                      onChange={(e) => setCheckOutTime(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF] text-sm"
                    />
                  </div>
                </div>

                {nights > 0 && (
                  <div className="text-xs text-gray-600 bg-gray-50 px-3 py-2 rounded-lg flex items-center gap-2">
                    <Calendar size={14} className="text-[#0A68FF]" />
                    <span>
                      <strong className="text-gray-900">{nights}</strong> đêm · Nhận {checkInTime}, trả {checkOutTime}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Số phòng</label>
                    <select
                      value={roomsCount}
                      onChange={(e) => setRoomsCount(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF] text-sm"
                    >
                      {[1, 2, 3, 4, 5].map((num) => (
                        <option key={num} value={num}>{num} phòng</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Số khách</label>
                    <select
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF] text-sm"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                        <option key={num} value={num}>{num} khách</option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedRoom && baseCapacity > 0 && (
                  <div className={`text-xs px-3 py-2 rounded-lg border ${
                    extraGuests > 0
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'bg-blue-50 border-blue-100 text-blue-700'
                  }`}>
                    {extraGuests > 0 ? (
                      <>
                        Phòng chỉ chứa tối đa {baseCapacity} khách. Hãy tăng số phòng hoặc chọn loại phòng khác.
                      </>
                    ) : (
                      <>✓ Sức chứa tiêu chuẩn: {baseCapacity} khách ({selectedRoom.maxGuests} × {roomsCount} phòng)</>
                    )}
                  </div>
                )}

                {!selectedRoom && (
                  <div className="text-xs text-amber-600 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200">
                    ⓘ Vui lòng chọn phòng để xem tổng tiền
                  </div>
                )}
              </div>

              {cartNotice && (
                <div className="mb-3 px-3 py-2 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg flex items-center gap-2">
                  <Check size={16} className="text-green-600" />
                  Đã thêm vào giỏ đơn hàng
                </div>
              )}
              {(stayBlocked || currentStay?.error) && (
                <p role="alert" className="mb-3 text-sm text-red-700">
                  {currentStay?.error || 'Không còn đủ phòng trong khoảng ngày đã chọn.'}
                </p>
              )}

              <Button
                variant="outline"
                size="lg"
                className="w-full mb-3 border-[#FF6B35] text-[#FF6B35] hover:bg-orange-50"
                onClick={handleAddToCart}
                disabled={!selectedRoom || (selectedRoom?.available || 0) <= 0 || !checkIn || !checkOut || nights < 1 || extraGuests > 0 || Boolean(stayBlocked || currentStay?.error)}
                icon={<ShoppingCart size={18} />}
              >
                Thêm vào giỏ
              </Button>
              <Button
                className="w-full"
                size="lg"
                onClick={handleBookNow}
                disabled={!selectedRoom || (selectedRoom?.available || 0) <= 0 || !checkIn || !checkOut || nights < 1 || extraGuests > 0 || Boolean(stayBlocked || currentStay?.error)}
              >
                {selectedRoom && (selectedRoom.available || 0) <= 0
                  ? 'Phòng đã hết'
                  : selectedRoom && nights > 0
                    ? `Đặt phòng · ${formatPrice(totalPrice)}`
                    : 'Thanh toán ngay'}
              </Button>

              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock size={16} />
                  <span>Đặt phòng linh hoạt</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Shield size={16} />
                  <span>Miễn phí hủy trong 24h</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Phone size={16} />
                  <span>Hỗ trợ 24/7</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Chat với nhà cung cấp */}
      {provider && (
        <ChatModal
          isOpen={showChat}
          onClose={() => setShowChat(false)}
          provider={provider}
          serviceContext={{ publicId: hotel.publicId || hotel.id, name: hotel.name }}
        />
      )}
    </div>
  );
}
