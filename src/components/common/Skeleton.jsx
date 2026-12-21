import { motion } from 'framer-motion';

export default function Skeleton({ 
  variant = 'text',
  width,
  height,
  className = '',
  count = 1,
  ...props 
}) {
  const variants = {
    text: 'h-4 rounded',
    title: 'h-6 rounded',
    avatar: 'w-12 h-12 rounded-full',
    thumbnail: 'aspect-video rounded-xl',
    card: 'rounded-xl',
    circle: 'rounded-full',
  };

  const style = {
    width: width || '100%',
    height: height || undefined,
  };

  if (count > 1) {
    return (
      <div className={`space-y-3 ${className}`}>
        {[...Array(count)].map((_, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0.5 }}
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className={`bg-gray-200 ${variants[variant]}`}
            style={style}
            {...props}
          />
        ))}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0.5 }}
      animate={{ opacity: [0.5, 1, 0.5] }}
      transition={{ duration: 1.5, repeat: Infinity }}
      className={`bg-gray-200 ${variants[variant]} ${className}`}
      style={style}
      {...props}
    />
  );
}

// Card Skeleton
export function CardSkeleton({ className = '' }) {
  return (
    <div className={`bg-white rounded-2xl overflow-hidden shadow-sm ${className}`}>
      <Skeleton variant="thumbnail" />
      <div className="p-4 space-y-3">
        <Skeleton variant="text" width="30%" />
        <Skeleton variant="title" />
        <Skeleton variant="text" width="60%" />
        <div className="flex justify-between items-center pt-3">
          <Skeleton variant="text" width="40%" height="24px" />
          <Skeleton variant="text" width="25%" height="32px" />
        </div>
      </div>
    </div>
  );
}

// Table Row Skeleton
export function TableRowSkeleton({ columns = 5, className = '' }) {
  return (
    <tr className={className}>
      {[...Array(columns)].map((_, index) => (
        <td key={index} className="px-4 py-3">
          <Skeleton variant="text" />
        </td>
      ))}
    </tr>
  );
}

// Banner Skeleton
export function BannerSkeleton({ className = '' }) {
  return (
    <div className={`w-full h-64 md:h-80 rounded-2xl ${className}`}>
      <Skeleton variant="thumbnail" className="w-full h-full" />
    </div>
  );
}
