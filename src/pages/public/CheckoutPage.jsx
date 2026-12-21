import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  QrCode, Wallet, Building2, Tag, AlertCircle,
  Loader2, ArrowLeft, CreditCard, X, User, Mail, Phone, CheckCircle, ChevronDown, MapPin
} from 'lucide-react';
import { Button } from '../../components/common';
import { bookingService, voucherService, userService, publicService, hotelService } from '../../services/api';
import { useDispatch, useSelector } from 'react-redux';
import { setPaymentMethod } from '../../store/slices/bookingSlice';
import { cabinClassLabel } from '../../utils/orderDisplay';

const PAYMENT_METHODS = [
  { id: 'qr', name: 'Quét mã QR', icon: QrCode, description: 'Quét mã QR bằng ứng dụng ngân hàng hoặc ví điện tử' },
  { id: 'momo', name: 'Ví MoMo', icon: Wallet, description: 'Thanh toán qua ví MoMo' },
  { id: 'banking', name: 'Chuyển khoản ngân hàng', icon: Building2, description: 'Chuyển khoản thủ công qua ngân hàng' },
  { id: 'vnpay', name: 'VNPay', icon: CreditCard, description: 'Thanh toán bảo mật qua cổng VNPay' },
];

const mapVoucherError = (code) => {
  const map = {
    VOUCHER_NOT_FOUND: 'Mã giảm giá không tồn tại.',
    VOUCHER_INACTIVE: 'Mã giảm giá không còn hoạt động.',
    NOT_STARTED: 'Mã giảm giá chưa đến thời gian áp dụng.',
    EXPIRED: 'Mã giảm giá đã hết hạn.',
    USAGE_LIMIT_REACHED: 'Mã giảm giá đã hết lượt sử dụng.',
    USER_LIMIT_REACHED: 'Bạn đã sử dụng mã giảm giá này tối đa số lần cho phép.',
    MIN_ORDER_NOT_MET: 'Đơn hàng chưa đạt giá trị tối thiểu để áp dụng mã.',
  };
  return map[code] || 'Mã giảm giá không hợp lệ hoặc đã hết hạn.';
};

const fmtVND = (n) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
    .format(Number(n) || 0);

/**
 * Unified CheckoutPage — flow hoàn chỉnh:
 *   1. Nhận bookingData từ navigate state (truyền từ Hotel/Tour/Activity/Transport DetailPage)
 *   2. Gọi POST /checkout/preview (BE tính lại giá + validate voucher)
 *   3. User chọn mã giảm giá từ dropdown HOẶC nhập tay → POST /vouchers/apply
 *   4. User xác nhận thanh toán → POST /orders (BE tạo order + tính lại final price)
 *   5. POST /payments/initiate → redirect sang /payment/:orderPublicId (PaymentPage với QR)
 */
export default function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const isAuthenticated = useSelector((s) => s.auth?.isAuthenticated);
  const token = useSelector((s) => s.auth?.token);

  // Auth guard: CheckoutPage cần user đăng nhập để tạo order + lấy profile
  useEffect(() => {
    const hasToken = token || localStorage.getItem('token');
    if (!isAuthenticated && !hasToken) {
      navigate('/login', { state: { from: location.pathname + location.search } });
    }
  }, [isAuthenticated, token, navigate, location.pathname, location.search]);

  // Resolve bookingData from navigation state, an explicit link, or the cart.
  // Cho phép user truy cập /checkout qua deep link ?serviceId=xxx hoặc refresh sau khi state bị mất.
  const urlServiceId = searchParams.get('serviceId');
  const urlRoomId = searchParams.get('roomId');
  const urlVoucher = searchParams.get('voucherCode');
  const urlCheckIn = searchParams.get('checkIn');
  const urlCheckOut = searchParams.get('checkOut');
  const urlServiceDate = searchParams.get('serviceDate');
  const urlGuests = searchParams.get('guests');
  const urlCabin = searchParams.get('cabin');
  const urlCartItem = searchParams.get('cartItemId');

  // Đọc cart đầu tiên (nếu có) để restore khi state bị mất.
  const initialCart = useMemo(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('bookingCart') || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch { return []; }
  }, []);

  // Đợi 1 tick để cart được đọc xong (sync state).
  const [restoredBookingData, setRestoredBookingData] = useState(null);
  const [serviceLoadError, setServiceLoadError] = useState('');

  const locationBookingData = useMemo(() => location.state || {}, [location.state]);

  // Quyết định bookingData tổng hợp
  const bookingData = useMemo(() => {
    if (restoredBookingData) return restoredBookingData;
    if (locationBookingData.servicePublicId || locationBookingData.service) return locationBookingData;
    // Fallback: lấy item cart đầu tiên
    const item = urlCartItem ? initialCart.find((entry) => String(entry.orderId) === urlCartItem)
      : !urlServiceId ? initialCart[0] : null;
    if (item) {
      const svcId = item.servicePublicId
        || (item.service || item.transport || item.hotel || item.tour || item.activity)?.publicId
        || item.serviceId
        || item.tourId
        || item.activityId
        || item.transportId
        || item.hotelId;
      // tourId/activityId/transportId là number — KHÔNG phải UUID publicId.
      // Cần lookup service qua BE để lấy publicId.
      return {
        servicePublicId: typeof svcId === 'string' && svcId.includes('-') ? svcId : null,
        numericServiceId: typeof svcId === 'number' ? svcId : null,
        serviceType: item.serviceType || item.type,
        service: item.service || item.hotel || item.tour || item.transport || item.activity,
        serviceName: item.serviceName,
        room: item.room,
        checkIn: item.checkIn,
        checkOut: item.checkOut,
        departDate: item.departDate || item.serviceDate || item.visitDate,
        adults: item.adults || item.adultCount,
        children: item.children || item.childCount,
        cabin: item.cabin || item.cabinClass,
        quantity: item.quantity || item.guests || 1,
        adultPrice: item.adultPrice,
        childPrice: item.childPrice,
        totalPrice: item.totalPrice,
        voucherCode: item.voucherCode || urlVoucher,
        fromCart: true,
        cartItemId: item.orderId,
      };
    }
    // Fallback cuối: URL query params
    if (urlServiceId) {
      return {
        servicePublicId: urlServiceId,
        roomId: urlRoomId,
        voucherCode: urlVoucher,
        checkIn: urlCheckIn,
        checkOut: urlCheckOut,
        serviceDate: urlServiceDate,
        cabin: urlCabin,
        quantity: urlGuests ? Math.max(1, Number(urlGuests) || 1) : 1,
        adults: urlGuests ? Math.max(1, Number(urlGuests) || 1) : 1,
      };
    }
    return {};
  }, [restoredBookingData, locationBookingData, initialCart, urlServiceId, urlRoomId, urlVoucher, urlCheckIn, urlCheckOut, urlServiceDate, urlGuests, urlCabin, urlCartItem]);

  const servicePublicId = bookingData?.servicePublicId
    || bookingData?.service?.publicId
    || bookingData?.service?.public_id
    || params.serviceId
    || params.id
    || urlServiceId;

  // Auto-fetch service info khi chỉ có servicePublicId (không có service object)
  // HOẶC chỉ có numericServiceId (cart cũ dùng tourId/activityId/transportId là number).
  useEffect(() => {
    if (!isAuthenticated && !localStorage.getItem('token')) return;
    // Case 1: có publicId nhưng thiếu service object
    if (servicePublicId && !bookingData?.service && !bookingData?.numericServiceId) {
      let cancelled = false;
      (async () => {
        try {
          const r = await publicService.getServiceDetail(servicePublicId);
          if (cancelled) return;
          if (r?.success === false) throw new Error(r.error);
          const svc = r?.data || r;
          if (!svc?.name) throw new Error('Không tìm thấy dịch vụ này.');
          let selectedRoom = null;
          if (svc?.type === 'hotel') {
            const roomsResponse = await hotelService.getHotelRooms(servicePublicId, urlCheckIn, urlCheckOut);
            const rooms = Array.isArray(roomsResponse?.data)
              ? roomsResponse.data
              : (Array.isArray(roomsResponse) ? roomsResponse : []);
            const guestCount = Math.max(1, Number(urlGuests || bookingData?.adults || bookingData?.quantity || 1));
            const requestedRoomId = urlRoomId ? Number(urlRoomId) : null;
            const candidates = rooms
              .map((room) => {
                const maxGuests = Math.max(1, Number(room.maxGuests || room.max_guests || 1));
                const roomsNeeded = Math.max(1, Math.ceil(guestCount / maxGuests));
                return {
                  ...room,
                  type: room.type || room.roomType || room.room_type,
                  maxGuests,
                  quantity: roomsNeeded,
                  available: Number(room.available || 0),
                };
              })
              .filter((room) => room.available >= room.quantity)
              .sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
            selectedRoom = (requestedRoomId
              ? candidates.find((room) => Number(room.id) === requestedRoomId)
              : candidates[0]) || null;
          }
          if (cancelled) return;
          setRestoredBookingData((prev) => ({
            ...(prev || bookingData),
            servicePublicId,
            service: svc,
            serviceName: svc?.name,
            room: selectedRoom || prev?.room,
            totalPrice: svc?.type === 'hotel' ? undefined : (svc?.price || bookingData?.totalPrice || 0),
          }));
        } catch (error) {
          if (!cancelled) setServiceLoadError(error.message || 'Không thể tải thông tin dịch vụ.');
        }
      })();
      return () => { cancelled = true; };
    }
    // Case 2: cart cũ chỉ có numeric id — fetch list rồi tìm service theo id
    if (bookingData?.numericServiceId && !bookingData?.service) {
      let cancelled = false;
      (async () => {
        try {
          // Tìm service thuộc loại tương ứng với cart type
          const type = bookingData.serviceType || 'tour';
          const filterList = await publicService.getServices({ type, size: 50 })
            .catch(() => null);
          const arr = Array.isArray(filterList?.data) ? filterList.data : (Array.isArray(filterList) ? filterList : []);
          const found = arr.find((s) => Number(s.id) === Number(bookingData.numericServiceId));
          if (found && !cancelled) {
            setRestoredBookingData((prev) => ({
              ...(prev || locationBookingData),
              servicePublicId: found.publicId || found.public_id,
              service: found,
              serviceName: found.name,
              totalPrice: found.price || bookingData.totalPrice || 0,
            }));
          }
        } catch (error) {
          if (!cancelled) setServiceLoadError(error.message || 'Không thể tải thông tin dịch vụ.');
        }
      })();
      return () => { cancelled = true; };
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servicePublicId, bookingData?.numericServiceId, isAuthenticated]);

  const [guestName, setGuestName] = useState(bookingData?.guestName || '');
  const [guestEmail, setGuestEmail] = useState(bookingData?.guestEmail || '');
  const [guestPhone, setGuestPhone] = useState(bookingData?.guestPhone || '');
  const [guestAddress, setGuestAddress] = useState(bookingData?.guestAddress || '');
  const quantity =
    (Number(bookingData?.adults || 0) + Number(bookingData?.children || 0)) ||
    bookingData?.quantity ||
    bookingData?.room?.quantity ||
    1;
  const [checkIn, setCheckIn] = useState(bookingData?.checkIn || '');
  const [checkOut, setCheckOut] = useState(bookingData?.checkOut || '');
  const [serviceDate, setServiceDate] = useState(bookingData?.serviceDate || bookingData?.departDate || bookingData?.visitDate || '');

  // Voucher
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherError, setVoucherError] = useState('');
  const [voucherListError, setVoucherListError] = useState('');
  const [isApplyingVoucher, setIsApplyingVoucher] = useState(false);
  const [availableVouchers, setAvailableVouchers] = useState([]);

  // Preview
  const [quote, setQuote] = useState(null);
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const isHotel = bookingData?.service?.type === 'hotel' || Boolean(bookingData?.room);
  const isTransport = ['flight', 'train', 'bus'].includes(bookingData?.service?.type);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / 86400000;
  let bookingDateError = '';
  if (isHotel) {
    if (!checkIn || !checkOut) bookingDateError = 'Vui lòng chọn ngày nhận và trả phòng.';
    else if (checkIn < today) bookingDateError = 'Ngày nhận phòng đã qua. Vui lòng chọn ngày mới.';
    else if (!(nights > 0)) bookingDateError = 'Ngày trả phòng phải sau ngày nhận phòng.';
    else if (nights > 180) bookingDateError = 'Mỗi đơn đặt phòng tối đa 180 đêm.';
    else if (!bookingData.room?.id) bookingDateError = 'Chưa có loại phòng phù hợp. Vui lòng chọn lại phòng tại trang dịch vụ.';
  } else if (isTransport && !serviceDate) {
    bookingDateError = 'Vui lòng chọn ngày khởi hành.';
  } else if (serviceDate && serviceDate < today) {
    bookingDateError = 'Ngày sử dụng dịch vụ đã qua. Vui lòng chọn ngày mới.';
  }

  // Payment
  const [paymentMethod, setPaymentMethodLocal] = useState('qr');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const submitting = useRef(false);

  // Số lượng gửi lên BE — ưu tiên adults+children (đã chốt ở trang detail),
  // fallback về quantity. Phải tính ở scope ngoài để dùng được trong cả
  // useEffect (preview) và handleConfirmPayment (createOrder).
  const previewQuantity = useMemo(() => {
    const adultsCount = Number(bookingData?.adults || 0);
    const childrenCount = Number(bookingData?.children || 0);
    const totalGuests = adultsCount + childrenCount;
    const isHotel = bookingData?.service?.type === 'hotel' || Boolean(bookingData?.room);
    if (isHotel) return Math.max(1, Number(bookingData?.room?.quantity || 1));
    return totalGuests > 0 ? totalGuests : (Number(quantity || 1));
  }, [bookingData?.adults, bookingData?.children, bookingData?.service?.type, bookingData?.room, quantity]);

  const localSubtotal = useMemo(() => {
    const b = bookingData || {};
    const isHotel = b.service?.type === 'hotel' || Boolean(b.room);
    if (isHotel) {
      const start = checkIn ? new Date(`${checkIn}T00:00:00`) : null;
      const end = checkOut ? new Date(`${checkOut}T00:00:00`) : null;
      const nights = start && end ? Math.max(1, Math.round((end - start) / 86400000)) : 1;
      const rooms = Math.max(1, Number(b.room?.quantity || 1));
      const nightlyPrice = Number(b.room?.price || b.service?.price || 0);
      return nightlyPrice * rooms * nights;
    }
    // Ưu tiên totalPrice đã tính sẵn từ trang detail (đã gồm nights, guests, v.v.)
    if (b.totalPrice && Number(b.totalPrice) > 0) return Number(b.totalPrice);
    if (b.adultPrice || b.childPrice) {
      const adults = Number(b.adults || 0);
      const children = Number(b.children || 0);
      return Number(b.adultPrice || 0) * adults + Number(b.childPrice || 0) * children;
    }
    if (b.room?.price) return Number(b.room.price);
    const svc = b.service || {};
    if (svc.price) return Number(svc.price) * Number(quantity || 1);
    return 0;
  }, [bookingData, quantity, checkIn, checkOut]);

  const baseUnitPrice = useMemo(() => {
    const b = bookingData || {};
    if (b.adultPrice) return Number(b.adultPrice);
    if (b.room?.price) return Number(b.room.price);
    const svc = b.service || {};
    return Number(svc.price || 0);
  }, [bookingData]);

  // Số lượng hiển thị trên UI (không cho edit — đã chốt ở trang detail).
  // Ưu tiên breakdown người lớn/trẻ em; fallback phòng/số vé.
  const displayQuantity = useMemo(() => {
    const b = bookingData || {};
    const isHotel = b.service?.type === 'hotel' || Boolean(b.room);
    if (isHotel) {
      const start = checkIn ? new Date(`${checkIn}T00:00:00`) : null;
      const end = checkOut ? new Date(`${checkOut}T00:00:00`) : null;
      const nights = start && end ? Math.max(1, Math.round((end - start) / 86400000)) : Number(b.nights || 1);
      return { rooms: Math.max(1, Number(b.room?.quantity || 1)), nights };
    }
    const adults = Number(b.adults || 0);
    const children = Number(b.children || 0);
    if (adults > 0 || children > 0) {
      return { adults, children };
    }
    if (b.room?.quantity) return { rooms: Number(b.room.quantity), nights: Number(b.nights || 0) };
    return { total: Number(b.quantity || quantity || 1) };
  }, [bookingData, quantity, checkIn, checkOut]);

  // Load available vouchers on mount — chỉ chạy khi đã đăng nhập
  useEffect(() => {
    if (!isAuthenticated && !localStorage.getItem('token')) return;
    let cancelled = false;
    voucherService.listActive()
      .then((res) => {
        if (cancelled) return;
        // httpClient.getData unwraps; listActive returns Voucher[] directly
        const list = Array.isArray(res) ? res : [];
        setAvailableVouchers(list);
        if (list.length === 0) setVoucherListError('');
      })
      .catch(() => {
        if (cancelled) return;
        setAvailableVouchers([]);
        setVoucherListError('Không tải được danh sách mã. Bạn có thể nhập mã thủ công bên dưới.');
      });
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  // Auto-fill contact from /users/me — chỉ khi đã đăng nhập
  useEffect(() => {
    if (!isAuthenticated && !localStorage.getItem('token')) return;
    let cancelled = false;
    userService.getProfile()
      .then((res) => {
        if (cancelled) return;
        const u = res?.data || res;
        if (!u) return;
        setGuestName((prev) => prev || u.fullName || '');
        setGuestEmail((prev) => prev || u.email || '');
        setGuestPhone((prev) => prev || u.phone || '');
        setGuestAddress((prev) => prev || u.address || '');
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isAuthenticated]);

  const roomId = bookingData?.room?.id;
  const cabinClass = bookingData?.cabin || undefined;
  const adultsCount = bookingData?.adults === undefined ? undefined : Number(bookingData.adults || 0);
  const childrenCount = bookingData?.children === undefined ? undefined : Number(bookingData.children || 0);
  const guestsCount = Number(bookingData?.guests) || (adultsCount || 0) + (childrenCount || 0) || previewQuantity;
  const activeVoucher = appliedVoucher?.valid ? appliedVoucher.code : '';
  const hasService = Boolean(bookingData?.service);
  const quoteKey = JSON.stringify([servicePublicId, roomId, previewQuantity, guestsCount, adultsCount, childrenCount, cabinClass, activeVoucher, checkIn, checkOut, serviceDate, quoteAttempt]);
  const preview = quote?.key === quoteKey ? quote.data : null;
  const unitPrice = isHotel && preview && nights > 0
    ? Math.round(preview.subtotal / nights / previewQuantity)
    : (preview?.unitPrice ?? baseUnitPrice);
  const childUnitPrice = preview?.childUnitPrice ?? Number(bookingData?.childPrice || 0);
  const cabinLabel = cabinClassLabel(preview?.cabinClass || cabinClass);
  const previewError = quote?.key === quoteKey ? quote.error : '';
  const checkoutError = serviceLoadError || bookingDateError || previewError;
  const isPreviewLoading = Boolean(servicePublicId && bookingData?.service && !checkoutError && !preview);

  useEffect(() => {
    if (!isAuthenticated && !localStorage.getItem('token')) return;
    if (!servicePublicId || !hasService || bookingDateError) return;
    let cancelled = false;
    (async () => {
      try {
        const [res, availability] = await Promise.all([
          bookingService.previewCheckout({
            servicePublicId, roomId, quantity: previewQuantity, voucherCode: activeVoucher,
            cabinClass, adultsCount, childrenCount, guestsCount,
            checkIn: checkIn || null, checkOut: checkOut || null, serviceDate: serviceDate || null,
          }),
          isHotel ? hotelService.getRoomAvailability(servicePublicId, roomId, checkIn, checkOut) : null,
        ]);
        if (cancelled) return;
        if (isHotel) {
          if (availability?.success === false) throw new Error(availability.error);
          const days = (availability?.data ?? availability)?.days;
          if (!Array.isArray(days) || days.length !== nights) throw new Error('Không thể kiểm tra lịch phòng. Vui lòng thử lại.');
          const unavailable = days.find((day) => Number(day.remaining) < previewQuantity);
          if (unavailable) throw new Error(`Không đủ phòng cho đêm ${unavailable.date.split('-').reverse().join('/')}. Hãy đổi ngày hoặc chọn loại phòng khác.`);
        }
        if (res?.totalPrice == null && res?.total_price == null && res?.finalAmount == null) {
          throw new Error(res?.message || 'Không thể tính giá cho đơn đặt chỗ.');
        }
        if (activeVoucher && !res.voucher?.valid) {
          throw new Error(res.voucher?.message || 'Mã giảm giá không còn áp dụng được. Hãy bỏ mã để tiếp tục.');
        }
        setQuote({
          key: quoteKey,
          data: {
            ...res,
            subtotal: res.subtotal ?? res.total_price,
            discountAmount: res.discountAmount ?? res.discount_amount,
            totalPrice: res.totalPrice ?? res.total_price ?? res.finalAmount,
            unitPrice: res.unitPrice ?? res.unit_price,
            childUnitPrice: res.childUnitPrice ?? res.child_unit_price,
            cabinClass: res.cabinClass ?? res.cabin_class,
          },
        });
      } catch (error) {
        if (!cancelled) setQuote({ key: quoteKey, error: error?.normalized?.message || error.message || 'Lỗi kết nối.' });
      }
    })();
    return () => { cancelled = true; };
  }, [isAuthenticated, servicePublicId, hasService, bookingDateError, quoteKey, roomId,
    previewQuantity, cabinClass, adultsCount, childrenCount, guestsCount, activeVoucher, checkIn, checkOut, serviceDate, isHotel, nights]);

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) {
      setVoucherError('Vui lòng nhập mã giảm giá.');
      return;
    }
    setIsApplyingVoucher(true);
    setVoucherError('');
    try {
      // /vouchers/apply: body { code, servicePublicId?, subtotal, quantity? } — getData returns VoucherValidationResponse { valid, code, discountAmount, discountType, discountValue, message, ... }
      const res = await voucherService.apply({
        code: voucherCode.trim().toUpperCase(),
        servicePublicId,
        subtotal: preview?.subtotal ?? localSubtotal,
        quantity: previewQuantity,
      });
      if (!res?.valid) {
        setVoucherError(res?.message || mapVoucherError(res?.code) || 'Mã giảm giá không hợp lệ.');
        setAppliedVoucher(null);
        return;
      }
      setAppliedVoucher(res);
      setVoucherError('');
    } catch (e) {
      setVoucherError(e?.normalized?.message || e?.message || 'Không thể kiểm tra mã giảm giá.');
      setAppliedVoucher(null);
    } finally {
      setIsApplyingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherCode('');
    setVoucherError('');
  };

  const handlePickVoucher = async (code) => {
    if (!servicePublicId) {
      setVoucherError('Vui lòng chọn dịch vụ trước khi áp dụng mã giảm giá.');
      return;
    }
    setVoucherCode(code);
    setIsApplyingVoucher(true);
    setVoucherError('');
    try {
      const res = await voucherService.apply({
        code,
        servicePublicId,
        subtotal: preview?.subtotal ?? localSubtotal,
        quantity: previewQuantity,
      });
      if (res?.valid) setAppliedVoucher(res);
      else setVoucherError(mapVoucherError(res?.code) || res?.message || 'Mã không hợp lệ với đơn này.');
    } catch (e) {
      setVoucherError(e?.normalized?.message || e?.message || 'Lỗi khi áp dụng mã.');
    } finally {
      setIsApplyingVoucher(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (submitting.current || !preview) return;
    if (checkoutError) {
      setSubmitError(checkoutError);
      return;
    }
    // Auth guard trước khi submit
    if (!isAuthenticated && !localStorage.getItem('token')) {
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    if (!servicePublicId) {
      setSubmitError('Chưa chọn dịch vụ. Vui lòng quay lại trang chi tiết và chọn dịch vụ.');
      return;
    }
    if (!guestName.trim() || !guestEmail.trim() || !guestPhone.trim()) {
      setSubmitError('Vui lòng điền đầy đủ thông tin liên hệ.');
      return;
    }
    submitting.current = true;
    setIsSubmitting(true);
    setSubmitError('');
    try {
      dispatch(setPaymentMethod(paymentMethod));
      // Step 1: tạo order. BE tính lại giá + validate voucher lần cuối.
      const order = await bookingService.createOrder({
        servicePublicId,
        roomId: bookingData?.room?.id,
        voucherCode: appliedVoucher?.valid ? appliedVoucher.code : undefined,
        quantity: previewQuantity || quantity,
        guestsCount, adultsCount, childrenCount, cabinClass,
        expectedTotalPrice: preview.totalPrice,
        checkIn: checkIn || null,
        checkOut: checkOut || null,
        serviceDate: serviceDate || null,
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim(),
        guestAddress: (guestAddress || '').trim() || undefined,
        paymentMethod,
      });

      if (!order || !order.publicId) {
        setSubmitError(order?.message || 'Không thể tạo đơn hàng.');
        setIsSubmitting(false);
        return;
      }

      // The booking exists even if the payment provider is temporarily unavailable.
      if (bookingData?.fromCart && bookingData?.cartItemId) {
        try {
          const raw = JSON.parse(localStorage.getItem('bookingCart') || '[]');
          const updated = (Array.isArray(raw) ? raw : []).filter(
            (c) => String(c.orderId) !== String(bookingData.cartItemId)
          );
          localStorage.setItem('bookingCart', JSON.stringify(updated));
          window.dispatchEvent(new Event('bookingCartUpdated'));
        } catch {
          // ignore
        }
      }
      const nextPath = Number(order.totalPrice) === 0 ? 'order-success' : 'payment';
      navigate(`/${nextPath}/${order.publicId}`, {
        replace: true,
        state: {
          order,
          appliedVoucher,
          method: paymentMethod,
        },
      });
    } catch (e) {
      if (e?.normalized?.code === 'PRICE_CHANGED') setQuoteAttempt((attempt) => attempt + 1);
      setSubmitError(e?.normalized?.message || e?.message || 'Có lỗi xảy ra, vui lòng thử lại.');
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  const service = preview?.service || bookingData?.service;
  const subtotal = preview?.subtotal ?? localSubtotal;
  const discountAmount = preview?.discountAmount ?? (appliedVoucher?.discountAmount || 0);
  const totalPrice = preview?.totalPrice ?? preview?.finalAmount ?? Math.max(0, subtotal - discountAmount);

  // Auth guard render: nếu chưa đăng nhập → redirect, không render form
  const hasToken = isAuthenticated || localStorage.getItem('token');
  if (!hasToken) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto text-blue-500" size={32} />
          <p className="mt-3 text-gray-600">Đang chuyển tới trang đăng nhập...</p>
        </div>
      </div>
    );
  }

  // Empty state: không có servicePublicId nào (user mở /checkout trực tiếp không có context)
  if (!servicePublicId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center max-w-md">
          <AlertCircle className="mx-auto text-amber-500" size={48} />
          <h2 className="mt-4 text-xl font-bold">Chưa có dịch vụ để thanh toán</h2>
          <p className="mt-2 text-gray-500">
            Vui lòng chọn dịch vụ từ trang chi tiết hoặc từ giỏ đơn hàng trước khi thanh toán.
          </p>
          <div className="mt-6 flex gap-2 justify-center">
            <Button variant="outline" onClick={() => navigate('/')}>Trang chủ</Button>
            <Button onClick={() => navigate('/my-orders')}>Giỏ đơn hàng</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="container mx-auto px-4 py-4 max-w-5xl flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Quay lại"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold">Thanh toán</h1>
            <p className="text-sm text-gray-500">Hoàn tất đặt dịch vụ của bạn</p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* LEFT: Form sections */}
          <div className="lg:col-span-2 space-y-6">
            {/* Section 1: Service */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="font-semibold mb-4">Dịch vụ</h2>
              {service ? (
                <div className="flex gap-4">
                  {service.image && (
                    <img src={service.image} alt={service.name}
                      className="w-24 h-24 rounded-lg object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium">{service.name || service.serviceName}</h3>
                    <p className="text-sm text-gray-500 mt-1">{service.location || ''}</p>
                    <div className="mt-2 text-xs text-gray-500">
                      {bookingData?.room?.type && <span>Phòng: {bookingData.room.type}</span>}
                    </div>
                  </div>
                </div>
              ) : !serviceLoadError && (
                <p className="text-sm text-gray-500">Đang tải thông tin dịch vụ...</p>
              )}

              {service && (
                <fieldset className="mt-5 grid gap-3 sm:grid-cols-2" disabled={isSubmitting}>
                  {isHotel ? (
                    <>
                      <label className="grid gap-1.5 text-sm font-medium">
                        Ngày nhận phòng
                        <input type="date" value={checkIn} min={today}
                          onChange={(event) => { setCheckIn(event.target.value); setSubmitError(''); }}
                          className="w-full min-w-0 rounded-lg border bg-white px-3 py-2 font-normal" />
                      </label>
                      <label className="grid gap-1.5 text-sm font-medium">
                        Ngày trả phòng
                        <input type="date" value={checkOut} min={checkIn >= today ? new Date(Date.parse(checkIn) + 86400000).toISOString().slice(0, 10) : today}
                          onChange={(event) => { setCheckOut(event.target.value); setSubmitError(''); }}
                          className="w-full min-w-0 rounded-lg border bg-white px-3 py-2 font-normal" />
                      </label>
                    </>
                  ) : (
                    <label className="grid gap-1.5 text-sm font-medium">
                      {isTransport ? 'Ngày khởi hành' : 'Ngày sử dụng dịch vụ'}
                      <input type="date" value={serviceDate} min={today}
                        onChange={(event) => { setServiceDate(event.target.value); setSubmitError(''); }}
                        className="w-full min-w-0 rounded-lg border bg-white px-3 py-2 font-normal" />
                    </label>
                  )}
                  {bookingDateError && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{bookingDateError}</p>}
                  {isHotel && isPreviewLoading && <p role="status" className="text-sm text-gray-600 sm:col-span-2">Đang kiểm tra phòng trống…</p>}
                  {isHotel && preview && <p className="text-sm text-green-700 sm:col-span-2">Còn đủ phòng cho ngày bạn chọn.</p>}
                  {previewError && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{previewError}</p>}
                </fieldset>
              )}

              {/*
                QUANTITY BREAKDOWN (read-only — đã chốt ở trang detail).
                Tour/Activity/Transport: "X người lớn × giá" + "Y trẻ em × giá".
                Hotel: "X phòng × Y đêm × giá/đêm".
                Single ticket: "X vé × giá".
              */}
              <div className="mt-4 space-y-1.5 text-sm">
                {service?.type === 'hotel' || bookingData?.room ? (
                  <>
                    {bookingData?.room?.type && (
                      <div className="flex items-center justify-between text-gray-700">
                        <span>Phòng: <b>{bookingData.room.type}</b></span>
                        <span className="text-gray-500">x {displayQuantity.rooms || 1}</span>
                      </div>
                    )}
                    {displayQuantity.nights > 0 && (
                      <div className="flex items-center justify-between text-gray-600">
                        <span>Số đêm</span>
                        <span>{displayQuantity.nights}</span>
                      </div>
                    )}
                    {unitPrice > 0 && (
                      <div className="flex items-center justify-between text-gray-600">
                        <span>Đơn giá / đêm</span>
                        <span>{fmtVND(unitPrice)}</span>
                      </div>
                    )}
                  </>
                ) : (Number(displayQuantity.adults) + Number(displayQuantity.children)) > 0 ? (
                  <>
                    {Number(displayQuantity.adults) > 0 && unitPrice > 0 && (
                      <div className="flex items-center justify-between text-gray-700">
                        <span><b>{displayQuantity.adults}</b> người lớn
                          {cabinLabel ? ` (${cabinLabel})` : ''}</span>
                        <span>× {fmtVND(unitPrice)}</span>
                      </div>
                    )}
                    {Number(displayQuantity.children) > 0 && childUnitPrice > 0 && (
                      <div className="flex items-center justify-between text-gray-700">
                        <span><b>{displayQuantity.children}</b> trẻ em</span>
                        <span>× {fmtVND(childUnitPrice)}</span>
                      </div>
                    )}
                    {(!unitPrice && bookingData?.totalPrice > 0) && (
                      <div className="flex items-center justify-between text-gray-700">
                        <span><b>{Number(displayQuantity.adults) + Number(displayQuantity.children)}</b> vé</span>
                        <span>× {fmtVND(Number(bookingData.totalPrice) / (Number(displayQuantity.adults) + Number(displayQuantity.children)))}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-between text-gray-700">
                    <span><b>{displayQuantity.total || 1}</b> vé</span>
                    {unitPrice > 0 && <span>× {fmtVND(unitPrice)}</span>}
                  </div>
                )}
                <div className="flex items-center justify-between pt-1.5 border-t border-gray-100 text-gray-900">
                  <span className="font-medium">Thành tiền</span>
                  <span className="font-semibold">{fmtVND(subtotal)}</span>
                </div>
              </div>
            </section>

            {/* Section 2: Customer info */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="font-semibold mb-4">Thông tin liên hệ</h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Họ tên</label>
                  <div className="relative">
                    <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input type="text" value={guestName} onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Email</label>
                    <div className="relative">
                      <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)}
                        placeholder="email@example.com"
                        className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Số điện thoại</label>
                    <div className="relative">
                      <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)}
                        placeholder="0901234567"
                        className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-1.5">
                      Địa chỉ <span className="text-gray-400 font-normal">(không bắt buộc)</span>
                    </label>
                    <div className="relative">
                      <MapPin size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input type="text" value={guestAddress} onChange={(e) => setGuestAddress(e.target.value)}
                        placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                        className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3: Voucher — DROPDOWN chính + nhập tay phụ */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6">
              <details className="group" open={!!appliedVoucher?.valid}>
                <summary className="flex items-center justify-between cursor-pointer list-none mb-4">
                  <div className="flex items-center gap-2">
                    <Tag size={18} className="text-gray-500" />
                    <h2 className="font-semibold">Mã giảm giá (tùy chọn)</h2>
                    {availableVouchers.length > 0 && (
                      <span className="text-xs text-gray-500">· {availableVouchers.length} mã khả dụng</span>
                    )}
                  </div>
                  <ChevronDown size={18} className="text-gray-400 transition-transform group-open:rotate-180" />
                </summary>

              {appliedVoucher?.valid ? (
                <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CheckCircle size={18} className="text-green-600" />
                    <div>
                      <p className="font-semibold text-green-800">{appliedVoucher.code}</p>
                      <p className="text-xs text-green-700">
                        Giảm {appliedVoucher.discountType === 'percentage'
                          ? `${appliedVoucher.discountValue}%`
                          : fmtVND(appliedVoucher.discountValue)}
                        {' '}→ {fmtVND(appliedVoucher.discountAmount)}
                      </p>
                    </div>
                  </div>
                  <button type="button" onClick={handleRemoveVoucher}
                    className="p-1.5 hover:bg-green-100 rounded text-green-700" aria-label="Hủy mã">
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  {/* DROPDOWN chính — lấy từ BE /vouchers (listActive) */}
                  {availableVouchers.length > 0 && (
                    <div className="mb-3">
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        <Tag size={12} className="inline mr-1" />Chọn mã giảm giá:
                      </label>
                      <select
                        value=""
                        onChange={(e) => {
                          const code = e.target.value;
                          if (code) handlePickVoucher(code);
                        }}
                        className="w-full px-4 py-2.5 border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={isApplyingVoucher}
                      >
                        <option value="">— Chọn mã giảm giá —</option>
                        {availableVouchers.map((v) => (
                          <option key={v.publicId || v.code} value={v.code}>
                            {v.code} — {v.discountType === 'percentage'
                              ? `Giảm ${v.discountValue}%`
                              : `Giảm ${fmtVND(v.discountValue)}`}
                            {v.minOrderValue > 0 ? ` (đơn tối thiểu ${fmtVND(v.minOrderValue)})` : ''}
                            {' · HSD ' + new Date(v.validTo + 'T00:00:00').toLocaleDateString('vi-VN')}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Nhập tay (fallback khi dropdown trống hoặc user biết mã khác) */}
                  <div className="flex gap-2">
                    <input type="text" value={voucherCode}
                      onChange={(e) => { setVoucherCode(e.target.value.toUpperCase()); setVoucherError(''); }}
                      placeholder="Hoặc nhập mã giảm giá"
                      className="flex-1 px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                      disabled={isApplyingVoucher} />
                    <Button onClick={handleApplyVoucher}
                      disabled={!voucherCode.trim() || isApplyingVoucher || isPreviewLoading}
                      isLoading={isApplyingVoucher}>Áp dụng</Button>
                  </div>
                  {voucherError && (
                    <div className="mt-2 flex items-center gap-2 text-sm text-red-600">
                      <AlertCircle size={14} /><span>{voucherError}</span>
                    </div>
                  )}
                  {voucherListError && (
                    <div className="mt-2 flex items-start gap-2 text-xs text-gray-500">
                      <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
                      <span>{voucherListError}</span>
                    </div>
                  )}
                </>
              )}
              </details>
            </section>

            {/* Section 4: Payment method */}
            {!(preview && totalPrice === 0) && <section className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="font-semibold mb-4">Phương thức thanh toán</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {PAYMENT_METHODS.map((m) => {
                  const Icon = m.icon;
                  const selected = paymentMethod === m.id;
                  return (
                    <button key={m.id} type="button" onClick={() => setPaymentMethodLocal(m.id)}
                      disabled={isSubmitting}
                      className={`p-4 border rounded-lg text-left transition-colors ${
                        selected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                      }`}>
                      <div className="flex items-start gap-3">
                        <Icon size={20} className={selected ? 'text-blue-500' : 'text-gray-400'} />
                        <div>
                          <p className={`font-medium ${selected ? 'text-blue-600' : ''}`}>{m.name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{m.description}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>}
          </div>

          {/* RIGHT: Summary + Submit */}
          <aside className="lg:col-span-1">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sticky top-4">
              <h2 className="font-semibold mb-4">Tóm tắt thanh toán</h2>

              {checkoutError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 flex items-start gap-2">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" /><span>{checkoutError}</span>
                </div>
              )}
              {previewError && (
                <button type="button" className="mb-4 text-sm font-semibold text-blue-700 underline"
                  onClick={() => { setSubmitError(''); setQuoteAttempt((attempt) => attempt + 1); }}>Kiểm tra lại</button>
              )}

              <div className="space-y-3 text-sm">
                {service?.type === 'hotel' || bookingData?.room ? (
                  <>
                    {bookingData?.room?.type && (
                      <div className="flex justify-between text-gray-600">
                        <span>{bookingData.room.type}</span>
                        <span>x {displayQuantity.rooms || 1}</span>
                      </div>
                    )}
                    {displayQuantity.nights > 0 && (
                      <div className="flex justify-between text-gray-500">
                        <span>× {displayQuantity.nights} đêm</span>
                        <span>{fmtVND(unitPrice)}/đêm</span>
                      </div>
                    )}
                  </>
                ) : (Number(displayQuantity.adults) + Number(displayQuantity.children)) > 0 ? (
                  <>
                    {Number(displayQuantity.adults) > 0 && unitPrice > 0 && (
                      <div className="flex justify-between text-gray-600">
                        <span>{displayQuantity.adults} người lớn{cabinLabel ? ` (${cabinLabel})` : ''}</span>
                        <span>× {fmtVND(unitPrice)}</span>
                      </div>
                    )}
                    {Number(displayQuantity.children) > 0 && childUnitPrice > 0 && (
                      <div className="flex justify-between text-gray-600">
                        <span>{displayQuantity.children} trẻ em</span>
                        <span>× {fmtVND(childUnitPrice)}</span>
                      </div>
                    )}
                    {(!unitPrice && bookingData?.totalPrice > 0) && (
                      <div className="flex justify-between text-gray-600">
                        <span>{Number(displayQuantity.adults) + Number(displayQuantity.children)} vé</span>
                        <span>× {fmtVND(Number(bookingData.totalPrice) / (Number(displayQuantity.adults) + Number(displayQuantity.children)))}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex justify-between text-gray-600">
                    <span>Đơn giá</span>
                    <span>{preview ? fmtVND(preview.unitPrice) : (unitPrice > 0 ? fmtVND(unitPrice) : '—')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Tạm tính</span>
                  <span className={isPreviewLoading ? 'opacity-60' : ''}>
                    {subtotal > 0 ? fmtVND(subtotal) : (isPreviewLoading ? <Loader2 size={14} className="animate-spin inline" /> : '—')}
                  </span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Giảm giá {appliedVoucher?.code ? `(${appliedVoucher.code})` : ''}</span>
                    <span>−{fmtVND(discountAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-gray-600">
                  <span>Phí</span><span>0đ</span>
                </div>

                <div className="pt-3 border-t border-gray-100">
                  <div className="flex justify-between items-baseline">
                    <span className="font-semibold">Tổng thanh toán</span>
                    <span className={`text-2xl font-bold text-orange-500 ${isPreviewLoading && !totalPrice ? 'opacity-60' : ''}`}>
                      {preview || totalPrice > 0 ? fmtVND(totalPrice) : (isPreviewLoading ? <Loader2 size={18} className="animate-spin inline" /> : '—')}
                    </span>
                  </div>
                </div>
              </div>

              {submitError && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{submitError}</div>
              )}
              {preview && totalPrice === 0 && <p className="mt-3 text-sm font-medium text-green-700">Đơn này không phát sinh thanh toán.</p>}

              <Button onClick={handleConfirmPayment}
                disabled={isSubmitting || !preview || Boolean(checkoutError)}
                isLoading={isSubmitting} className="w-full mt-6" size="lg">
                Đặt chỗ
              </Button>

              <p className="text-xs text-gray-500 text-center mt-3">
                Bằng việc đặt chỗ, bạn đồng ý với điều khoản sử dụng của VinTravel.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
