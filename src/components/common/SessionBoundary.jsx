import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { userService } from '../../services/api';
import { loginSuccess, logout } from '../../store/slices/authSlice';
import { normalizeRole } from '../../utils/authRouting';
import { resetUserState, setFavorites } from '../../store/slices/userSlice';

export default function SessionBoundary({ children }) {
  const dispatch = useDispatch();
  const [checking, setChecking] = useState(!!localStorage.getItem('token'));
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const sync = event => {
      if (!event.key || ['token', 'user', 'refreshToken'].includes(event.key)) setRevision(value => value + 1);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    let active = true;
    if (!localStorage.getItem('token')) {
      dispatch(logout()); dispatch(resetUserState()); setChecking(false); setError('');
      return;
    }
    setChecking(true); setError('');
    userService.getProfile().then(result => {
      if (!active) return;
      if (result.success && normalizeRole(result.data?.role)) {
        dispatch(loginSuccess({ user: { ...result.data, id: result.data.publicId }, token: localStorage.getItem('token') }));
        userService.getFavorites().then(favoritesResult => {
          if (active && favoritesResult.success) {
            dispatch(setFavorites(favoritesResult.data.map(item => item.id)));
          }
        });
      } else if ([401, 403].includes(result.status)) {
        dispatch(logout()); dispatch(resetUserState());
      } else {
        setError(result.error || 'Không xác minh được tài khoản. Vui lòng đăng nhập lại.');
      }
      setChecking(false);
    }).catch(() => { if (active) { setError('Không kết nối được máy chủ.'); setChecking(false); } });
    return () => { active = false; };
  }, [dispatch, revision]);
  if (checking) return <div role="status" className="p-12 text-center text-gray-600">Đang xác minh phiên đăng nhập…</div>;
  if (error) return <div className="max-w-lg mx-auto p-8 space-y-4"><p role="alert">{error}</p><button className="text-blue-700 underline mr-6" onClick={() => setRevision(value => value + 1)}>Thử lại</button><button className="text-blue-700 underline" onClick={() => { dispatch(logout()); dispatch(resetUserState()); setError(''); }}>Đăng nhập lại</button></div>;
  return children;
}
