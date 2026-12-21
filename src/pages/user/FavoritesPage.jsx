import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Heart, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ServiceCard, CardSkeleton } from '../../components/common';
import { userService } from '../../services/api';
import { useDispatch, useSelector } from 'react-redux';
import { setFavorites } from '../../store/slices/userSlice';

export default function FavoritesPage() {
  const { t } = useTranslation();
  const favorites = useSelector((state) => state.user.favorites);
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);
  const dispatch = useDispatch();
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadFavorites();
  }, [isAuthenticated, favorites.length]);

  const loadFavorites = async () => {
    setIsLoading(true);
    try {
      if (isAuthenticated) {
        const response = await userService.getFavorites();
        if (response.success && Array.isArray(response.data)) {
          setServices(response.data);
          // Đồng bộ Redux store về đúng danh sách trên server.
          // Trường hợp server trả [] nhưng Redux vẫn có cũ → badge "ma".
          const serverIds = response.data
            .map((s) => s.publicId || s.public_id || s.id)
            .filter(Boolean);
          const currentIds = favorites;
          const sameLength = serverIds.length === currentIds.length;
          const sameSet = sameLength && serverIds.every((id) => currentIds.includes(id));
          if (!sameSet) dispatch(setFavorites(serverIds));
        } else {
          setServices([]);
          // Server không trả thành công → reset Redux về rỗng
          if (favorites.length > 0) dispatch(setFavorites([]));
        }
      } else {
        // Guest: render publicIds dưới dạng placeholder cards (chưa có detail)
        setServices(favorites.map((id) => ({
          publicId: id,
          id,
          name: 'Mục yêu thích',
          location: 'Đang đồng bộ...',
          rating: 0,
          reviewCount: 0,
          price: 0,
          images: [],
          amenities: [],
          serviceType: 'hotel',
          _placeholder: true,
        })));
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
      setServices([]);
    }
    setIsLoading(false);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Heart className="text-red-500 fill-red-500" size={28} />
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              {t('profile.myFavorites')}
            </h1>
            <span className="px-2 py-1 bg-red-50 text-red-600 text-sm font-semibold rounded-full">
              {favorites.length}
            </span>
          </div>
          {!isAuthenticated && favorites.length > 0 && (
            <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Đăng nhập để đồng bộ yêu thích giữa các thiết bị
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : services.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.map((service) => (
              <ServiceCard
                key={service.publicId || service.id}
                {...service}
                serviceType={service.serviceType || service.type || 'hotel'}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-2xl shadow-sm">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart className="text-gray-400" size={40} />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Chưa có yêu thích nào</h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Nhấn vào biểu tượng <Heart size={14} className="inline text-red-500 fill-red-500" /> trên các dịch vụ để lưu vào danh sách yêu thích của bạn
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#FF6B35] text-white font-semibold rounded-xl hover:bg-[#e55a2a] transition"
            >
              Khám phá ngay
            </Link>
          </div>
        )}
      </motion.div>
    </div>
  );
}