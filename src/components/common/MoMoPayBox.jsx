import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, Clock, Loader2, Smartphone, CheckCircle2 } from 'lucide-react';
import { paymentService } from '../../services/api';

const fmtVND = (n) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(n) || 0);

export default function MoMoPayBox({ transactionId, amount, qrCodeUrl, checkoutUrl, orderCode, orderId, transferContent, expiredAt, appliedVoucher, onCancel, onPaid, onFailed, onExpire, onMarkedPaid }) {
  const [copied, setCopied] = useState(false);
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
    const id = setInterval(poll, 3000);
    return () => { cancelled = true; clearInterval(id); };
  }, [transactionId, onPaid, onFailed]);

  function computeTimeLeft(exp) {
    if (!exp) return 900;
    return Math.max(0, Math.floor((new Date(exp).getTime() - Date.now()) / 1000));
  }

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white rounded-2xl shadow-lg overflow-hidden">
      <div className="bg-gradient-to-r from-[#A50064] to-[#D5008F] text-white p-6 text-center">
        <Smartphone size={32} className="mx-auto mb-2" />
        <h3 className="text-xl font-semibold mb-2">Thanh toán qua MoMo</h3>
        <p className="text-white/80 text-sm">Quét QR hoặc mx app MoMo</p>
      </div>
      <div className="p-6">
        {status === 'pending' && (
          <div className={`mb-4 inline-flex items-center gap-2 px-4 py-2 border rounded-full ${timeLeft < 60 ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'}`}>
            <Clock size={16} className={timeLeft < 60 ? 'text-red-600' : 'text-yellow-600'} />
            <span className={`text-sm font-medium ${timeLeft < 60 ? 'text-red-800' : 'text-yellow-800'}`}>
              Thời gian còn lại: <span className="font-bold">{fmtTime(timeLeft)}</span>
            </span>
          </div>
        )}
        <div className="text-center mb-5">
          {appliedVoucher && (
            <p className="text-xs text-green-600 font-medium mb-1">
              ✓ Đã áp dụng voucher {appliedVoucher.code}
            </p>
          )}
          <p className="text-sm text-gray-500 mb-1">Số tiền thanh toán</p>
          <p className="text-3xl font-bold text-[#A50064]">{fmtVND(amount)}</p>
        </div>
        {qrCodeUrl && (
          <div className="flex justify-center mb-5">
            <div className="p-3 bg-white border-2 border-dashed border-pink-200 rounded-2xl">
              <img src={qrCodeUrl} alt="MoMo QR" className="w-48 h-48 object-contain" />
              <p className="text-xs text-gray-500 text-center mt-2">Quét bằng app MoMo</p>
            </div>
          </div>
        )}
        {transferContent && (
          <div className="bg-pink-50 border border-pink-200 rounded-xl p-4 mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">N"i dung</p>
              <p className="font-mono font-semibold text-[#A50064]">{transferContent}</p>
            </div>
            <button onClick={() => { navigator.clipboard.writeText(transferContent); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="p-2 hover:bg-pink-100 rounded">
              {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} className="text-gray-400" />}
            </button>
          </div>
        )}
        {status === 'paid' && <Banner msg="✓ Thanh toán MoMo thành công" color="green" />}
        {status === 'failed' && <Banner msg="MoMo từ chối giao dịch" color="red" />}
        {status === 'expired' && <Banner msg="⏱ Hết thời gian — vui lòng tạo thanh toán mới" color="yellow" />}
        {status === 'pending' && checkoutUrl && (
          <button onClick={() => window.open(checkoutUrl, '_blank', 'noopener,noreferrer')} className="w-full mb-3 px-4 py-3 bg-[#A50064] text-white font-medium rounded-xl hover:bg-[#8B0057] flex items-center justify-center gap-2">
            <Smartphone size={18} />Mx app MoMo
          </button>
        )}
        {status === 'pending' && (
          <div className="space-y-2">
            <button onClick={onMarkedPaid} className="w-full px-4 py-3 bg-gradient-to-r from-[#22C55E] to-[#16A34A] text-white font-medium rounded-xl hover:from-[#1FA850] hover:to-[#149245] flex items-center justify-center gap-2 shadow-sm">
              <CheckCircle2 size={18} />Tôi đã thanh toán — Xem chi tiết
            </button>
            <button onClick={onCancel} className="w-full px-4 py-3 border-2 border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50">Hủy thanh toán</button>
          </div>
        )}
        {(status === 'expired' || status === 'failed') && <button onClick={() => window.location.reload()} className="w-full px-4 py-3 bg-[var(--color-accent)] text-white font-medium rounded-xl hover:bg-[var(--color-accent-500)]">Tạo lại thanh toán</button>}
      </div>
      <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 text-center">
        <p className="text-xs text-gray-500 flex items-center justify-center gap-1"><Loader2 size={12} className="animate-spin" />Tự động kiểm tra trạng thái mỗi 3 giây</p>
      </div>
    </motion.div>
  );
}

function Banner({ msg, color }) {
  const s = { green: 'bg-green-50 text-green-700 border-green-200', red: 'bg-red-50 text-red-700 border-red-200', yellow: 'bg-yellow-50 text-yellow-700 border-yellow-200' };
  return <div className={`mb-4 px-4 py-3 rounded-xl text-sm font-medium text-center border ${s[color]}`}>{msg}</div>;
}