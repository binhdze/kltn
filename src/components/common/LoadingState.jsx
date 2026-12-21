import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingState({
  message = 'Đang tải...',
  size = 'md',
  fullScreen = false,
}) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };
  const containerClass = fullScreen
    ? 'fixed inset-0 flex items-center justify-center bg-white/80 z-50'
    : 'flex flex-col items-center justify-center p-8 min-h-[200px]';

  return (
    <div className={containerClass}>
      <Loader2 className={`${sizes[size]} animate-spin text-blue-600`} />
      {message && <p className="mt-3 text-sm text-gray-600">{message}</p>}
    </div>
  );
}
