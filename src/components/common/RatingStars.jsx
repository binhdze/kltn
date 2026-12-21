import { motion } from 'framer-motion';
import { Star } from 'lucide-react';

/**
 * Hiển thị số sao (1..maxRating). Hai chế độ:
 *  - readOnly (mặc định): chỉ để hiển thị. Dùng <span> để tránh style mặc định
 *    của <button> (background, padding, border).
 *  - interactive: cho phép click chọn rating.
 *
 * Props:
 *  - rating: số (vd 4 hoặc 4.5)
 *  - maxRating: tổng số sao (mặc định 5)
 *  - size: 'sm' | 'md' | 'lg' (mặc định 'md'). Bỏ qua nếu truyền số → fallback 'md'.
 *  - showValue: có hiển thị số rating kèm theo không (mặc định true)
 *  - readOnly: không cho click (mặc định true)
 *  - interactive: cho phép click chọn rating (mặc định false)
 *  - onChange(value): callback khi click sao (chỉ dùng khi interactive)
 *  - className: class bổ sung cho container
 */
const SIZE_CLASS = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-7',  // h-7 để khớp tỉ lệ viewbox 24x24 khi dùng text-sm
};

function resolveSize(size) {
  if (typeof size === 'string' && SIZE_CLASS[size]) return SIZE_CLASS[size];
  // Nếu ai đó truyền số (vd size={14}) thì fallback 'md' thay vì render class 'undefined'
  return SIZE_CLASS.md;
}

export default function RatingStars({
  rating,
  maxRating = 5,
  size = 'md',
  showValue = true,
  readOnly = true,
  interactive = false,
  onChange,
  className = '',
}) {
  const sizeClass = resolveSize(size);

  const handleClick = (value) => {
    if (interactive && onChange) onChange(value);
  };

  const renderStars = () =>
    [...Array(maxRating)].map((_, index) => {
      const value = index + 1;
      const filled = value <= rating;
      const halfFilled = !filled && value - 0.5 <= rating;

      // Background star (xám) — luôn render
      const bg = (
        <Star
          className={`${sizeClass} text-gray-300`}
          fill="currentColor"
        />
      );

      // Filled or half-filled star (vàng) — chỉ render khi có rating
      const fg =
        filled || halfFilled ? (
          <Star
            className={`${sizeClass} text-yellow-400 absolute inset-0`}
            fill="currentColor"
          />
        ) : null;

      const inner = (
        <span className="relative inline-flex">
          {bg}
          {fg}
        </span>
      );

      if (readOnly || !interactive) {
        return (
          <span
            key={index}
            className="inline-flex"
            aria-label={`${value} star${value > 1 ? 's' : ''}`}
          >
            {inner}
          </span>
        );
      }

      return (
        <motion.button
          key={index}
          type="button"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => handleClick(value)}
          className={`inline-flex bg-transparent p-0 border-0 cursor-pointer ${sizeClass}`}
          aria-label={`${value} star${value > 1 ? 's' : ''}`}
        >
          {inner}
        </motion.button>
      );
    });

  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`}>
      {renderStars()}
      {showValue && (
        <span className="ml-1 text-sm font-medium text-gray-700">
          {typeof rating === 'number' ? rating.toFixed(1) : rating}
        </span>
      )}
    </span>
  );
}
