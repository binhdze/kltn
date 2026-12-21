import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, XCircle, Clock, AlertCircle, ArrowLeft, RefreshCw, Home, Receipt } from 'lucide-react';
import { Button } from '../../components/common';
import { QRPaymentBox, BankTransferBox, MoMoPayBox } from '../../components/common';
import { paymentService, clearCartStorage } from '../../services/api';

export default function PaymentResultPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const initialTransactionId = location.state?.transactionId
    || searchParams.get('transactionId')
    || searchParams.get('orderCode')
    || searchParams.get('orderId')
    || null;
  const initialMethod = location.state?.method || 'qr';
  const initialPayment = location.state?.payment || null;
  const orderPublicId = location.state?.orderPublicId || searchParams.get('orderPublicId') || null;

  // totalPrice và appliedVoucher được truyền từ PaymentPage sau khi apply voucher.
  // Dùng thay vì payment.amount vì payment.amount có thể chưa reflect voucher discount.
  const totalPrice = location.state?.totalPrice
    || initialPayment?.amount
    || null;
  const appliedVoucher = location.state?.appliedVoucher || location.state?.bookingData?.appliedVoucher || null;

  const [payment, setPayment] = useState(initialPayment);
  const [status, setStatus] = useState(initialPayment?.status || 'pending');
  const [isLoading, setIsLoading] = useState(!initialPayment);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!initialTransactionId) {
      setError('Không tìm thấy mã giao d9ch.');
      setIsLoading(false);
      return;
    }
    if (initialPayment) return;

    let cancelled = false;
    setIsLoading(true);
    paymentService.getPaymentByTransaction(initialTransactionId)
      .then((res) => {
        if (cancelled) return;
        if (res?.success && res.data) {
          setPayment(res.data);
          setStatus(res.data.status || 'pending');
        } else {
          setError(res?.error || 'Không thể tải thông tin thanh toán');
        }
      })
      .catch((e) => setError(e?.message || 'Lỗi kết nối'))
      .finally(() => { if (!cancelled) setIsLoading(false); });

    return () => { cancelled = true; };
  }, [initialTransactionId, initialPayment]);

  useEffect(() => {
    const qsStatus = searchParams.get('status');
    if (qsStatus === 'cancelled' || qsStatus === 'CANCELLED') {
      setStatus('cancelled');
    } else if (qsStatus === 'PAID' || qsStatus === 'paid') {
      if (initialTransactionId) {
        paymentService.getPaymentByTransaction(initialTransactionId).then((res) => {
          if (res?.success && res.data) {
            setPayment(res.data);
            setStatus(res.data.status || 'pending');
          }
        });
      }
    }
  }, [searchParams, initialTransactionId]);

  const handlePaid = (p) => {
    setStatus('paid');
    setPayment(p);
    // Thanh toán thật sự thành công  → xóa cart draft (per-user scope)
    try {
      clearCartStorage();
    } catch (e) {
      console.warn('[PaymentResult] clearCartStorage failed:', e);
    }
  };
  const handleFailed = (p) => { setStatus('failed'); setPayment(p); };
  const handleExpire = () => setStatus('expired');
  const handleCancel = async () => {
    if (initialTransactionId) { try { await paymentService.cancelPayment(initialTransactionId, 'user-cancelled'); } catch {} }
    navigate('/orders');
  };
  const handleRetry = () => {
    navigate(orderPublicId ? `/payment/${orderPublicId}` : '/orders');
  };

  /**
   * Khi user ấn "Tôi đã thanh toán" trên QR/Bank/MoMo box:
   *   - KHÔNG tự ý mark paid (BE mới là source of truth)
   *   - Đưa user sang trang chi tiết đơn để theo dõi realtime
   *   - Tại detail page, polling sẽ tự cập nhật khi BE xác nhận
   *
   * Ưu tiên: publicId từ orderPublicId, fallback từ payment object, cuđi cùng từ query string.
   */
  const handleMarkedPaid = () => {
    const target = orderPublicId
      || payment?.orderPublicId
      || searchParams.get('orderPublicId')
      || null;
    if (target) {
      navigate(`/orders/${target}`);
    } else {
      // Không tìm được publicId  → fallback về list orders
      // (polling sẽ vẫn chạy nếu component cha giữ ref)
      navigate('/orders');
    }
  };

  if (isLoading) return <Layout><CenterSpinner /></Layout>;
  if (error) return <Layout><ErrorCard error={error} onBack={() => navigate('/orders')} /></Layout>;

  if (status === 'paid') return <Layout><SuccessCard payment={payment} orderPublicId={orderPublicId} navigate={navigate} totalPrice={totalPrice} /></Layout>;
  if (status === 'failed') return <Layout><FailCard onRetry={handleRetry} onBack={() => navigate('/orders')} /></Layout>;
  if (status === 'expired') return <Layout><ExpiredCard onRetry={handleRetry} onBack={() => navigate('/orders')} /></Layout>;
  if (status === 'cancelled') return <Layout><CancelledCard onRetry={handleRetry} onBack={() => navigate('/orders')} /></Layout>;

  if (!payment) return <Layout><ErrorCard error="Không tìm thấy giao d9ch" onBack={() => navigate('/orders')} /></Layout>;

  return (
    <div className="min-h-screen bg-[var(--color-neutral-50)] py-8">
      <div className="container mx-auto px-4 max-w-lg">
        <button onClick={() => navigate('/orders')} className="mb-4 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] flex items-center gap-2">
          <ArrowLeft size={18} />Đơn hàng của tôi
        </button>
        {initialMethod === 'qr' && (
          <QRPaymentBox
            transactionId={payment.transactionId}
            amount={totalPrice || payment.amount}
            qrCodeUrl={payment.qrCodeUrl}
            checkoutUrl={payment.checkoutUrl}
            orderId={payment.orderPublicId}
            orderCode={payment.orderCode}
            bankName={payment.bankName}
            bankAccount={payment.bankAccount}
            bankHolder={payment.bankHolder}
            transferContent={payment.transferContent}
            expiredAt={payment.expiredAt}
            appliedVoucher={appliedVoucher}
            onPaid={handlePaid}
            onFailed={handleFailed}
            onExpire={handleExpire}
            onCancel={handleCancel}
            onMarkedPaid={handleMarkedPaid}
          />
        )}
        {initialMethod === 'banking' && (
          <BankTransferBox
            transactionId={payment.transactionId}
            amount={totalPrice || payment.amount}
            qrCodeUrl={payment.qrCodeUrl}
            orderId={payment.orderPublicId}
            orderCode={payment.orderCode}
            bankName={payment.bankName}
            bankAccount={payment.bankAccount}
            bankHolder={payment.bankHolder}
            transferContent={payment.transferContent}
            expiredAt={payment.expiredAt}
            appliedVoucher={appliedVoucher}
            onPaid={handlePaid}
            onFailed={handleFailed}
            onExpire={handleExpire}
            onCancel={handleCancel}
            onMarkedPaid={handleMarkedPaid}
          />
        )}
        {initialMethod === 'momo' && (
          <MoMoPayBox
            transactionId={payment.transactionId}
            amount={totalPrice || payment.amount}
            qrCodeUrl={payment.qrCodeUrl}
            checkoutUrl={payment.checkoutUrl}
            orderId={payment.orderPublicId}
            orderCode={payment.orderCode}
            transferContent={payment.transferContent}
            expiredAt={payment.expiredAt}
            appliedVoucher={appliedVoucher}
            onPaid={handlePaid}
            onFailed={handleFailed}
            onExpire={handleExpire}
            onCancel={handleCancel}
            onMarkedPaid={handleMarkedPaid}
          />
        )}
      </div>
    </div>
  );
}

function Layout({ children }) {
  return <div className="min-h-screen bg-[var(--color-neutral-50)] flex items-center justify-center p-4">{children}</div>;
}
function CenterSpinner() {
  return <div className="text-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--color-brand)] mx-auto" /><p className="mt-4 text-[var(--color-text-secondary)]">Đang tải...</p></div>;
}
function ErrorCard({ error, onBack }) {
  return <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-xl">
    <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
    <h2 className="text-xl font-bold text-[var(--color-text-primary)] mb-2">Có lỗi xảy ra</h2>
    <p className="text-[var(--color-text-secondary)] mb-6">{error}</p>
    <Button onClick={onBack}>Về danh sách đơn</Button>
  </motion.div>;
}
function SuccessCard({ payment, orderPublicId, navigate, totalPrice }) {
  const displayAmount = totalPrice || payment?.amount;
  return <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-xl">
    <CheckCircle size={64} className="text-green-500 mx-auto mb-4" />
    <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">Thanh toán thành công!</h1>
    <p className="text-[var(--color-text-secondary)] mb-2">{payment?.transactionId ? `Mã giao dịch: ${payment.transactionId}` : 'Cảm ơn bạn đã thanh toán.'}</p>
    {displayAmount && <p className="text-3xl font-bold text-[var(--color-accent)] my-4">{fmtVND(displayAmount)}</p>}
    <div className="flex flex-col gap-3 mt-6">
      <Button onClick={() => navigate(`/orders/${orderPublicId || ''}`)} leftIcon={<Receipt size={16} />}>Xem chi tiết đơn hàng</Button>
      <Button variant="outline" onClick={() => navigate('/orders')}>Danh sách đơn</Button>
      <Button variant="outline" onClick={() => navigate('/')} leftIcon={<Home size={16} />}>Trang chủ</Button>
    </div>
  </motion.div>;
}
function FailCard({ onRetry, onBack }) {
  return <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-xl">
    <XCircle size={64} className="text-red-500 mx-auto mb-4" />
    <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">Thanh toán thất bại</h1>
    <p className="text-[var(--color-text-secondary)] mb-6">Vui lòng thử lại hoặc chọn phương thức khác.</p>
    <div className="flex flex-col gap-3"><Button onClick={onRetry} leftIcon={<RefreshCw size={16} />}>Thử lại</Button><Button variant="outline" onClick={onBack}>Về danh sách đơn</Button></div>
  </motion.div>;
}
function ExpiredCard({ onRetry, onBack }) {
  return <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-xl">
    <Clock size={64} className="text-yellow-500 mx-auto mb-4" />
    <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">Mã thanh toán đã hết hạn</h1>
    <p className="text-[var(--color-text-secondary)] mb-6">Vui lòng tạo lại thanh toán m:i.</p>
    <div className="flex flex-col gap-3"><Button onClick={onRetry} leftIcon={<RefreshCw size={16} />}>Tạo lại thanh toán</Button><Button variant="outline" onClick={onBack}>Về danh sách đơn</Button></div>
  </motion.div>;
}
function CancelledCard({ onRetry, onBack }) {
  return <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-xl">
    <XCircle size={64} className="text-[var(--color-text-tertiary)] mx-auto mb-4" />
    <h1 className="text-2xl font-bold text-[var(--color-text-primary)] mb-2">Thanh toán đã bị hủy</h1>
    <p className="text-[var(--color-text-secondary)] mb-6">Bạn có thể tạo lại thanh toán mới bất cứ lúc nào.</p>
    <div className="flex flex-col gap-3"><Button onClick={onRetry}>Tạo lại thanh toán</Button><Button variant="outline" onClick={onBack}>Về danh sách đơn</Button></div>
  </motion.div>;
}
function fmtVND(n) { return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(n) || 0); }
