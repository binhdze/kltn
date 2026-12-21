import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, Clock, Loader2, Building2, CheckCircle2 } from 'lucide-react';
import { paymentService } from '../../services/api';

const fmtVND = (n) => new Intl.NumberFormat('vi-VN', {
  style: 'currency', currency: 'VND', maximumFractionDigits: 0,
}).format(Number(n) || 0);

export default function BankTransferBox({
  transactionId, amount, qrCodeUrl, orderCode, orderId,
  bankName, bankAccount, bankHolder, transferContent, expiredAt,
  appliedVoucher,
  onCancel, onPaid, onFailed, onExpire, onMarkedPaid,
}) {
  const [copied, setCopied] = useState(null);
  const [status, setStatus] = useState('pending');
  const [timeLeft, setTimeLeft] = useState(() => computeTimeLeft(expiredAt));

  useEffect(() => {
    const id = setInterval(() => {
      const t = computeTimeLeft(expiredAt);
      setTimeLeft(t);
      if (t <= 0 && status === 'pending') { setStatus('expired'); onExpire?.(); }
    }, 1000);
    return () => clearInterval(id);
  }, [expiredAt, status, onExpire]);

  useEffect(() => {
    if (!transactionId) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await paymentService.checkPaymentStatus(transactionId);
        if (cancelled) return;
        if (res?.success && res.data) {
          const s = (res.data.status || '').toLowerCase();
          setStatus(s);
          if (s === 'paid') onPaid?.(res.data);
          else if (s === 'failed') onFailed?.(res.data);
        }
      } catch {}
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => { cancelled = true; clearInterval(id); };
  }, [transactionId, onPaid, onFailed]);

  function computeTimeLeft(exp) {
    if (!exp) return 900;
    return Math.max(0, Math.floor((new Date(exp).getTime() - Date.now()) / 1000));
  }

  const copy = (key, txt) => {
    navigator.clipboard.writeText(txt || '');
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white rounded-2xl shadow-lg overflow-hidden">
      <div className="bg-gradient-to-r from-[var(--color-brand)] to-[var(--color-brand-700)] text-white p-6 text-center">
        <Building2 size={32} className="mx-auto mb-2" />
        <h3 className="text-xl font-semibold mb-2">Chuyển khoản ngân hàng</h3>
        <p className="text-white/80 text-sm">Vui lòng chuyển đúng số tiền và nội dung để được xác nhận tự động</p>
      </div>

      <div className="p-6">
        {status === 'pending' && (
          <div className={`mb-4 inline-flex items-center gap-2 px-4 py-2 border rounded-full ${
            timeLeft < 60 ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'
          }`}>
            <Clock size={16} className={timeLeft < 60 ? 'text-red-600' : 'text-yellow-600'} />
            <span className={`text-sm font-medium ${timeLeft < 60 ? 'text-red-800' : 'text-yellow-800'}`}>
              Thời gian còn lại: <span className="font-bold">{fmtTime(timeLeft)}</span>
            </span>
          </div>
        )}

        <div className="bg-gray-50 rounded-xl p-5 mb-5 space-y-3 text-sm">
          <Row label="Ngân hàng" value={bankName} />
          <Row label="Chủ tài khoản" value={bankHolder} />
          <Row label="Số tài khoản" value={bankAccount} onCopy={() => copy('bankAccount', bankAccount)} copied={copied === 'bankAccount'} highlight />
          <Row label="Số tiền" value={fmtVND(amount)} highlight amount />
          <Row label="Nội dung chuyển khoản" value={transferContent} onCopy={() => copy('transferContent', transferContent)} copied={copied === 'transferContent'} required />
        </div>

        {qrCodeUrl && (
          <div className="flex justify-center mb-5">
            <div className="p-3 bg-white border-2 border-dashed border-gray-200 rounded-2xl">
              <img src={qrCodeUrl} alt="VietQR" className="w-44 h-44 object-contain" />
              <p className="text-xs text-gray-500 text-center mt-2">Quét QR bằng app ngân hàng</p>
            </div>
          </div>
        )}

        {status === 'paid' && <Banner msg="✓ Thanh toán thành công — đang chuyển hướng..." color="green" />}
        {status === 'failed' && <Banner msg="Thanh toán thất bại" color="red" />}
        {status === 'expired' && <Banner msg="⏱ Hết thời gian — vui lòng tạo thanh toán mới" color="yellow" />}

        {status === 'pending' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-5 text-sm text-yellow-800">
            <strong>Lưu ý:</strong> Nội dung chuyển khoản phải chính xác để hệ thống tự động xác nhận.
          </div>
        )}

        {status === 'pending' && (
          <div className="space-y-2">
            <button
              onClick={onMarkedPaid}
              className="w-full px-4 py-3 bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white font-medium rounded-xl hover:from-[#1FA850] hover:to-[#149245] flex items-center justify-center gap-2 shadow-sm"
            >
              <CheckCircle2 size={18} />
              Tôi đã chuyển khoản — Xem chi tiết
            </button>
            <button onClick={onCancel} className="w-full px-4 py-3 border-2 border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50">
              Hủy thanh toán
            </button>
          </div>
        )}
        {(status === 'expired' || status === 'failed') && (
          <button onClick={() => window.location.reload()} className="w-full px-4 py-3 bg-[var(--color-accent)] text-white font-medium rounded-xl hover:bg-[var(--color-accent-500)]">
            Tạo lại thanh toán
          </button>
        )}
      </div>

      <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 text-center">
        <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
          <Loader2 size={12} className="animate-spin" />
          Tự động kiểm tra giao dịch mỗi 5 giây
        </p>
      </div>
    </motion.div>
  );
}

function Row({ label, value, onCopy, copied, highlight, amount, required }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-gray-600">{label}{required && <span className="text-red-500">*</span>}:</span>
      <div className="flex items-center gap-2">
        <span className={`${amount ? 'text-[var(--color-accent)] font-bold text-base' : highlight ? 'font-mono font-semibold text-[var(--color-brand)]' : 'font-medium text-gray-900'}`}>
          {value}
        </span>
        {onCopy && (
          <button onClick={onCopy} className="p-1 hover:bg-gray-200 rounded" title="Sao chép">
            {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} className="text-gray-400" />}
          </button>
        )}
      </div>
    </div>
  );
}

function Banner({ msg, color }) {
  const styles = {
    green: 'bg-green-50 text-green-700 border-green-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    yellow: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  };
  return <div className={`mb-4 px-4 py-3 rounded-xl text-sm font-medium text-center border ${styles[color]}`}>{msg}</div>;
}
