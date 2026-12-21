import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageCircle, Star, Shield, BadgeCheck } from 'lucide-react';
import Button from './Button';

/**
 * ProviderCard - Card nhỏ hiển thị thông tin nhà cung cấp
 * 2 variant:
 *  - "compact"  (mặc định) - dùng cuối trang chi tiết dịch vụ
 *  - "detailed" - card lớn hơn có thêm mô tả
 */
export default function ProviderCard({
  provider,
  variant = 'compact',
  onMessageClick,
  serviceContext,
}) {
  if (!provider) return null;

  const isCompact = variant === 'compact';
  const serviceName = typeof serviceContext === 'string' ? serviceContext : serviceContext?.name;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`bg-gradient-to-br from-white to-blue-50/50 border border-blue-100 rounded-2xl ${
        isCompact ? 'p-4' : 'p-6'
      } shadow-sm hover:shadow-md transition-shadow`}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <Link to={`/provider/${provider.id}`} className="shrink-0">
          {provider.avatar ? (
            <img
              src={provider.avatar}
              alt={provider.name}
              className={`${isCompact ? 'w-14 h-14' : 'w-16 h-16'} rounded-full object-cover border-2 border-white shadow-md`}
            />
          ) : (
            <div
              className={`${isCompact ? 'w-14 h-14' : 'w-16 h-16'} rounded-full bg-gradient-to-br from-[#0A68FF] to-[#003399] flex items-center justify-center text-white font-bold ${
                isCompact ? 'text-lg' : 'text-xl'
              } shadow-md`}
            >
              {provider.name?.charAt(0)?.toUpperCase() || 'P'}
            </div>
          )}
        </Link>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <Link
              to={`/provider/${provider.id}`}
              className={`font-bold text-gray-900 hover:text-[#0A68FF] transition-colors line-clamp-1 ${
                isCompact ? 'text-sm' : 'text-base'
              }`}
            >
              {provider.name}
            </Link>
            {provider.verified && (
              <span title="Đã xác minh" className="shrink-0">
                <BadgeCheck size={isCompact ? 14 : 16} className="text-blue-500" fill="currentColor" stroke="white" />
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-gray-600 flex-wrap">
            <div className="flex items-center gap-1">
              <Star size={12} className="fill-yellow-400 text-yellow-400" />
              <span className="font-semibold text-gray-900">{provider.rating || 0}</span>
              <span>({provider.reviewCount || 0})</span>
            </div>
            <span className="text-gray-300">•</span>
            <span>{provider.servicesCount || 0} dịch vụ</span>
            {provider.responseTime && (
              <>
                <span className="text-gray-300">•</span>
                <span className="text-green-600 font-medium">Phản hồi: {provider.responseTime}</span>
              </>
            )}
          </div>

          {!isCompact && provider.description && (
            <p className="mt-2 text-sm text-gray-600 line-clamp-2">{provider.description}</p>
          )}

          {typeof serviceName === 'string' && serviceName.trim() && (
            <p className="mt-1 text-xs text-gray-500">
              Cung cấp: <span className="font-medium text-gray-700">{serviceName}</span>
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-1.5 shrink-0">
          <Button
            onClick={onMessageClick}
            size="sm"
            className="bg-[#0A68FF] hover:bg-[#0052CC] whitespace-nowrap"
          >
            <MessageCircle size={14} />
            Nhắn tin
          </Button>
          <Link
            to={`/provider/${provider.id}`}
            className="text-xs text-center text-[#0A68FF] hover:underline font-medium px-2 py-1"
          >
            Xem trang →
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
