import { useState } from 'react';
import { ImageOff } from 'lucide-react';

/**
 * <SafeImage />
 *
 * Thay thế <img> — KHÔNG fallback sang URL mock/Unsplash.
 * Nếu URL rỗng hoặc load fail  → hiển thị placeholder "No image".
 *
 * Props giống <img>, thêm:
 *   - fallback: ReactNode — custom fallback UI (default: icon "No image")
 *   - aspectRatio: 'square' | 'video' | 'auto' (default 'auto')
 *   - showFileName: nếu true và không có url, hiỒn th9 alt
 */
export default function SafeImage({
  src,
  alt = '',
  className = '',
  fallback = null,
  aspectRatio = 'auto',
  ...rest
}) {
  const [failed, setFailed] = useState(false);
  const hasSrc = typeof src === 'string' && src.trim().length > 0;

  const aspectClass = {
    square: 'aspect-square',
    video: 'aspect-video',
    wide: 'aspect-[21/9]',
    auto: '',
  }[aspectRatio];

  if (!hasSrc || failed) {
    if (fallback) return fallback;
    return (
      <div
        className={`${aspectClass} ${className} flex flex-col items-center justify-center bg-gray-100 text-gray-400 gap-1`}
        role="img"
        aria-label={alt || 'No image available'}
      >
        <ImageOff size={28} />
        <span className="text-xs">No image available</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
}
