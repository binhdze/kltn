import { useDispatch, useSelector } from 'react-redux';
import { Heart } from 'lucide-react';
import { addFavorite, removeFavorite } from '../../store/slices/userSlice';
import { showToast } from '../../store/slices/toastSlice';
import { userService } from '../../services/api';

/**
 * Nút tim yêu thích dùng chung cho mọi card (hotel, tour, activity, transport…).
 * - Optimistic update Redux ngay (luôn chạy, không cần đăng nhập).
 * - Nếu đã đăng nhập: đồng bộ backend, rollback khi lỗi.
 * - Nếu là khách: lưu localStorage qua userSlice + gợi ý đăng nhập.
 *
 * Props:
 *  - serviceId: string (publicId) — BẮT BUỘC
 *  - className: tuỳ chỉnh vị trí (vd: "absolute top-3 right-3")
 *  - iconSize: 16 | 18 | 20
 *  - showLoginHint: bool — có hiện toast "đăng nhập để đồng bộ" khi guest thêm
 */
export default function FavoriteButton({
  serviceId,
  className = 'absolute top-3 right-3 z-10',
  iconSize = 18,
  showLoginHint = true,
}) {
  const dispatch = useDispatch();
  const favorites = useSelector((state) => state.user.favorites);
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);
  const isFavorite = !!serviceId && favorites.includes(serviceId);

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!serviceId) {
      console.warn('[FavoriteButton] missing serviceId');
      return;
    }

    const willAdd = !isFavorite;

    // 1. Optimistic update Redux
    if (willAdd) {
      dispatch(addFavorite(serviceId));
      dispatch(showToast({
        type: 'success',
        title: 'Đã thêm vào yêu thích',
        message: 'Mục yêu thích đã được lưu lại.',
        duration: 2500,
      }));
    } else {
      dispatch(removeFavorite(serviceId));
      dispatch(showToast({
        type: 'info',
        title: 'Đã bỏ yêu thích',
        message: 'Mục yêu thích đã được gỡ bỏ.',
        duration: 2500,
      }));
    }

    // 2. Nếu đã đăng nhập → đồng bộ backend
    if (isAuthenticated) {
      const apiCall = willAdd
        ? userService.addFavorite(serviceId)
        : userService.removeFavorite(serviceId);
      apiCall
        .then((res) => {
          if (res && res.success === false) {
            throw new Error(res.message || 'API trả về success=false');
          }
        })
        .catch((err) => {
          // Rollback
          if (willAdd) {
            dispatch(removeFavorite(serviceId));
          } else {
            dispatch(addFavorite(serviceId));
          }
          dispatch(showToast({
            type: 'error',
            title: 'Không thể đồng bộ yêu thích',
            message: err?.message || 'Vui lòng thử lại sau.',
            duration: 3500,
          }));
          console.warn('[FavoriteButton] toggle favorite failed:', err?.message || err);
        });
    } else if (willAdd && showLoginHint) {
      setTimeout(() => {
        dispatch(showToast({
          type: 'info',
          title: 'Đăng nhập để đồng bộ',
          message: 'Yêu thích đang lưu trên thiết bị này. Đăng nhập để xem trên mọi thiết bị.',
          duration: 4000,
        }));
      }, 1200);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isFavorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
      aria-pressed={isFavorite}
      className={`w-9 h-9 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white transition-colors shadow-md ${
        isFavorite ? 'scale-105' : ''
      } ${className}`}
    >
      <Heart
        size={iconSize}
        className={
          isFavorite
            ? 'fill-red-500 text-red-500 transition-all'
            : 'text-gray-600 hover:text-red-400 transition-colors'
        }
      />
    </button>
  );
}