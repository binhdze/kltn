import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Calendar, ArrowLeft, Loader2,
  Clock, CheckCircle, XCircle, Wallet, MessageCircle,
  Ticket, AlertCircle, RefreshCw
} from 'lucide-react';
import { Button } from '../../components/common';
import OrderDocumentActions from '../../components/common/OrderDocumentActions';
import BookingCheckIn from '../../components/common/BookingCheckIn';
import useBookingHold from '../../utils/useBookingHold';
import { bookingService } from '../../services/api';
import { useCallback, useState, useEffect } from 'react';
import { cabinClassLabel, orderPaymentLabel, paymentMethodLabel } from '../../utils/orderDisplay';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const STATUS_CONFIG = {
  pending:    { icon: Clock,       color: 'text-yellow-700', bg: 'bg-yellow-50',  label: 'Chờ xác nhận' },
  confirmed:  { icon: CheckCircle, color: 'text-blue-700',  bg: 'bg-blue-50',    label: 'Đã xác nhận' },
  upcoming:   { icon: Calendar,    color: 'text-purple-700',bg: 'bg-purple-50',  label: 'Sắp tới' },
  completion_requested: { icon: Clock, color: 'text-blue-700', bg: 'bg-blue-50', label: 'Chờ xác nhận hoàn thành' },
  completed:  { icon: CheckCircle, color: 'text-green-700', bg: 'bg-green-50',   label: 'Hoàn thành' },
  cancelled:  { icon: XCircle,     color: 'text-red-700',   bg: 'bg-red-50',     label: 'Đã hủy' },
};

const PAYMENT_STATUS = {
  paid:       { label: 'Đã thanh toán',         color: 'text-green-700', bg: 'bg-green-100' },
  pending:    { label: 'Chưa thanh toán',       color: 'text-yellow-700',bg: 'bg-yellow-100' },
  submitted:  { label: 'Chờ xác nhận CK',       color: 'text-blue-700',  bg: 'bg-blue-100' },
  failed:     { label: 'Thanh toán thất bại',   color: 'text-red-700',   bg: 'bg-red-100' },
  refunded:   { label: 'Đã hoàn tiền',          color: 'text-purple-700',bg: 'bg-purple-100' },
  partial:    { label: 'Đã thanh toán một phần', color: 'text-blue-700', bg: 'bg-blue-100' },
};

const TIMELINE = [
  { status: 'pending',    label: 'Đặt hàng', icon: Ticket },
  { status: 'confirmed',  label: 'Đã xác nhận', icon: CheckCircle },
  { status: 'completed',  label: 'Hoàn thành', icon: CheckCircle },
];

const fmtVND = (n) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
    .format(Number(n) || 0);

const fmtDate = (d) => d ? new Date(d).toLocaleString('vi-VN') : '—';

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [order, setOrder] = useState(null);
  const hold = useBookingHold(order?.holdExpiresAt);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const o = await bookingService.getOrder(orderId);
      setOrder(o);
    } catch (e) {
      setError(e?.normalized?.message || 'Không tải được đơn hàng');
    } finally {
      setIsLoading(false);
    }
  }, [orderId]);

  useEffect(() => { loadOrder(); }, [loadOrder]);

  const handleCancel = async () => {
    if (!window.confirm('Bạn có chắc muốn hủy đơn hàng này?')) return;
    setIsCancelling(true);
    try {
      const o = await bookingService.cancelOrder(orderId, 'User cancelled');
      setOrder(o);
      dispatch(showToast({ type: 'success', message: 'Đã hủy đơn hàng' }));
    } catch (e) {
      dispatch(showToast({ type: 'error', message: e?.normalized?.message || 'Không thể hủy đơn' }));
    } finally {
      setIsCancelling(false);
    }
  };

  if (isLoading) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-10 flex items-center justify-center">
        <Loader2 className="animate-spin text-blue-500" size={32} />
      </main>
    );
  }
  if (error || !order) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-10">
        <div className="bg-white border rounded-2xl p-8 text-center">
          <AlertCircle className="mx-auto text-red-500" size={48} />
          <h2 className="mt-4 text-xl font-bold">Không tải được đơn hàng</h2>
          <p className="mt-2 text-gray-500">{error}</p>
          <Button onClick={() => navigate('/orders')} className="mt-4">Về danh sách đơn</Button>
        </div>
      </main>
    );
  }

  const st = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
  const ps = PAYMENT_STATUS[order.paymentStatus] || PAYMENT_STATUS.pending;
  const StatusIcon = st.icon;

  // Timeline progress
  const stepIdx = order.status === 'cancelled' ? -1
    : order.status === 'completed' ? 2
    : ['confirmed', 'upcoming', 'completion_requested'].includes(order.status) ? 1
    : 0;

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Chi tiết đơn hàng</h1>
          <p className="text-sm text-gray-500">Mã: <span className="font-mono font-semibold">{order.orderCode}</span></p>
        </div>
        <button onClick={loadOrder} className="p-2 hover:bg-gray-100 rounded-lg" aria-label="Tải lại">
          <RefreshCw size={18} />
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* LEFT: service + timeline */}
        <div className="lg:col-span-2 space-y-4">
          {/* Service info */}
          <div className="bg-white border rounded-2xl p-6">
            <div className="flex gap-4">
              {order.serviceImage && (
                <img src={order.serviceImage} alt={order.serviceName}
                  className="w-28 h-28 rounded-xl object-cover flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold text-lg">{order.serviceName}</h2>
                <p className="text-sm text-gray-500 mt-1">Mã dịch vụ: <span className="font-mono">{order.serviceId}</span></p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  {order.checkIn && (
                    <div><span className="text-gray-500">Nhận:</span> <span className="font-medium">{order.checkIn}</span></div>
                  )}
                  {order.checkOut && (
                    <div><span className="text-gray-500">Trả:</span> <span className="font-medium">{order.checkOut}</span></div>
                  )}
                  {order.serviceDate && (
                    <div><span className="text-gray-500">Ngày:</span> <span className="font-medium">{order.serviceDate}</span></div>
                  )}
                  <div><span className="text-gray-500">Số lượng:</span> <span className="font-medium">{order.quantity}</span></div>
                  {order.guestsCount > 0 && (
                    <div><span className="text-gray-500">Khách:</span> <span className="font-medium">{order.guestsCount}</span></div>
                  )}
                  <div><span className="text-gray-500">Khách hàng:</span> <span className="font-medium">{order.guestName}</span></div>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white border rounded-2xl p-6">
            <h3 className="font-semibold mb-4">Trạng thái đơn</h3>
            {order.status === 'cancelled' ? (
              <div className="flex items-center gap-2 text-red-600">
                <XCircle size={20} /><span className="font-medium">Đơn hàng đã bị hủy</span>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                {TIMELINE.map((step, i) => {
                  const Icon = step.icon;
                  const reached = i <= stepIdx;
                  return (
                    <div key={step.status} className="flex-1 flex items-center">
                      <div className="flex flex-col items-center">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          reached ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-400'
                        }`}>
                          <Icon size={18} />
                        </div>
                        <p className={`text-xs mt-2 ${reached ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>
                          {step.label}
                        </p>
                      </div>
                      {i < TIMELINE.length - 1 && (
                        <div className={`flex-1 h-0.5 mx-2 ${i < stepIdx ? 'bg-blue-500' : 'bg-gray-200'}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Payment detail */}
          <div className="bg-white border rounded-2xl p-6">
            <h3 className="font-semibold mb-4">Thanh toán</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-600">Phương thức</span><span>{paymentMethodLabel(order.paymentMethod) || '—'}</span></div>
              {(order.cabinClass || order.cabin_class) && <div className="flex justify-between"><span className="text-gray-600">Hạng vé</span><span>{cabinClassLabel(order.cabinClass || order.cabin_class)}</span></div>}
              <div className="flex justify-between"><span className="text-gray-600">Đơn giá</span><span>{fmtVND(order.unitPrice)}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Tạm tính</span><span>{fmtVND(order.subtotal)}</span></div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Giảm giá {order.voucherId ? '(voucher)' : ''}</span>
                  <span>−{fmtVND(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-base pt-2 border-t">
                <span>Tổng thanh toán</span>
                <span className="text-orange-500">{fmtVND(order.totalPrice)}</span>
              </div>
              {order.paidAt && (
                <div className="flex justify-between text-xs text-gray-500 mt-2">
                  <span>Thanh toán lúc</span><span>{fmtDate(order.paidAt)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-gray-500">
                <span>Tạo đơn lúc</span><span>{fmtDate(order.createdAt)}</span>
              </div>
              {order.cancelledAt && (
                <div className="flex justify-between text-xs text-red-500">
                  <span>Hủy lúc</span><span>{fmtDate(order.cancelledAt)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: status + actions */}
        <aside className="lg:col-span-1">
          <div className="bg-white border rounded-2xl p-6 sticky top-4 space-y-4">
            <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${st.bg} ${st.color}`}>
              <StatusIcon size={18} /><span className="font-semibold">{st.label}</span>
            </div>
            <span className={`inline-block text-xs px-3 py-1 rounded-full ${ps.bg} ${ps.color}`}>{orderPaymentLabel(order)}</span>

            <div className="space-y-2 pt-2">
              {hold.remaining && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                {hold.expired ? 'Đã hết thời gian giữ chỗ.' : 'Thời gian giữ chỗ còn ' + hold.remaining}
              </p>}
              {!hold.expired && (order.status === 'pending' || order.status === 'confirmed') && ['pending', 'failed'].includes(order.paymentStatus) && Number(order.totalPrice) > 0 && (
                <Link to={`/payment/${order.publicId}`}>
                  <Button size="lg" className="w-full"><Wallet size={16} className="mr-2" />Thanh toán</Button>
                </Link>
              )}
              {order.paymentStatus === 'submitted' && (
                <div className="text-sm text-blue-700 bg-blue-50 p-3 rounded-lg">
                  Đã gửi yêu cầu xác nhận. Vui lòng chờ admin/partner xác nhận.
                </div>
              )}
              {order.status === 'completed' && (
                <Link to={`/review/${order.publicId}`}>
                  <Button size="lg" variant="outline" className="w-full">Đánh giá</Button>
                </Link>
              )}
              {(order.status === 'pending' || order.status === 'confirmed') && (
                <Button size="lg" variant="outline" className="w-full text-red-600 border-red-200 hover:bg-red-50"
                  onClick={handleCancel} isLoading={isCancelling}>
                  Hủy đơn
                </Button>
              )}
              <OrderDocumentActions order={order} />
              <BookingCheckIn key={order.publicId} order={order} />
              <Link to="/support" className="flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">
                <MessageCircle size={14} />Liên hệ hỗ trợ
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
