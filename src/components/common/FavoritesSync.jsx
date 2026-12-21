import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { userService } from '../../services/api';
import { setFavorites } from '../../store/slices/userSlice';

/**
 * Component vô hình: khi user đăng nhập, fetch favorites từ backend và merge
 * với guest favorites đang có trong Redux → mọi mục yêu thích (cả trước &
 * sau khi login) đều hiển thị trên UI và đồng bộ lên server.
 */
export default function FavoritesSync() {
  const dispatch = useDispatch();
  const isAuth = useSelector((state) => state.auth?.isAuthenticated);
  const token = useSelector((state) => state.auth?.token);
  const favorites = useSelector((state) => state.user.favorites);

  useEffect(() => {
    let cancelled = false;
    async function sync() {
      if (!isAuth || !token) return;
      try {
        const res = await userService.getFavorites();
        if (cancelled) return;
        if (!res?.success) return;
        const list = Array.isArray(res.data) ? res.data : [];
        const serverIds = list
          .map((s) => s.publicId || s.public_id || s.id)
          .filter(Boolean);

        // Đẩy các guest favorites (chỉ những id KHÔNG phải numeric — guest favorites
        // được lưu dưới dạng UUID/publicId string) chưa có trên server lên backend.
        // Bỏ qua id dạng số (placeholder từ DB) vì user không "thêm" những id đó.
        const guestIds = favorites.filter(
          (id) => typeof id === 'string' && !serverIds.includes(id)
        );
        for (const localId of guestIds) {
          try {
            await userService.addFavorite(localId);
            if (cancelled) return;
            serverIds.push(localId); // đã push lên, đưa vào state luôn
          } catch (e) {
            console.warn('[FavoritesSync] push guest favorite failed:', localId, e?.message);
          }
        }

        // Source of truth = server. Set state = serverIds ∪ guestIds (đã sync).
        // KHÔNG giữ các id cũ trong Redux mà server không còn (vd: service bị xoá,
        // user đã xoá favorite trên thiết bị khác, DB bị reset, ...).
        const merged = Array.from(new Set(serverIds));
        dispatch(setFavorites(merged));
      } catch (err) {
        console.warn('[FavoritesSync] failed:', err?.message || err);
      }
    }
    sync();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuth, token, dispatch]);

  return null;
}