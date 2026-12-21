import { useState } from 'react';
import { ImageIcon, Grid3x3 } from 'lucide-react';

function SafeImage({ src, alt, className, onClick }) {
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (error || !src) {
    return (
      <div className={`bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center ${className}`} onClick={onClick}>
        <ImageIcon className="text-gray-400" size={48} />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-gray-100 ${className}`} onClick={onClick}>
      {!loaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-200 animate-pulse" />
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        className={`w-full h-full object-contain transition-all duration-500 hover:scale-105 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${onClick ? 'cursor-pointer' : ''}`}
      />
    </div>
  );
}

/**
 * Gallery layout:
 * - 1 ảnh: full width, aspect 16/9
 * - 2 ảnh: 1 lớn trái + 1 phải
 * - 3+ ảnh: 1 lớn trái (full height) + cột phải (2 ảnh NGANG trên + 1 ảnh dưới full-width)
 *   - Nếu > 4 ảnh: nút "Xem tất cả" overlay ở ô dưới phải
 *   - Nếu = 3 ảnh: nút "Xem tất cả 3 ảnh" ở ô dưới phải
 * - Responsive: mobile stack dọc (từng ảnh), md+ dùng grid 2 cột chuẩn
 */
export default function HotelGallery({ images = [], name, onOpen }) {
  const total = images.length;

  if (total === 0) {
    return (
      <div className="w-full h-96 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-400">
        <div className="text-center">
          <ImageIcon size={48} className="mx-auto mb-2" />
          <p>Chưa có ảnh</p>
        </div>
      </div>
    );
  }

  // 1 ảnh
  if (total === 1) {
    return (
      <SafeImage
        src={images[0]}
        alt={name}
        className="w-full aspect-[16/9] md:aspect-auto md:h-[420px] rounded-2xl"
        onClick={onOpen}
      />
    );
  }

  // 2 ảnh: 1 lớn trái + 1 phải
  if (total === 2) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded-2xl overflow-hidden md:h-[420px]">
        <SafeImage
          src={images[0]}
          alt={name}
          className="w-full aspect-[16/9] md:aspect-auto md:h-full"
          onClick={onOpen}
        />
        <SafeImage
          src={images[1]}
          alt={`${name} 2`}
          className="w-full aspect-[16/9] md:aspect-auto md:h-full"
          onClick={onOpen}
        />
      </div>
    );
  }

  // 3+ ảnh: 1 lớn trái (full height) + cột phải (2 ảnh NGANG trên + 1 ảnh dưới)
  const visible = images.slice(0, 4);
  const has4 = total >= 4;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded-2xl overflow-hidden md:h-[420px]">
      {/* Ảnh lớn bên trái, full height trên desktop */}
      <SafeImage
        src={visible[0]}
        alt={name}
        className="w-full aspect-[16/9] md:aspect-auto md:h-full"
        onClick={onOpen}
      />
      {/* Cột phải: 2 ảnh NGANG trên + 1 ảnh dưới (full width của cột phải) */}
      <div className="grid grid-cols-1 md:grid-cols-2 md:grid-rows-2 gap-2 h-auto md:h-full">
        <SafeImage
          src={visible[1]}
          alt={`${name} 2`}
          className="w-full aspect-[16/9] md:aspect-auto md:h-full"
          onClick={onOpen}
        />
        <SafeImage
          src={visible[2]}
          alt={`${name} 3`}
          className="w-full aspect-[16/9] md:aspect-auto md:h-full"
          onClick={onOpen}
        />
        <div className="md:col-span-2 relative aspect-[16/9] md:aspect-auto md:h-full">
          {has4 ? (
            <>
              <SafeImage
                src={visible[3]}
                alt={`${name} 4`}
                className="w-full h-full"
                onClick={onOpen}
              />
              {total > 4 && (
                <button
                  onClick={onOpen}
                  className="absolute inset-0 bg-black/50 hover:bg-black/60 transition flex items-center justify-center text-white font-semibold text-sm md:text-base"
                >
                  <Grid3x3 size={18} className="mr-2" />
                  Xem tất cả {total} ảnh
                </button>
              )}
            </>
          ) : (
            <button
              onClick={onOpen}
              className="w-full h-full bg-gray-100 hover:bg-gray-200 transition flex items-center justify-center text-gray-700 font-medium text-sm"
            >
              <Grid3x3 size={18} className="mr-2" />
              Xem tất cả {total} ảnh
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
