import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function PublicRoute() {
  const checkout = useLocation().state?.checkout;
  const { isAuthenticated, role, user } = useSelector((state) => state.auth);

  if (isAuthenticated) {
    // Redirect based on role
    if (role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    if (role === 'partner') {
      return <Navigate to="/partner" replace />;
    }
    if (user?.profileCompleted !== false && typeof checkout?.path === 'string' && /^\/checkout(?:\?|$)/.test(checkout.path)) {
      return <Navigate to={checkout.path} replace state={checkout.booking} />;
    }
    return <Navigate to="/" replace />;
  }

  // Render children (Outlet) when not authenticated
  return <Outlet />;
}
