import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, Clock } from 'lucide-react';

export default function QRPaymentBox({
  amount,
  qrCode,
  orderId,
  expiryMinutes = 30,
  onExpire,
  onCancel,
  onComplete,
}) {
  const [timeLeft, setTimeLeft] = useState(expiryMinutes * 60);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [onExpire]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleCopyOrderId = () => {
    navigator.clipboard.writeText(orderId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const progress = (timeLeft / (expiryMinutes * 60)) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-2xl shadow-lg overflow-hidden"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0A68FF] to-[#0052CC] text-white p-6 text-center">
        <h3 className="text-xl font-semibold mb-2">Quét mã QR để thanh toán</h3>
        <p className="text-white/80 text-sm">
          Sử dụng ứng dụng Ngân hàng hoặc Ví điện tử để quét
        </p>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Timer */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-50 border border-yellow-200 rounded-full">
            <Clock size={18} className="text-yellow-600" />
            <span className="text-sm font-medium text-yellow-800">
              Thời gian còn lại: <span className="font-bold">{formatTime(timeLeft)}</span>
            </span>
          </div>
          
          {/* Progress bar */}
          <div className="mt-3 h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: '100%' }}
              animate={{ width: `${progress}%` }}
              className={`h-full rounded-full ${
                progress < 20 ? 'bg-red-500' : progress < 50 ? 'bg-yellow-500' : 'bg-green-500'
              }`}
            />
          </div>
        </div>

        {/* QR Code */}
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-white border-2 border-dashed border-gray-200 rounded-2xl">
            {qrCode ? (
              <img
                src={qrCode}
                alt="QR Code"
                className="w-48 h-48 md:w-64 md:h-64"
              />
            ) : (
              <div className="w-48 h-48 md:w-64 md:h-64 flex items-center justify-center bg-gray-100 rounded-xl">
                <p className="text-gray-500">Đang tải mã QR...</p>
              </div>
            )}
          </div>
        </div>

        {/* Amount */}
        <div className="text-center mb-6">
          <p className="text-sm text-gray-500 mb-1">Số tiền thanh toán</p>
          <p className="text-3xl font-bold text-[#FF6B35]">{formatAmount(amount)}</p>
        </div>

        {/* Order ID */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <span className="text-sm text-gray-500">Mã đơn hàng:</span>
          <button
            onClick={handleCopyOrderId}
            className="flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <span className="font-mono font-medium text-gray-900">{orderId}</span>
            {copied ? (
              <Check size={16} className="text-green-500" />
            ) : (
              <Copy size={16} className="text-gray-400" />
            )}
          </button>
        </div>

        {/* Instructions */}
        <div className="bg-gray-50 rounded-xl p-4 mb-6">
          <h4 className="font-medium text-gray-900 mb-2">Hướng dẫn thanh toán:</h4>
          <ol className="text-sm text-gray-600 space-y-1">
            <li>1. Mở ứng dụng ngân hàng hoặc ví điện tử</li>
            <li>2. Chọn tính năng "Quét mã QR"</li>
            <li>3. Quét mã QR bên trên</li>
            <li>4. Xác nhận thanh toán</li>
          </ol>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-3 border-2 border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors"
          >
            Hủy thanh toán
          </button>
          <button
            onClick={onComplete}
            className="flex-1 px-4 py-3 bg-green-500 text-white font-medium rounded-xl hover:bg-green-600 transition-colors"
          >
            Tôi đã thanh toán
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 text-center">
        <p className="text-xs text-gray-500">
          Vui lòng thanh toán trong thời gian quy định. Đơn hàng sẽ tự động hủy sau khi hết hạn.
        </p>
      </div>
    </motion.div>
  );
}
