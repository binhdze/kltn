import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ArrowLeft, CheckCircle, XCircle, MessageCircle, Phone, Mail, Printer,
  Building2, Calendar, Users, DollarSign, ShieldCheck, Loader2, MapPin, Hash,
} from 'lucide-react';
import { PageHeader, Button, StatusBadge, ConfirmDialog } from '../../components/common';
import { bookingService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { cabinClassLabel } from '../../utils/orderDisplay';

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value || 0);

const fmtDate = (v) => {
  if (!v) return '—';
  try {
    return new Date(v).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return v; }
};

const fmtDateOnly = (v) => {
  if (!v) return '—';
  try {
    return new Date(v).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch { return v; }
};

const PAYMENT_STATUS_LABEL = {
  pending: 'Chờ thanh toán',
  submitted: 'Đã gửi - chờ xác nhận',
  paid: 'Đã thanh toán',
  refunded: 'Đã hoàn tiền',
  failed: 'Thất bại',
  partial: 'Một phần',
};

const PAYMENT_METHOD_LABELS = {
  qr: 'QR Code',
  bank: 'Chuyển khoản ngân hàng',
  momo: 'Ví MoMo',
  vnpay: 'VNPay',
  payos: 'PayOS',
  cash: 'Tiền mặt',
  card: 'Thẻ tín dụng',
};

const ORDER_STATUS_LABEL = {
  pending: 'Chờ xử lý',
  pending_payment: 'Chờ thanh toán',
  payment_submitted: 'Chờ xác nhận thanh toán',
  paid: 'Đã thanh toán',
  confirmed: 'Đã xác nhận',
  in_progress: 'Đang xử lý',
  upcoming: 'Sắp tới',
  completion_requested: 'Chờ Admin duyệt hoàn thành',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
  rejected: 'Bị từ chối',
  refunded: 'Đã hoàn tiền',
};

export default function PartnerBookingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [order, setOrder] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, action: null });
  const [submitting, setSubmitting] = useState(false);

  const fetchOrder = async () => {
    setIsLoading(true);
    try {
      const res = await bookingService.getOrder(id);
      if (res?.success !== false) {
        setOrder(res?.data || res);
      } else {
        setOrder(null);
      }
    } catch {
      setOrder(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchOrder(); }, [id]);

  const handleAction = async (action) => {
    setConfirmDialog({ open: false, action: null });
    if (!order) return;
    setSubmitting(true);
    try {
      if (action === 'request_completion') {
        // Partner yêu cầu hoàn thành — status chuyển sang completion_requested, admin sẽ duyệt.
        await bookingService.partnerRequestCompletion(order.publicId || order.id || order.orderCode);
      } else if (action === 'cancelled') {
        await bookingService.cancelOrder(order.publicId || order.id || order.orderCode);
      }
      const messages = {
        request_completion: 'Đã gửi yêu cầu hoàn thành — Admin sẽ xét duyệt',
        cancelled: 'Đã hủy đơn hàng',
      };
      dispatch(showToast({ type: 'success', message: messages[action] || 'Đã cập nhật' }));
      await fetchOrder();
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Thao tác thất bại: ' + (e?.normalized?.message || e?.message || e) }));
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-12 h-12 animate-spin text-[#FF6436]" />
      </div>
    );
  }
  if (!order) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Không tìm thấy đơn hàng</p>
        <Link to="/partner/bookings" className="text-[#FF6436] hover:underline mt-2 inline-block">← Quay lại danh sách</Link>
      </div>
    );
  }

  const o = order;
  const orderStatus = o.status || 'pending';
  const paymentStatus = o.paymentStatus || o.payment_status || 'pending';
  const orderCode = o.orderCode || o.order_code || o.publicId || o.public_id || o.id;
  const serviceName = o.serviceName || o.service_name || o.service?.name || '—';
  const serviceType = o.serviceType || o.service_type || o.service?.type || '';
  const userName = o.userName || o.user_name || o.user?.name || o.guestName || o.guest_name || '—';
  const userEmail = o.userEmail || o.user_email || o.user?.email || o.guestEmail || o.guest_email || '';
  const userPhone = o.userPhone || o.user_phone || o.user?.phone || o.guestPhone || o.guest_phone || '';
  const guestAddress = o.guestAddress || o.guest_address || '';
  const totalAmount = o.totalPrice || o.total_price || o.totalAmount || o.amount || 0;
  const subtotal = o.subtotal || 0;
  const discount = o.discountAmount || o.discount_amount || 0;
  const unitPrice = o.unitPrice || o.unit_price || 0;
  const quantity = o.quantity || 1;
  const nights = o.nights || 1;
  const roomType = o.roomType || o.room_type || '';
  const adultsCount = o.adultsCount || o.adults_count || 0;
  const childrenCount = o.childrenCount || o.children_count || 0;
  const guestsCount = o.guestsCount || o.guests_count || 0;
  const isHotel = serviceType === 'hotel';
  const isTour = serviceType === 'tour' || serviceType === 'activity' || serviceType === 'combo';
  const paymentMethodLabel = PAYMENT_METHOD_LABELS[o.paymentMethod || o.payment_method] || o.paymentMethod || o.payment_method || '—';
  const checkIn = o.checkIn || o.check_in || null;
  const checkOut = o.checkOut || o.check_out || null;
  const paidAt = o.paidAt || o.paid_at || null;
  const voucherCode = o.voucherCode || o.voucher_code || '';

  const timeline = [
    { label: 'Đơn được tạo', time: o.createdAt || o.created_at, done: true },
    { label: 'Đã gửi xác nhận TT', time: null, done: paymentStatus === 'submitted' || ['paid', 'confirmed', 'completed'].includes(orderStatus) },
    { label: 'Đã thanh toán', time: null, done: ['paid', 'confirmed', 'completed'].includes(orderStatus) },
    { label: 'Đã xác nhận đơn', time: o.confirmedAt || o.confirmed_at, done: ['confirmed', 'completed'].includes(orderStatus) },
    { label: 'Hoàn thành', time: o.completedAt || o.completed_at, done: orderStatus === 'completed' },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/partner/bookings')} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={20} />
        </button>
        <PageHeader
          title={`Đơn #${orderCode}`}
          subtitle={`Tạo lúc ${fmtDate(o.createdAt || o.created_at)}`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Service info */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 inline-flex items-center gap-2">
                <Building2 size={18} /> Thông tin dịch vụ
              </h3>
              <StatusBadge status={orderStatus} statusLabels={ORDER_STATUS_LABEL} />
            </div>
            <div className="space-y-3">
              <Row label="Tên dịch vụ" value={serviceName} />
              <Row label="Loại dịch vụ" value={
                serviceType && <span className="inline-block bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs capitalize">{serviceType}</span>
              } />
              {o.serviceDate && <Row label="Ngày sử dụng" value={fmtDateOnly(o.serviceDate)} />}
              {isHotel && checkIn && (
                <>
                  <Row label="Nhận phòng" value={fmtDateOnly(checkIn)} />
                  <Row label="Trả phòng" value={fmtDateOnly(checkOut)} />
                  {nights > 0 && <Row label="Số đêm" value={`${nights} đêm`} />}
                </>
              )}
              {roomType && <Row label="Loại phòng" value={roomType} />}
              {(o.cabinClass || o.cabin_class) && <Row label="Hạng vé" value={cabinClassLabel(o.cabinClass || o.cabin_class)} />}
              <Row label="Số lượng" value={`${quantity}`} />
              {isHotel && guestsCount > 0 && (
                <Row label="Số khách" value={`${guestsCount} khách`} />
              )}
              {isTour && (
                <>
                  {adultsCount > 0 && <Row label="Vé người lớn" value={`${adultsCount} vé`} />}
                  {childrenCount > 0 && <Row label="Vé trẻ em" value={`${childrenCount} vé`} />}
                  {(adultsCount === 0 && childrenCount === 0 && guestsCount > 0) && (
                    <Row label="Số khách" value={`${guestsCount} khách`} />
                  )}
                </>
              )}
            </div>
          </div>

          {/* Price breakdown */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-4 inline-flex items-center gap-2">
              <DollarSign size={18} /> Chi tiết giá
            </h3>
            <div className="space-y-3">
              <Row
                label={isHotel ? `Đơn giá (${nights} đêm × ${quantity} phòng)` : `Đơn giá × ${quantity}`}
                value={formatCurrency(unitPrice)}
              />
              <Row label="Tạm tính" value={formatCurrency(subtotal)} />
              {discount > 0 && (
                <Row
                  label={`Giảm giá${voucherCode ? ` (${voucherCode})` : ''}`}
                  value={<span className="text-green-600">-{formatCurrency(discount)}</span>}
                />
              )}
              <div className="pt-3 border-t border-gray-200">
                <Row
                  label={<span className="font-semibold text-gray-900">Tổng thanh toán</span>}
                  value={<span className="font-bold text-[#FF6436] text-xl">{formatCurrency(totalAmount)}</span>}
                />
              </div>
            </div>
          </div>

          {/* Payment info */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-4 inline-flex items-center gap-2">
              <ShieldCheck size={18} /> Thông tin thanh toán
            </h3>
            <div className="space-y-3">
              <Row label="Phương thức" value={
                <span className="inline-block bg-orange-50 text-orange-700 px-2 py-0.5 rounded text-xs">
                  {paymentMethodLabel}
                </span>
              } />
              <Row
                label="Trạng thái thanh toán"
                value={
                  <span className={`px-2 py-1 rounded text-xs ${
                    paymentStatus === 'paid' ? 'bg-green-100 text-green-700' :
                    paymentStatus === 'submitted' ? 'bg-yellow-100 text-yellow-700' :
                    paymentStatus === 'failed' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {PAYMENT_STATUS_LABEL[paymentStatus] || paymentStatus}
                  </span>
                }
              />
              {paidAt && <Row label="Thời điểm thanh toán" value={fmtDate(paidAt)} />}
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-4 inline-flex items-center gap-2">
              <Calendar size={18} /> Lịch sử đơn hàng
            </h3>
            <div className="space-y-4">
              {timeline.map((step, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    step.done ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
                  }`}>
                    {step.done ? <CheckCircle size={16} /> : '○'}
                  </div>
                  <div className="flex-1">
                    <p className={`font-medium ${step.done ? 'text-gray-900' : 'text-gray-400'}`}>
                      {step.label}
                    </p>
                    {step.time && <p className="text-sm text-gray-500">{fmtDate(step.time)}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-4 inline-flex items-center gap-2">
              <Users size={18} /> Khách đặt
            </h3>
            <div className="space-y-3 text-sm">
              <Row label="Tên khách" value={o.guestName || o.guest_name || userName} />
              {(userEmail || o.guestEmail || o.guest_email) && (
                <Row label="Email" value={
                  <a href={`mailto:${o.guestEmail || o.guest_email || userEmail}`} className="text-[#FF6436] hover:underline inline-flex items-center gap-1">
                    <Mail size={14} /> {o.guestEmail || o.guest_email || userEmail}
                  </a>
                } />
              )}
              {(userPhone || o.guestPhone || o.guest_phone) && (
                <Row label="SĐT" value={
                  <a href={`tel:${o.guestPhone || o.guest_phone || userPhone}`} className="text-[#FF6436] hover:underline inline-flex items-center gap-1">
                    <Phone size={14} /> {o.guestPhone || o.guest_phone || userPhone}
                  </a>
                } />
              )}
              {guestAddress && (
                <Row label="Địa chỉ" value={
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={14} /> {guestAddress}
                  </span>
                } />
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-4">Hành động</h3>
            <div className="space-y-2">
              {orderStatus === 'pending' && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-xs text-yellow-800">
                  ⏳ Đơn đang chờ Admin xác nhận. Bạn không thể thao tác cho đến khi Admin duyệt.
                </div>
              )}
              {['confirmed', 'upcoming'].includes(orderStatus) && paymentStatus === 'paid' && (
                <Link to="/partner/check-in" className="block rounded-lg bg-blue-50 px-3 py-2 text-center text-sm font-semibold text-blue-700">
                  Quét mã check-in của khách
                </Link>
              )}
              {['confirmed', 'upcoming'].includes(orderStatus) && paymentStatus === 'paid' && (
                <Button
                  onClick={() => setConfirmDialog({ open: true, action: 'request_completion' })}
                  className="w-full bg-blue-500 hover:bg-blue-600 justify-center"
                  disabled={submitting}
                >
                  <CheckCircle size={18} /> Yêu cầu hoàn thành
                </Button>
              )}
              {orderStatus === 'completion_requested' && (
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-xs text-purple-800">
                  ✅ Bạn đã yêu cầu hoàn thành. Vui lòng chờ Admin xét duyệt. Sau khi duyệt, tiền sẽ được cộng vào ví Partner.
                </div>
              )}
              {['pending', 'confirmed', 'upcoming'].includes(orderStatus) && (
                <Button
                  onClick={() => setConfirmDialog({ open: true, action: 'cancelled' })}
                  className="w-full bg-red-100 text-red-600 hover:bg-red-200 justify-center"
                  disabled={submitting}
                >
                  <XCircle size={18} /> Hủy đơn
                </Button>
              )}
              <Link to="/partner/messages" className="block">
                <Button className="w-full bg-gray-100 text-gray-700 hover:bg-gray-200 justify-center">
                  <MessageCircle size={18} /> Liên hệ khách
                </Button>
              </Link>
              <Button
                onClick={() => window.print()}
                className="w-full bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 justify-center"
              >
                <Printer size={18} /> In hóa đơn
              </Button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmDialog.open}
        onClose={() => setConfirmDialog({ open: false, action: null })}
        onConfirm={() => handleAction(confirmDialog.action)}
        title="Cập nhật trạng thái"
        message={
          confirmDialog.action === 'request_completion'
            ? 'Yêu cầu hoàn thành sẽ được gửi đến Admin xét duyệt. Sau khi Admin duyệt, tiền sẽ được cộng vào ví của bạn.'
            : 'Bạn có chắc muốn cập nhật trạng thái đơn hàng?'
        }
        variant={confirmDialog.action === 'cancelled' ? 'danger' : 'info'}
        confirmText="Xác nhận"
      />
    </motion.div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between text-sm gap-3">
      <span className="text-gray-500 shrink-0">{label}</span>
      <span className="font-medium text-gray-900 text-right break-all">{value}</span>
    </div>
  );
}
