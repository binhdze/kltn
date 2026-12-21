import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, MapPin, Wifi, Car, Coffee, Dumbbell, Waves } from 'lucide-react';
import FavoriteButton from './FavoriteButton';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';

const amenityIcons = {
  wifi: Wifi,
  parking: Car,
  restaurant: Coffee,
  gym: Dumbbell,
  pool: Waves,
};

export default function ServiceCard({
  id,
  name,
  location,
  rating,
  reviewCount,
  price,
  originalPrice,
  images,
  amenities = [],
  discount,
  serviceType = 'hotel',
  className = '',
  onClick,
  originCity,
  destinationCity,
  departureTime,
  arrivalTime,
  stay,
}) {
  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <Link to={`/service/${serviceType}/${id}${stay ? '?' + new URLSearchParams(stay.params).toString() : ''}`}
      onClick={onClick} className="block h-full">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -4 }}
        className={`bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 h-full flex flex-col ${className}`}
      >
        {/* Image — fixed height để mọi card cùng cao bất kể ảnh */}
        <div className="relative h-48 overflow-hidden bg-gray-100 shrink-0">
          <img
            src={images?.[0] || CLOUDINARY_PLACEHOLDER_URL}
            alt={name}
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
            onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
          />

          {/* Discount Badge */}
          {discount && (
            <div className="absolute top-3 left-3 bg-[#FF3B5C] text-white px-2 py-1 rounded-lg text-sm font-semibold z-10">
              -{discount}%
            </div>
          )}

          {/* Favorite Button */}
          <FavoriteButton serviceId={id} className="absolute top-3 right-3 z-10" iconSize={18} />

          {/* Service Type Badge — khoảng trống cố định nếu không có để các card cùng cao */}
          {serviceType ? (
            <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-medium text-gray-700 z-10">
              {serviceType === 'hotel' ? '🏨 Khách sạn' :
               serviceType === 'tour' ? '🗺️ Tour' :
               serviceType === 'combo' ? '🎁 Combo' :
               serviceType === 'activity' ? '🎢 Hoạt động' :
               serviceType === 'flight' ? '✈️ Vé máy bay' :
               serviceType === 'train' ? '🚆 Vé tàu' :
               serviceType === 'bus' ? '🚌 Vé xe' : 'Dịch vụ'}
            </div>
          ) : (
            <div className="absolute bottom-3 left-3 h-7 w-24" />
          )}
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col flex-1 min-h-0">
          {/* Rating — luôn chiếm đúng 1 hàng để các card cùng cao */}
          {(rating || serviceType === 'flight' || serviceType === 'train' || serviceType === 'bus') ? (
            <div className="flex items-center gap-1 mb-2 min-h-[20px]">
              {rating > 0 && (
                <div className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={14}
                      className={i < Math.floor(rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                    />
                  ))}
                </div>
              )}
              {rating > 0 && (
                <span className="text-sm font-semibold text-gray-900 ml-1">{rating}</span>
              )}
              {reviewCount > 0 && (
                <span className="text-sm text-gray-500">({reviewCount} đánh giá)</span>
              )}
            </div>
          ) : (
            <div className="mb-2 min-h-[20px]" aria-hidden="true" />
          )}

          {/* Name — chiều cao cố định 2 dòng */}
          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 hover:text-[#0A68FF] transition-colors min-h-[2.75rem] leading-snug">
            {name}
          </h3>

          {/* Location — luôn 1 dòng */}
          <div className="flex items-center gap-1 text-sm text-gray-500 mb-3 min-h-[20px]">
            <MapPin size={14} className="shrink-0" />
            <span className="truncate">
              {location || (serviceType === 'flight' || serviceType === 'train' || serviceType === 'bus'
                ? `${originCity} → ${destinationCity}`
                : 'Việt Nam')}
            </span>
          </div>

          {/* Transport-specific info */}
          {(serviceType === 'flight' || serviceType === 'train' || serviceType === 'bus') && departureTime && (
            <div className="flex items-center justify-between text-xs bg-gray-50 rounded-lg p-2 mb-3">
              <div className="text-center flex-1">
                <p className="font-bold text-gray-900">{departureTime}</p>
                <p className="text-gray-500 truncate">{originCity}</p>
              </div>
              <div className="px-2 text-gray-400">→</div>
              <div className="text-center flex-1">
                <p className="font-bold text-gray-900">{arrivalTime}</p>
                <p className="text-gray-500 truncate">{destinationCity}</p>
              </div>
            </div>
          )}

          {/* Amenities — placeholder cố định nếu rỗng */}
          <div className="flex items-center gap-2 mb-3 overflow-hidden min-h-[36px]">
            {amenities.length > 0 ? (
              <>
                {amenities.slice(0, 4).map((amenity) => {
                  const Icon = amenityIcons[amenity];
                  return Icon ? (
                    <div
                      key={amenity}
                      className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center"
                      title={amenity}
                    >
                      <Icon size={16} className="text-gray-600" />
                    </div>
                  ) : null;
                })}
                {amenities.length > 4 && (
                  <span className="text-xs text-gray-500">+{amenities.length - 4}</span>
                )}
              </>
            ) : null}
          </div>

          {/* Price - đẩy xuống dưới cùng, line-through chiếm chỗ khi không có */}
          <div className="flex items-end justify-between pt-3 border-t border-gray-100 mt-auto">
            <div className="min-h-[3.25rem]">
              {originalPrice && originalPrice > price && (
                <p className="text-xs text-gray-500 line-through leading-tight">
                  {formatPrice(originalPrice)}
                </p>
              )}
              <p className="text-xl font-bold text-[#FF6B35] leading-tight">
                {formatPrice(price)}
                <span className="text-sm font-normal text-gray-500">
                  {serviceType === 'tour' ? '/khách' :
                   serviceType === 'activity' ? '/vé' :
                   serviceType === 'flight' || serviceType === 'train' || serviceType === 'bus' ? '/khách' :
                   '/đêm'}
                </span>
              </p>
              {stay && <p className="mt-1 text-xs text-gray-600">{formatPrice(stay.total)} cho kỳ lưu trú</p>}
            </div>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
