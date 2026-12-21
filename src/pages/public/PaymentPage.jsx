import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  QrCode, Building2, CheckCircle, AlertCircle, Clock, Copy, Check, Loader2,
  CreditCard, Wallet, ArrowLeft, Info
} from 'lucide-react';
import { Button } from '../../components/common';
import { bookingService, paymentService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';
import useBookingHold from '../../utils/useBookingHold';
import { apiMediaUrl } from '../../services/httpClient';

const PAYMENT_METHODS = [
  { id: 'qr', name: 'Quét mã QR', icon: QrCode, description: 'Quét QR bằng app ngân hàng hoặc ví điện tử' },
  { id: 'momo', name: 'Ví MoMo', icon: Wallet, description: 'Thanh toán qua ví MoMo' },
  { id: 'banking', name: 'Chuyển khoản ngân hàng', icon: Building2, description: 'Chuyển khoản thủ công qua ngân hàng' },
  { id: 'vnpay', name: 'VNPay', icon: CreditCard, description: 'Thanh toán bảo mật qua cổng VNPay' },
];

const fmtVND = (n) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
    .format(Number(n) || 0);

/**
 * PaymentPage — flow thanh toán thật (single item only — không cần QR cho cart-multi).
 *
 * URL: /payment/:orderPublicId
 *   - Lấy orderId từ URL params
 *   - Load order qua bookingService.getOrder(orderPublicId)
 *   - Nếu order chưa có payment → gọi paymentService.initiatePayment()
 *   - Render QR từ qrCodeUrl (nếu provider trả) hoặc VietQR từ bank info
 *   - User bấm "Tôi đã thanh toán" → bookingService.submitPayment(orderId)
 *     → paymentStatus chuyển SUBMITTED, đợi admin verify
 *
 * Status hiển thị:
 *   paymentStatus=pending    → "Chờ thanh toán" + nút "Tôi đã thanh toán"
 *   paymentStatus=submitted  → "Đã gửi yêu cầu xác nhận"
 *   paymentStatus=paid       → "Đã thanh toán" + nút "Xem đơn hàng"
 *   status=completed         → "Đơn hoàn thành"
 */
export default function PaymentPage() {
  const { orderPublicId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const incomingOrder = location.state?.order;
  const incomingPayment = location.state?.payment;
  const incomingMethod = location.state?.method;
  const [order, setOrder] = useState(incomingOrder || null);
  const hold = useBookingHold(order?.holdExpiresAt);
  const [payment, setPayment] = useState(incomingPayment || null);
  const [selectedMethod, setSelectedMethod] = useState(incomingMethod || incomingOrder?.paymentMethod || 'qr');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSubmittingConfirm, setIsSubmittingConfirm] = useState(false);
  const [error, setError] = useState('');
  const [failedQr, setFailedQr] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  // ============ Load order + payment on mount ============
  useEffect(() => {
    if (!orderPublicId) {
      setError('Thiếu mã đơn hàng');
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        await Promise.resolve();
        if (cancelled) return;
        const current = incomingOrder?.publicId === orderPublicId
          ? incomingOrder
          : await bookingService.getOrder(orderPublicId);
        if (cancelled) return;
        if (!current?.publicId) throw new Error('Không tìm thấy đơn hàng');
        setOrder(current);
        setPayment(incomingPayment || null);
        if (!incomingPayment && current.status !== 'cancelled' && ['pending', 'failed', 'partial'].includes(current.paymentStatus)
          && Number(current.totalPrice) > 0) {
          const method = incomingMethod || current.paymentMethod || 'qr';
          setSelectedMethod(method);
          setIsProcessing(true);
          const nextPayment = await paymentService.initiatePayment(orderPublicId, { method });
          if (cancelled) return;
          if (!nextPayment?.transactionId) throw new Error('Không thể tạo mã thanh toán');
          setPayment(nextPayment);
        }
      } catch (e) {
        if (cancelled) return;
        setError(e?.normalized?.message || e?.message || 'Không thể tải thông tin thanh toán');
      } finally {
        if (!cancelled) setIsProcessing(false);
      }
    })();
    return () => { cancelled = true; };
  }, [orderPublicId, incomingOrder, incomingPayment, incomingMethod]);

  // Auto-refresh mỗi 10s nếu paymentStatus=submitted (đợi admin verify)
  useEffect(() => {
    if (order?.paymentStatus !== 'submitted') return;
    const t = setInterval(() => setRefreshTick((n) => n + 1), 10000);
    return () => clearInterval(t);
  }, [order?.paymentStatus]);

  useEffect(() => {
    if (refreshTick === 0) return;
    let cancelled = false;
    bookingService.getOrder(orderPublicId)
      .then((o) => { if (!cancelled) setOrder(o); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [refreshTick, orderPublicId]);

  const qrSrc = apiMediaUrl(payment?.qrCodeUrl);
  const showQr = Boolean(qrSrc && failedQr !== qrSrc);
  const demoPayment = payment?.provider === 'demo';
  const manualPayment = !payment?.checkoutUrl && (demoPayment || Boolean(payment?.bankAccount));
  const canReport = !isProcessing && manualPayment && Boolean(payment?.transactionId)
    && (demoPayment ? showQr : Boolean(payment?.bankAccount));

  const handleCopy = async (text, field) => {
    try {
      await navigator.clipboard.writeText(String(text));
      setCopiedField(field);
      setTimeout(() => setCopiedField(''), 1500);
    } catch {
      dispatch(showToast({ type: 'info', message: text }));
    }
  };

  const handleChangeMethod = async (methodId) => {
    if (isProcessing || isSubmittingConfirm) return;
    if (methodId === selectedMethod && payment && !error && !failedQr) return;
    setSelectedMethod(methodId);
    setIsProcessing(true);
    setError('');
    setFailedQr('');
    setPayment(null);
    try {
      if (
        payment?.transactionId
        && ['pending', 'processing'].includes(String(payment.status || '').toLowerCase())
        && payment.method !== methodId
      ) {
        await paymentService.cancelPayment(payment.transactionId, 'switch-payment-method');
      }
      const p = await paymentService.initiatePayment(orderPublicId, { method: methodId });
      if (!p?.transactionId) throw new Error('Không thể tạo mã thanh toán');
      setPayment(p);
    } catch (e) {
      setError(e?.normalized?.message || e?.message || 'Không thể đổi phương thức');
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * User bấm "Tôi đã thanh toán" → bookingService.submitPayment
   * Idempotent: nếu đã submitted/paid thì trả về trạng thái cũ, không tạo thêm transaction.
   * Fallback: dùng order.publicId từ state nếu URL param bị mất (tránh gọi /orders/undefined/payment-submitted).
   */
  const handleConfirmPaid = async () => {
    const targetId = orderPublicId || order?.publicId;
    if (!targetId) {
      setError('Thiếu mã đơn hàng. Vui lòng quay lại giỏ hàng và thử lại.');
      return;
    }
    setIsSubmittingConfirm(true);
    setError('');
    try {
      const updated = await bookingService.submitPayment(targetId);
      setOrder(updated);
      dispatch(showToast({
        type: 'success',
        message: 'Đã gửi yêu cầu xác nhận thanh toán. Vui lòng chờ quản trị viên xác nhận.',
      }));
    } catch (e) {
      setError(e?.normalized?.message || e?.message || 'Không thể gửi yêu cầu');
    } finally {
      setIsSubmittingConfirm(false);
    }
  };

  if (error && !order) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white border rounded-2xl p-8 text-center">
          <AlertCircle className="mx-auto text-red-500" size={48} />
          <h2 className="mt-4 text-xl font-bold">Không thể tải đơn hàng</h2>
          <p className="mt-2 text-gray-500">{error}</p>
          <div className="mt-4 flex gap-2 justify-center">
            <Button variant="outline" onClick={() => navigate('/')}>Về trang chủ</Button>
            <Button onClick={() => navigate('/orders')}>Xem đơn hàng của tôi</Button>
          </div>
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-10 flex items-center justify-center">
        <Loader2 className="animate-spin text-blue-500" size={32} />
      </main>
    );
  }

  const ps = order.paymentStatus; // pending|submitted|paid|refunded|failed
  const status = order.status; // pending|confirmed|upcoming|completed|cancelled
  const canPay = !hold.expired && status !== 'cancelled' && status !== 'completed'
    && ['pending', 'failed', 'partial'].includes(ps) && Number(order.totalPrice) > 0;

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(`/orders/${order.publicId}`)} className="p-2 hover:bg-gray-100 rounded-lg" aria-label="Về chi tiết đơn">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold">Thanh toán đơn hàng</h1>
          <p className="text-sm text-gray-500">Mã đơn: <span className="font-mono font-semibold">{order.orderCode}</span></p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* LEFT: payment details */}
        <div className="lg:col-span-2 space-y-4">
          {hold.remaining && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              {hold.expired ? 'Đã hết thời gian giữ chỗ. Vui lòng chọn lại dịch vụ.' : 'Thời gian giữ chỗ còn ' + hold.remaining}
            </div>
          )}
          {/* Status banner */}
          {ps === 'paid' && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-6 flex items-center gap-3">
              <CheckCircle className="text-green-600 flex-shrink-0" size={32} />
              <div>
                <p className="font-semibold text-green-800">Đã thanh toán thành công</p>
                <p className="text-sm text-green-700">Hệ thống đã ghi nhận thanh toán của bạn.</p>
              </div>
            </div>
          )}
          {ps === 'submitted' && (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6 flex items-center gap-3">
              <Clock className="text-blue-600 flex-shrink-0" size={32} />
              <div>
                <p className="font-semibold text-blue-800">Đã gửi yêu cầu xác nhận thanh toán</p>
                <p className="text-sm text-blue-700">Vui lòng chờ quản trị viên xác nhận. Trang sẽ tự cập nhật.</p>
              </div>
            </div>
          )}
          {status === 'completed' && (
            <div className="bg-purple-50 border border-purple-200 rounded-2xl p-6 flex items-center gap-3">
              <CheckCircle className="text-purple-600 flex-shrink-0" size={32} />
              <div>
                <p className="font-semibold text-purple-800">Đơn hàng đã hoàn thành</p>
                <p className="text-sm text-purple-700">Cảm ơn bạn đã sử dụng dịch vụ VinTravel.</p>
              </div>
            </div>
          )}
          {status === 'cancelled' && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-center gap-3">
              <AlertCircle className="text-red-600 flex-shrink-0" size={32} />
              <div>
                <p className="font-semibold text-red-800">Đơn hàng đã bị hủy</p>
              </div>
            </div>
          )}

          {/* QR + bank info */}
          {canPay && (
            <div className="bg-white border rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold">Thông tin thanh toán</h2>
                {payment?.expiredAt && (
                  <span className="text-xs text-gray-500">
                    Hết hạn: {new Date(payment.expiredAt).toLocaleString('vi-VN')}
                  </span>
                )}
              </div>

              {demoPayment && (
                <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  Thanh toán mẫu. Mã chỉ dùng để trình diễn, không chuyển tiền.
                </p>
              )}
              {showQr ? (
                <div className="flex flex-col items-center">
                  <div className="bg-white p-4 rounded-xl border">
                    <img src={qrSrc} alt={demoPayment ? "Mã QR minh họa" : "QR thanh toán"} className="w-64 h-64" onError={() => setFailedQr(qrSrc)} />
                  </div>
                  <p className="text-sm text-gray-500 mt-3 text-center">
                    {demoPayment ? 'Mã đơn: ' + order.orderCode : 'Quét mã bằng ứng dụng ngân hàng.'}
                  </p>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  {isProcessing ? (
                    <Loader2 className="animate-spin mx-auto" size={28} />
                  ) : error && !payment ? (
                    <Button variant="outline" onClick={() => handleChangeMethod(selectedMethod)}>
                      Thử tạo thanh toán lại
                    </Button>
                  ) : payment?.checkoutUrl ? <p>Sử dụng liên kết thanh toán bên dưới.</p>
                    : qrSrc ? (
                      <div className="space-y-2">
                        <p>{payment?.bankAccount ? 'Không tải được QR. Bạn có thể dùng thông tin chuyển khoản bên dưới.' : 'Không tải được ảnh QR.'}</p>
                        <Button variant="outline" onClick={() => handleChangeMethod(selectedMethod)}>Tải lại mã</Button>
                      </div>
                    ) : !payment?.bankAccount && <p>Chưa có thông tin thanh toán.</p>}
                </div>
              )}

              {payment?.checkoutUrl && (
                <div className="mt-5">
                  <a
                    href={payment.checkoutUrl}
                    className="w-full inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
                  >
                    Mở cổng {selectedMethod === 'momo' ? 'MoMo' : selectedMethod === 'vnpay' ? 'VNPay' : 'thanh toán'}
                  </a>
                  <p className="mt-2 text-center text-xs text-gray-500">
                    Trạng thái đơn sẽ tự cập nhật sau khi cổng thanh toán gửi xác nhận bảo mật.
                  </p>
                </div>
              )}

              {/* Bank info (nếu không có QR — chuyển khoản tay) */}
              {(payment?.bankName || payment?.bankAccount) && (
                <div className="mt-6 bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
                  <p className="font-semibold text-gray-800 mb-2">Hoặc chuyển khoản thủ công:</p>
                  {payment.bankName && (
                    <Row label="Ngân hàng" value={payment.bankName} />
                  )}
                  {payment.bankAccount && (
                    <Row label="Số tài khoản" value={payment.bankAccount} copyable onCopy={() => handleCopy(payment.bankAccount, 'bankAccount')} copied={copiedField === 'bankAccount'} />
                  )}
                  {payment.bankHolder && (
                    <Row label="Chủ tài khoản" value={payment.bankHolder} />
                  )}
                  {(payment.transferContent || order.orderCode) && (
                    <Row label="Nội dung CK" value={payment.transferContent || order.orderCode} copyable
                      onCopy={() => handleCopy(payment.transferContent || order.orderCode, 'content')}
                      copied={copiedField === 'content'} />
                  )}
                  <Row label="Số tiền" value={fmtVND(order.totalPrice)} highlight />
                </div>
              )}

              {/* Confirm button */}
              <div className="mt-6 space-y-3">
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>
                )}
                {canReport && (
                  <Button onClick={handleConfirmPaid} isLoading={isSubmittingConfirm} size="lg" className="w-full">
                    <CheckCircle size={18} className="mr-2" /> {demoPayment ? 'Báo thanh toán mẫu' : 'Tôi đã thanh toán'}
                  </Button>
                )}
                {canReport && (
                  <p className="text-xs text-gray-500 text-center">
                    <Info size={12} className="inline mr-1" />
                    {demoPayment
                      ? 'Quản trị viên sẽ xác nhận giao dịch mẫu trong cổng quản trị.'
                      : 'Sau khi chuyển khoản, gửi thông báo để quản trị viên đối chiếu giao dịch.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Action khi đã paid */}
          {ps === 'paid' && (
            <div className="bg-white border rounded-2xl p-6 flex flex-col gap-3">
              <Button onClick={() => navigate(`/order-success/${order.publicId}`)} size="lg">
                Xem phiếu đặt chỗ
              </Button>
            </div>
          )}

          {/* Method selector */}
          {canPay && (
            <div className="bg-white border rounded-2xl p-6">
              <h3 className="font-semibold mb-3">Đổi phương thức thanh toán</h3>
              <div className="grid sm:grid-cols-2 gap-2">
                {PAYMENT_METHODS.map((m) => {
                  const Icon = m.icon;
                  const selected = selectedMethod === m.id;
                  return (
                    <button key={m.id} type="button" onClick={() => handleChangeMethod(m.id)}
                      disabled={isProcessing || isSubmittingConfirm}
                      className={`p-3 border rounded-lg text-left transition-colors text-sm ${
                        selected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                      }`}>
                      <div className="flex items-center gap-2">
                        <Icon size={16} className={selected ? 'text-blue-500' : 'text-gray-400'} />
                        <span className={selected ? 'text-blue-600 font-medium' : ''}>{m.name}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: order summary */}
        <aside className="lg:col-span-1">
          <div className="bg-white border rounded-2xl p-6 sticky top-4">
            <h3 className="font-semibold mb-3">Thông tin đơn</h3>
            <div className="space-y-2 text-sm">
              <Row label="Dịch vụ" value={order.serviceName} />
              <Row label="Mã đơn" value={order.orderCode} />
              <Row label="Khách" value={order.guestName} />
              <Row label="Số lượng" value={order.quantity} />
              {order.guestsCount && <Row label="Số khách" value={order.guestsCount} />}
              {order.checkIn && <Row label="Nhận phòng" value={order.checkIn} />}
              {order.checkOut && <Row label="Trả phòng" value={order.checkOut} />}
              {order.serviceDate && <Row label="Ngày sử dụng" value={order.serviceDate} />}
              <div className="pt-2 mt-2 border-t space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Đơn giá</span>
                  <span>{fmtVND(order.unitPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tạm tính</span>
                  <span>{fmtVND(order.subtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Giảm giá</span>
                    <span>−{fmtVND(order.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-base pt-2 border-t">
                  <span>Tổng</span>
                  <span className="text-orange-500">{fmtVND(order.totalPrice)}</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}

function Row({ label, value, copyable, onCopy, copied, highlight }) {
  return (
    <div className="flex justify-between items-center gap-2">
      <span className={highlight ? 'font-semibold' : 'text-gray-600'}>{label}</span>
      <span className={`flex items-center gap-1 font-mono ${highlight ? 'font-semibold text-orange-600' : ''}`}>
        {value}
        {copyable && (
          <button type="button" onClick={onCopy}
            className="ml-1 p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-blue-600"
            aria-label={`Sao chép ${label}`}>
            {copied ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
          </button>
        )}
      </span>
    </div>
  );
}
