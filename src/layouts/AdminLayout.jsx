import { Link, useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  ShoppingCart,
  Ticket,
  Image,
  BarChart3,
  Wallet,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Bell,
  ChevronDown,
  User,
  Shield,
  BookOpen,
  Star,
  DollarSign,
  History,
  Headphones,
} from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import { notificationService } from '../services/api';

const menuItems = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, path: '/admin' },
  { id: 'users', label: 'Người dùng', icon: Users, path: '/admin/users' },
  { id: 'partners', label: 'Đối tác', icon: Building2, path: '/admin/partners' },
  { id: 'services', label: 'Duyệt dịch vụ', icon: Briefcase, path: '/admin/services' },
  { id: 'orders', label: 'Đơn hàng', icon: ShoppingCart, path: '/admin/orders' },
  { id: 'notifications', label: 'Thông báo', icon: Bell, path: '/admin/notifications' },
  { id: 'refunds', label: 'Hoàn tiền', icon: DollarSign, path: '/admin/refunds' },
  { id: 'withdrawals', label: 'Duyệt rút tiền', icon: Wallet, path: '/admin/withdrawals' },
  { id: 'reviews', label: 'Đánh giá', icon: Star, path: '/admin/reviews' },
  { id: 'promotions', label: 'Mã khuyến mãi', icon: Ticket, path: '/admin/promotions' },
  { id: 'banners', label: 'Banner quảng cáo', icon: Image, path: '/admin/banners' },
  { id: 'hero-banners', label: 'Hero Banner', icon: Image, path: '/admin/hero-banners' },
  { id: 'guides', label: 'Cẩm nang', icon: BookOpen, path: '/admin/guides' },
  { id: 'reports', label: 'Báo cáo', icon: BarChart3, path: '/admin/reports' },
  { id: 'audit', label: 'Nhật ký', icon: History, path: '/admin/audit-log' },
  { id: 'support', label: 'Hỗ trợ', icon: Headphones, path: '/admin/support' },
  { id: 'settings', label: 'Cài đặt', icon: Settings, path: '/admin/settings' },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const refreshUnread = async () => {
      const count = await notificationService.unreadCount();
      if (active) setUnreadCount(count);
    };

    refreshUnread();
    const timer = window.setInterval(refreshUnread, 10000);
    window.addEventListener('focus', refreshUnread);
    window.addEventListener('vintravel:notifications-read', refreshUnread);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshUnread);
      window.removeEventListener('vintravel:notifications-read', refreshUnread);
    };
  }, [location.pathname]);

  const notificationsLabel = unreadCount > 0
    ? `Thông báo (${unreadCount} chưa đọc)` : 'Thông báo';
  const notificationBadge = unreadCount > 0 && (
    <span aria-hidden="true" className="min-w-5 rounded-full bg-red-600 px-1.5 py-0.5 text-center text-[10px] font-bold leading-tight text-white">
      {unreadCount > 99 ? '99+' : unreadCount}
    </span>
  );

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/admin') {
      return location.pathname === '/admin';
    }
    return location.pathname.startsWith(path);
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-gray-100">
        <Link to="/admin" className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-br from-[#0A68FF] to-[#0052CC] rounded-xl flex items-center justify-center shadow-md">
            <span className="text-white font-bold text-lg">V</span>
          </div>
          {!sidebarCollapsed && (
            <div>
              <span className="text-xl font-bold text-[#0A68FF]">VinTravel</span>
            </div>
          )}
        </Link>
        {!isMobile && (
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-2 hover:bg-gray-100 rounded-lg text-gray-400"
          >
            <Menu size={20} />
          </button>
        )}
      </div>

      {/* Menu */}
      <nav className="flex-1 py-4 px-3 overflow-y-auto">
        <ul className="space-y-1">
          {menuItems.map((item) => (
            <li key={item.id}>
              <Link
                to={item.path}
                aria-label={item.id === 'notifications' ? notificationsLabel : item.label}
                onClick={() => isMobile && setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group ${
                  isActive(item.path)
                    ? 'bg-[#E8F1FF] text-[#0A68FF]'
                    : 'text-[#64748B] hover:bg-gray-50 hover:text-gray-900'
                } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`}
              >
                <span className="relative shrink-0">
                  <item.icon size={20} className={isActive(item.path) ? 'text-[#0A68FF]' : ''} />
                  {item.id === 'notifications' && sidebarCollapsed && !isMobile && unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-600" />
                  )}
                </span>
                {(!sidebarCollapsed || isMobile) && (
                  <>
                    <span className={`font-medium flex-1 ${isActive(item.path) ? 'text-[#0A68FF]' : ''}`}>
                      {item.label}
                    </span>
                    {item.id === 'notifications' && notificationBadge}
                    {isActive(item.path) && (
                      <ChevronRight size={16} className="text-[#0A68FF]" />
                    )}
                  </>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* User Section */}
      <div className="p-3 border-t border-gray-100">
        {sidebarCollapsed && !isMobile ? (
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="w-10 h-10 bg-[#0A68FF] rounded-xl flex items-center justify-center"
            >
              <span className="text-white font-medium">{user?.name?.charAt(0)?.toUpperCase() || 'A'}</span>
            </button>
            <AnimatePresence>
              {showUserMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute bottom-16 left-0 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50"
                >
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="font-medium text-gray-900">{user?.name || 'Admin'}</p>
                    <p className="text-xs text-gray-500">Quản trị viên</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={18} />
                    <span className="text-sm">Đăng xuất</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors"
            >
              <div className="w-10 h-10 bg-[#0A68FF] rounded-xl flex items-center justify-center">
                <span className="text-white font-medium">{user?.name?.charAt(0)?.toUpperCase() || 'A'}</span>
              </div>
              {(!sidebarCollapsed || isMobile) && (
                <div className="flex-1 text-left">
                  <p className="font-medium text-gray-900 text-sm">{user?.name || 'Admin'}</p>
                  <p className="text-xs text-gray-500">Quản trị viên</p>
                </div>
              )}
              {(!sidebarCollapsed || isMobile) && (
                <ChevronDown size={16} className="text-gray-400" />
              )}
            </button>
            
            <AnimatePresence>
              {showUserMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute bottom-full left-0 w-full mb-2 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50"
                >
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={18} />
                    <span className="text-sm">Đăng xuất</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-gray-200 transition-all duration-300 ${
          sidebarCollapsed ? 'w-20' : 'w-[260px]'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200">
        <div className="h-16 flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <Link to="/admin" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-[#0A68FF] to-[#0052CC] rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">V</span>
              </div>
              <span className="font-bold text-[#0A68FF]">VinTravel</span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/admin/notifications" aria-label={notificationsLabel} className="relative p-2 hover:bg-gray-100 rounded-lg">
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-red-600" />
              )}
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 z-40 bg-black/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 w-[280px] bg-white z-50"
            >
              <SidebarContent isMobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 min-h-screen pt-16 lg:pt-0">
        <div className="p-4 lg:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
