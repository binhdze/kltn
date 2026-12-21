import React from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

export default function ErrorState({
  title = 'Đã xảy ra lỗi',
  message = 'Không thể tải dữ liệu. Vui lòng thử lại.',
  onRetry,
  onHome,
  variant = 'error',
}) {
  const colors = {
    error: 'bg-red-50 border-red-200 text-red-700',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    info: 'bg-blue-50 border-blue-200 text-blue-700',
  };
  return (
    <div className={`flex flex-col items-center justify-center p-8 rounded-lg border-2 border-dashed ${colors[variant]} min-h-[300px]`}>
      <AlertCircle className="w-12 h-12 mb-3" />
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-sm text-center mb-4 max-w-md">{message}</p>
      <div className="flex gap-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-current rounded-lg hover:bg-opacity-10 transition"
          >
            <RefreshCw className="w-4 h-4" />
            Thử lại
          </button>
        )}
        {onHome && (
          <button
            onClick={onHome}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-current rounded-lg hover:bg-opacity-10 transition"
          >
            <Home className="w-4 h-4" />
            Trang chủ
          </button>
        )}
      </div>
    </div>
  );
}
