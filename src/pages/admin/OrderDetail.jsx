import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ArrowLeft, CheckCircle, XCircle, RefreshCw, Mail, Phone, MapPin, DollarSign, Loader2,
  ShieldCheck, Wallet, Calendar, Users, BedDouble, Ticket, Building2, Hash,
} from 'lucide-react';
import { PageHeader, Button, StatusBadge, ConfirmDialog, Modal, ErrorState } from '../../components/common';
import { adminService } from '../../services/adminService';
import { bookingService } from '../../services/bookingService';
import { paymentService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { cabinClassLabel } from '../../utils/orderDisplay';

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value || 0);

const formatDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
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

const STATUS_ACTIONS = {
  confirmed: { label: 'Xác nhận đơn', color: 'blue', icon: CheckCircle, successMsg: 'Đã xác nhận đơn hàng' },
  cancelled: { label: 'Hủy đơn', color: 'red', icon: XCircle, successMsg: 'Đã hủy đơn hàng' },
};export default function AdminOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const currentUser = useSelector((s) => s.auth.user);
  const { execute } = useAsyncAction();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [order, setOrder] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, action: null });
  const [refundModal, setRefundModal] = useState(false);
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundReason, setRefundReason] = useState('');

  const fetchOrder = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await bookingService.getOrder(id);
      const o = data?.order || data?.data || data;
      setOrder(o);
      setRefundAmount(o?.totalPrice || o?.amount || 0);
    } catch (err) {
      setLoadError(err?.normalized?.message || err?.message || 'Không tải được đơn hàng');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchOrder();
  }, [id]);

  const handleVerifyPayment = async () => {
    if (!order) return;
    try {
      const payments = await paymentService.getPaymentByOrder(order.publicId || order.id);
      const attempts = Array.isArray(payments) ? payments : [];
      const isSubmitted = (order.paymentStatus || order.payment_status) === 'submitted';
      const pendingTxn = attempts.find((p) => p.status === 'pending')
        || (isSubmitted ? attempts.find((p) => p.status === 'failed') : null);
      if (!pendingTxn) {
        dispatch(showToast({ type: 'error', message: 'Không có payment pending nào để verify' }));
        return;
      }
      await execute({
        action: () => bookingService.adminVerifyPayment(pendingTxn.transactionId, 'Admin xác nhận thanh toán'),
        successMessage: 'Đã xác nhận thanh toán',
        errorMessage: 'Verify payment thất bại',
        onSuccess: () => fetchOrder(),
      });
    } catch (e) {
      const code = e?.normalized?.code;
      const msg = e?.normalized?.message || e?.message || 'Lỗi';
      let hint = '';
      if (code === 'VOUCHER_EXHAUSTED') hint = ' (Voucher đã hết lượt — vào Admin → Vouchers để tăng quantity)';
      else if (code === 'VOUCHER_NOT_FOUND') hint = ' (Voucher không tồn tại — voucher tham chiếu đã bị xoá)';
      else if (code === 'ORDER_NOT_PAID' || msg.includes('NOT_PAID')) hint = ' (Đơn chưa ở trạng thái paid)';
      else if (code === 'PAYMENT_NOT_FOUND') hint = ' (Không tìm thấy giao dịch)';
      dispatch(showToast({ type: 'error', message: msg + hint }));
    }
  };

  const handleCompleteOrder = async () => {
    if (!order) return;
    if (!window.confirm('Hoàn thành đơn sẽ cộng tiền vào ví Partner. Tiếp tục?')) return;
    await execute({
      action: () => bookingService.adminCompleteOrder(order.publicId || order.id),
      successMessage: 'Đã hoàn thành đơn + cộng tiền ví Partner',
      errorMessage: 'Hoàn thành đơn thất bại',
      onSuccess: (res) => {
        if (res?.data?.order) setOrder(res.data.order);
        else fetchOrder();
      },
    });
  };

  const handleAction = async (action) => {
    setConfirmDialog({ open: false, action: null });
    if (!order) return;
    const actionMeta = STATUS_ACTIONS[action];
    if (!actionMeta) return;
    await execute({
      action: () => adminService.updateOrder(order.publicId || order.id || id, { status: action }),
      successMessage: actionMeta.successMsg,
      errorMessage: 'Cập nhật trạng thái thất bại',
      onSuccess: (res) => {
        const updated = res?.data || res?.order || res || { ...order, status: action };
        setOrder(updated);
      },
    });
  };

  const handleRefund = async () => {
    if (!order || !refundAmount || refundAmount <= 0) {
      dispatch(showToast({ type: 'error', message: 'Vui lòng nhập số tiền hoàn hợp lệ' }));
      return;
    }
    if (!refundReason.trim() || refundReason.trim().length < 5) {
      dispatch(showToast({ type: 'error', message: 'Lý do hoàn tiền phải có ít nhất 5 ký tự' }));
      return;
    }
    await execute({
      action: () => adminService.createRefund({
        orderPublicId: order.publicId || order.id || id,
        orderId: order.publicId || order.id || id,
        amount: Number(refundAmount),
        reason: refundReason,
      }),
      successMessage: 'Đã gửi yêu cầu hoàn tiền',
      errorMessage: 'Tạo yêu cầu hoàn tiền thất bại',
      onSuccess: () => {
        setRefundModal(false);
        setRefundReason('');
        fetchOrder();
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
      </div>
    );
  }
  if (loadError) return <ErrorState title="Không tải được đơn hàng" message={loadError} onRetry={fetchOrder} />;
  if (!order) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Không tìm thấy đơn hàng</p>
        <Link to="/admin/orders" className="text-[#0A68FF] hover:underline mt-2 inline-block">← Quay lại danh sách</Link>
      </div>
    );
  }

  const o = order;
  const serviceName = o.serviceName || o.service_name || o.service?.name || '—';
  const serviceType = o.serviceType || o.service_type || o.service?.type || '—';
  const partnerName = o.partnerName || o.partner_name || o.partner?.name || '—';
  const userName = o.userName || o.user_name || o.user?.name || o.guestName || o.guest_name || '—';
  const userEmail = o.userEmail || o.user_email || o.user?.email || o.guestEmail || o.guest_email || '';
  const userPhone = o.userPhone || o.user_phone || o.user?.phone || o.guestPhone || o.guest_phone || '';
  const guestAddress = o.guestAddress || o.guest_address || o.user?.address || o.user_address || '';
  const totalAmount = o.totalPrice || o.total_price || o.totalAmount || o.amount || 0;
  const subtotal = o.subtotal || (o.unitPrice && o.quantity ? (o.unitPrice || o.unit_price) * (o.quantity || 1) * (o.nights || 1) : 0);
  const discount = o.discountAmount || o.discount_amount || 0;
  const isHotel = serviceType === 'hotel';
  const isTour = serviceType === 'tour' || serviceType === 'activity' || serviceType === 'combo';
  const paymentMethodLabel = PAYMENT_METHOD_LABELS[o.paymentMethod || o.payment_method] || o.paymentMethod || o.payment_method || 'Chưa rõ';
  const unitPrice = o.unitPrice || o.unit_price || 0;
  const quantity = o.quantity || 1;
  const nights = o.nights || 1;
  const roomType = o.roomType || o.room_type || '';
  const adultsCount = o.adultsCount || o.adults_count || 0;
  const childrenCount = o.childrenCount || o.children_count || 0;
  const guestsCount = o.guestsCount || o.guests_count || 0;
  const checkIn = o.checkIn || o.check_in || null;
  const checkOut = o.checkOut || o.check_out || null;
  const paidAt = o.paidAt || o.paid_at || null;
  const cancelledAt = o.cancelledAt || o.cancelled_at || null;
  const updatedAt = o.updatedAt || o.updated_at || null;
  const orderStatus = o.status || 'pending';
  const paymentStatus = o.paymentStatus || o.payment_status || 'pending';

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/admin/orders')} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={20} />
        </button>
        <PageHeader
          title={`Đơn hàng #${o.orderCode || o.order_code || o.id}`}
          subtitle={`Tạo lúc ${formatDateTime(o.createdAt || o.created_at)} · Cập nhật bởi ${currentUser?.name || 'Admin'}`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cột trái: thông tin dịch vụ + thanh toán */}
        <div className="lg:col-span-2 space-y-6">

          {/* Service info */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 inline-flex items-center gap-2">
                <Building2 size={18} /> Thông tin dịch vụ
              </h3>
              <StatusBadge status={o.status} />
            </div>
            <div className="space-y-3">
              <Row label="Tên dịch vụ" value={serviceName} />
              <Row label="Loại dịch vụ" value={
                <span className="inline-block bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs capitalize">
                  {serviceType}
                </span>
              } />
              <Row label="Đối tác" value={partnerName} />
              {o.serviceDate && <Row label="Ngày sử dụng" value={formatDate(o.serviceDate)} />}
              {isHotel && checkIn && (
                <>
                  <Row label="Nhận phòng" value={formatDate(checkIn)} />
                  <Row label="Trả phòng" value={formatDate(checkOut)} />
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
                  label={`Giảm giá${(o.voucherCode || o.voucher_code) ? ` (${o.voucherCode || o.voucher_code})` : ''}`}
                  value={<span className="text-green-600">-{formatCurrency(discount)}</span>}
                />
              )}
              <div className="pt-3 border-t border-gray-200">
                <Row
                  label={<span className="font-semibold text-gray-900">Tổng thanh toán</span>}
                  value={<span className="font-bold text-[#0A68FF] text-xl">{formatCurrency(totalAmount)}</span>}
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
                value={<StatusBadge status={paymentStatus} label={paymentStatus || 'Chờ thanh toán'} />}
              />
              {paidAt && <Row label="Thời điểm thanh toán" value={formatDateTime(paidAt)} />}
            </div>
          </div>

          {/* Customer info */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-4 inline-flex items-center gap-2">
              <Users size={18} /> Thông tin khách đặt
            </h3>
            <div className="space-y-3 text-sm">
              <Row label="Tên khách" value={o.guestName || o.guest_name || userName} />
              <Row
                label="Email"
                value={
                  (o.guestEmail || o.guest_email || userEmail) ? (
                    <a href={`mailto:${o.guestEmail || o.guest_email || userEmail}`} className="text-[#0A68FF] hover:underline inline-flex items-center gap-1">
                      <Mail size={14} /> {o.guestEmail || o.guest_email || userEmail}
                    </a>
                  ) : '—'
                }
              />
              <Row
                label="Số điện thoại"
                value={
                  (o.guestPhone || o.guest_phone || userPhone) ? (
                    <a href={`tel:${o.guestPhone || o.guest_phone || userPhone}`} className="text-[#0A68FF] hover:underline inline-flex items-center gap-1">
                      <Phone size={14} /> {o.guestPhone || o.guest_phone || userPhone}
                    </a>
                  ) : '—'
                }
              />
              {guestAddress && (
                <Row
                  label="Địa chỉ"
                  value={
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={14} /> {guestAddress}
                    </span>
                  }
                />
              )}
            </div>
          </div>

          {/* User account */}
          {(userName !== (o.guestName || o.guest_name || '—')) && (
            <div className="bg-blue-50 rounded-xl p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-4 inline-flex items-center gap-2">
                <Hash size={18} /> Tài khoản user đặt
              </h3>
              <div className="space-y-3 text-sm">
                <Row label="User ID" value={o.userId || o.user_id || '—'} />
                <Row label="Họ tên" value={userName} />
                {userEmail && <Row label="Email" value={userEmail} />}
                {userPhone && <Row label="SĐT" value={userPhone} />}
              </div>
            </div>
          )}
        </div>

        {/* Cột phải: actions */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-4">Hành động</h3>
            <div className="space-y-2">
              {(paymentStatus === 'pending' || paymentStatus === 'submitted') && (
                <Button
                  onClick={handleVerifyPayment}
                  className="w-full bg-cyan-500 hover:bg-cyan-600 justify-center"
                >
                  <ShieldCheck size={18} /> Xác nhận thanh toán (verify)
                </Button>
              )}
              {orderStatus === 'pending' && (
                <Button
                  onClick={() => setConfirmDialog({ open: true, action: 'confirmed' })}
                  className="w-full bg-blue-500 hover:bg-blue-600 justify-center"
                >
                  <CheckCircle size={18} /> Xác nhận đơn
                </Button>
              )}
              {orderStatus === 'completion_requested' && (
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-xs text-purple-800 mb-2">
                  🔔 Đối tác đã yêu cầu hoàn thành đơn này. Xác nhận để cộng tiền vào ví Partner.
                </div>
              )}
              {(orderStatus === 'completion_requested' || orderStatus === 'confirmed' || orderStatus === 'upcoming') && paymentStatus === 'paid' && (
                <Button
                  onClick={handleCompleteOrder}
                  className="w-full bg-green-500 hover:bg-green-600 justify-center"
                >
                  <Wallet size={18} /> {orderStatus === 'completion_requested' ? 'Duyệt hoàn thành (cộng ví)' : 'Hoàn thành đơn (cộng ví Partner)'}
                </Button>
              )}
              {!['completed', 'completion_requested', 'cancelled', 'refund_pending', 'refunded'].includes(orderStatus) && (
                <Button
                  onClick={() => setConfirmDialog({ open: true, action: 'cancelled' })}
                  className="w-full bg-red-500 hover:bg-red-600 justify-center"
                >
                  <XCircle size={18} /> Hủy đơn
                </Button>
              )}
              {!['cancelled', 'refund_pending', 'refunded'].includes(orderStatus) && (
                <Button
                  onClick={() => setRefundModal(true)}
                  className="w-full bg-gray-100 text-gray-700 hover:bg-gray-200 justify-center"
                >
                  <RefreshCw size={18} /> Hoàn tiền
                </Button>
              )}
              {orderStatus === 'refund_pending' && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                  ⏳ Đang chờ xử lý hoàn tiền
                </div>
              )}
              {orderStatus === 'completed' && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
                  ✅ Đã hoàn thành — ví Partner đã được cộng tiền.
                </div>
              )}
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-gray-900 mb-4 inline-flex items-center gap-2">
              <Calendar size={18} /> Lịch sử
            </h3>
            <div className="space-y-3 text-sm">
              <Row label="Tạo đơn" value={formatDateTime(o.createdAt || o.created_at)} />
              <Row label="Cập nhật" value={formatDateTime(updatedAt)} />
              {paidAt && <Row label="Thanh toán" value={formatDateTime(paidAt)} />}
              {cancelledAt && <Row label="Huỷ đơn" value={formatDateTime(cancelledAt)} />}
              {(o.cancelReason || o.cancel_reason) && <Row label="Lý do huỷ" value={o.cancelReason || o.cancel_reason} />}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmDialog.open}
        onClose={() => setConfirmDialog({ open: false, action: null })}
        onConfirm={() => handleAction(confirmDialog.action)}
        title="Cập nhật trạng thái"
        message={`Bạn có chắc muốn chuyển trạng thái đơn hàng sang "${confirmDialog.action}"?`}
        variant={confirmDialog.action === 'cancelled' ? 'danger' : 'info'}
        confirmText="Xác nhận"
      />

      <Modal isOpen={refundModal} onClose={() => setRefundModal(false)} title="Yêu cầu hoàn tiền" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Số tiền hoàn (VND)</label>
            <input
              type="number"
              value={refundAmount}
              onChange={(e) => setRefundAmount(Number(e.target.value))}
              max={totalAmount}
              min={1}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF]"
            />
            <p className="text-xs text-gray-500 mt-1">Tối đa: {formatCurrency(totalAmount)}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Lý do hoàn tiền <span className="text-red-500">*</span>
            </label>
            <textarea
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              rows={3}
              placeholder="Nhập lý do hoàn tiền (tối thiểu 5 ký tự)..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF]"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setRefundModal(false)} className="flex-1">Hủy</Button>
            <Button onClick={handleRefund} className="flex-1">
              <DollarSign size={16} /> Xác nhận hoàn
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between text-sm gap-3">
      <span className="text-gray-500 shrink-0">{label}</span>
      <span className="font-medium text-gray-900 text-right">{value}</span>
    </div>
  );
}
