import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useDispatch } from 'react-redux';
import {
  ShoppingCart, Trash2, Calendar, Users, MapPin, ArrowRight,
  Ticket, AlertCircle, CheckCircle2, ChevronRight, Bed, Building2, Compass, Loader2
} from 'lucide-react';
import { Button } from '../../components/common';
import { formatPrice } from '../../utils/format';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';
import { bookingService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';

export default function MyOrdersPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [cart, setCart] = useState([]);
  const [removingId, setRemovingId] = useState(null);
  const [checkoutId, setCheckoutId] = useState(null);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('bookingCart') || '[]');
      setCart(stored);
    } catch (err) {
      console.error('Failed to load cart:', err);
      setCart([]);
    }
  }, []);

  const handleRemove = (orderId) => {
    setRemovingId(orderId);
    setTimeout(() => {
      const updated = cart.filter((item) => item.orderId !== orderId);
      setCart(updated);
      localStorage.setItem('bookingCart', JSON.stringify(updated));
      window.dispatchEvent(new Event('bookingCartUpdated'));
      setRemovingId(null);
    }, 200);
  };

  // Navigate tới CheckoutPage để user có thể áp voucher / chọn phương thức thanh toán.
// CheckoutPage sẽ tạo order thật + điều hướng tiếp tới /payment/:orderPublicId.
  const handleCheckout = (item) => {
    // Ưu tiên publicId (UUID có dấu '-') để khớp với BE service lookup.
    const candidate = item.servicePublicId
      || item.serviceId
      || item.tour?.publicId
      || item.tour?.public_id
      || item.hotel?.publicId
      || item.activity?.publicId
      || item.transport?.publicId
      || (typeof item.tourId === 'string' && item.tourId.includes('-') ? item.tourId : null)
      || (typeof item.activityId === 'string' && item.activityId.includes('-') ? item.activityId : null)
      || (typeof item.transportId === 'string' && item.transportId.includes('-') ? item.transportId : null);

    if (!candidate) {
      dispatch(showToast({ type: 'error', message: 'Không tìm thấy mã dịch vụ trong giỏ' }));
      return;
    }

    // Chuẩn hoá payload cho CheckoutPage (state shape giống detail page).
    const checkoutState = {
      servicePublicId: candidate,
      numericServiceId: item.tourId || item.activityId || item.transportId || item.hotelId || null,
      serviceType: item.type || item.serviceType,
      service: item.service || item.hotel || item.tour || item.transport || item.activity,
      serviceName: item.serviceName || item.name,
      room: item.room,
      checkIn: item.checkIn,
      checkOut: item.checkOut,
      departDate: item.departDate || item.serviceDate || item.visitDate,
      adults: item.adults || item.adultCount,
      children: item.children || item.childCount,
      cabin: item.cabin || item.cabinClass,
      quantity: item.quantity || item.guests || item.adults || 1,
      adultPrice: item.adultPrice,
      childPrice: item.childPrice,
      totalPrice: item.totalPrice,
      voucherCode: item.voucherCode || null,
      fromCart: true,
      cartItemId: item.orderId,
    };

    // Truyền orderId của cart item qua query để CheckoutPage biết cần xoá cart item
    // sau khi user tạo order thật thành công.
    const params = new URLSearchParams();
    if (item.orderId) params.set('cartItemId', String(item.orderId));
    params.set('serviceId', candidate);
    navigate(`/checkout?${params.toString()}`, { state: checkoutState });
  };

  const handleClearAll = () => {
    if (window.confirm('Xóa tất cả đơn trong giỏ?')) {
      localStorage.removeItem('bookingCart');
      setCart([]);
      window.dispatchEvent(new Event('bookingCartUpdated'));
    }
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.totalPrice || 0), 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 max-w-4xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                <ShoppingCart size={20} className="text-[#FF6B35]" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Giỏ đơn hàng</h1>
                <p className="text-xs text-gray-500">
                  {cart.length} {cart.length === 1 ? 'đơn' : 'đơn'} đang chờ thanh toán
                </p>
              </div>
            </div>
            {cart.length > 0 && (
              <button
                onClick={handleClearAll}
                className="text-sm text-red-500 hover:text-red-700 font-medium"
              >
                Xóa tất cả
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 max-w-4xl">
        {cart.length === 0 ? (
          <EmptyCart />
        ) : (
          <>
            {/* Cart Items */}
            <div className="space-y-4 mb-6">
              {cart.map((item) => (
                <CartItem
                  key={item.orderId}
                  item={item}
                  onRemove={handleRemove}
                  onCheckout={handleCheckout}
                  isRemoving={removingId === item.orderId}
                  isCheckingOut={checkoutId === item.orderId}
                />
              ))}
            </div>

            {/* Summary */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-5 shadow-sm sticky bottom-4"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-gray-600">Tổng {cart.length} đơn</span>
                <span className="text-2xl font-bold text-[#FF6B35]">
                  {formatPrice(totalAmount)}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                Bạn có thể thanh toán từng đơn hoặc xóa khỏi giỏ
              </p>
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}

function CartItem({ item, onRemove, onCheckout, isRemoving, isCheckingOut }) {
  const isHotel = item.type === 'hotel';
  const isActivity = item.type === 'activity';
  const isTour = item.type === 'tour';

  if (isActivity && !item.activity) return null;
  if (isHotel && !item.service) return null;
  if (isTour && !item.tour) return null;

  const title = isActivity
    ? item.activity.name
    : isTour
    ? item.tour.name
    : item.service?.name || 'Dịch vụ';
  const subtitle = isActivity
    ? item.activity.location
    : isTour
    ? item.tour.location
    : item.service?.location;
  const imageUrl = isActivity
    ? item.activity.images?.[0]
    : isTour
    ? item.tour.images?.[0]
    : item.service?.images?.[0];
  const detailLink = isActivity
    ? `/service/activity/${item.activity.id}`
    : isTour
    ? `/service/tour/${item.tourId}`
    : `/service/hotel/${item.serviceId}`;

  const detailMeta = [];
  if (isHotel && item.checkIn && item.checkOut) {
    detailMeta.push({
      icon: Calendar,
      text: `${item.checkIn} → ${item.checkOut}`,
    });
    if (item.nights) detailMeta.push({ icon: Bed, text: `${item.nights} đêm` });
    if (item.guests) {
      detailMeta.push({ icon: Users, text: `${item.guests} khách` });
    }
    if (item.room?.type) {
      detailMeta.push({ icon: Building2, text: item.room.type });
    }
  }
  if (isTour) {
    if (item.departDate) {
      detailMeta.push({ icon: Calendar, text: `Khởi hành: ${item.departDate}` });
    }
    detailMeta.push({
      icon: Users,
      text: `${item.adults} NL${item.children > 0 ? `, ${item.children} TE` : ''}`,
    });
    if (item.tour?.duration) {
      detailMeta.push({ icon: Compass, text: item.tour.duration });
    }
  }
  if (isActivity) {
    if (item.visitDate) {
      detailMeta.push({ icon: Calendar, text: item.visitDate });
    }
    detailMeta.push({
      icon: Users,
      text: `${item.adultCount} NL, ${item.childCount} TE`,
    });
    if (item.activity?.categoryName) {
      detailMeta.push({ icon: Ticket, text: item.activity.categoryName });
    }
  }

  const fallbackImg = CLOUDINARY_PLACEHOLDER_URL;

  return (
    <motion.div
      layout
      animate={isRemoving ? { opacity: 0, x: 100 } : { opacity: 1, x: 0 }}
      className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100"
    >
      <div className="flex gap-4 p-4">
        {/* Image */}
        <Link
          to={detailLink}
          className="flex-shrink-0 w-24 h-24 rounded-xl overflow-hidden bg-gray-100"
        >
          <img
            src={imageUrl}
            alt={title}
            className="w-full h-full object-cover"
            onError={(e) => { e.currentTarget.src = fallbackImg; }}
          />
        </Link>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <span className="inline-block px-2 py-0.5 text-[10px] font-bold rounded-full mb-1 bg-orange-100 text-orange-700">
                {isHotel ? 'KHÁCH SẠN' : isTour ? 'TOUR' : 'HOẠT ĐỘNG'}
              </span>
              <Link
                to={detailLink}
                className="block font-bold text-gray-900 line-clamp-2 hover:text-[#FF6B35] text-sm"
              >
                {title}
              </Link>
            </div>
            <button
              onClick={() => onRemove(item.orderId)}
              className="flex-shrink-0 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              title="Xóa"
            >
              <Trash2 size={16} />
            </button>
          </div>

          {subtitle && (
            <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
              <MapPin size={11} className="text-[#FF6B35]" />
              <span className="line-clamp-1">{subtitle}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs text-gray-600">
            {detailMeta.map((m, idx) => {
              const Icon = m.icon;
              return (
                <span key={idx} className="flex items-center gap-1">
                  <Icon size={11} />
                  {m.text}
                </span>
              );
            })}
          </div>

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
            <span className="text-base font-bold text-[#FF6B35]">
              {formatPrice(item.totalPrice)}
            </span>
            <Button
              onClick={() => onCheckout(item)}
              disabled={isCheckingOut}
              size="sm"
              className="bg-[#FF6B35] hover:bg-[#E85A2A]"
              icon={isCheckingOut ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
            >
              {isCheckingOut ? 'Đang tạo đơn...' : 'Thanh toán'}
            </Button>
          </div>
        </div>
      </div>

      {/* Status bar */}
      <div className="px-4 py-2 bg-orange-50 border-t border-orange-100 flex items-center gap-2">
        <AlertCircle size={12} className="text-orange-600" />
        <span className="text-xs text-orange-700">
          Đơn tạm — chưa thanh toán. Mã: {item.orderId.slice(-8)}
        </span>
      </div>
    </motion.div>
  );
}

function EmptyCart() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center py-20"
    >
      <div className="w-24 h-24 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <ShoppingCart size={48} className="text-gray-300" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        Giỏ đơn hàng trống
      </h3>
      <p className="text-gray-500 text-sm mb-6 max-w-sm mx-auto">
        Bạn chưa có đơn nào đang chờ thanh toán. Hãy khám phá và thêm vé vào giỏ nhé!
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#FF6B35] to-[#FF9F1C] text-white font-semibold rounded-xl hover:shadow-lg transition-shadow"
      >
        Khám phá hoạt động
        <ChevronRight size={18} />
      </Link>
    </motion.div>
  );
}
