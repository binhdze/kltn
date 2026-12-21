import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function ProtectedRoute({ allowedRoles = [] }) {
  const { isAuthenticated, role } = useSelector((state) => state.auth);
  const location = useLocation();

  if (!isAuthenticated) {
    const state = location.pathname === '/checkout'
      ? { checkout: { path: location.pathname + location.search, booking: location.state } }
      : undefined;
    return <Navigate to="/login" replace state={state} />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    // Redirect based on role
    if (role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    if (role === 'partner') {
      return <Navigate to="/partner" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
