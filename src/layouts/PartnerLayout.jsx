import { Link, useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Briefcase,
  ShoppingCart,
  MessageCircle,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Bell,
  Plus,
  Star,
  ChevronDown,
  DollarSign,
  BarChart3,
  TrendingUp,
  QrCode,
} from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import { chatService, partnerService } from '../services/api';
import { formatOrderMoney } from '../utils/orderDisplay';

const menuItems = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, path: '/partner' },
  { id: 'analytics', label: 'Phân tích', icon: BarChart3, path: '/partner/analytics' },
  { id: 'services', label: 'Quản lý dịch vụ', icon: Briefcase, path: '/partner/services' },
  { id: 'orders', label: 'Đơn đặt', icon: ShoppingCart, path: '/partner/bookings' },
  { id: 'check-in', label: 'Check-in khách', icon: QrCode, path: '/partner/check-in' },
  { id: 'reviews', label: 'Đánh giá', icon: Star, path: '/partner/reviews' },
  { id: 'payouts', label: 'Yêu cầu rút tiền', icon: DollarSign, path: '/partner/payouts' },
  { id: 'revenue', label: 'Doanh thu', icon: TrendingUp, path: '/partner/revenue' },
  { id: 'messages', label: 'Tin nhắn', icon: MessageCircle, path: '/partner/messages' },
  { id: 'notifications', label: 'Thông báo', icon: Bell, path: '/partner/notifications' },
  { id: 'settings', label: 'Cài đặt', icon: Settings, path: '/partner/settings' },
];

function UnreadMessageBadge({ count, className = '' }) {
  if (count <= 0) return null;
  return (
    <span
      aria-hidden="true"
      className={'grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ' + className}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

export default function PartnerLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [summary, setSummary] = useState(null);
  const [unreadSnapshot, setUnreadSnapshot] = useState(null);
  const [unreadRefresh, setUnreadRefresh] = useState(0);
  const partnerKey = user?.publicId || user?.id;
  const unreadMessageCount = unreadSnapshot?.key === partnerKey ? unreadSnapshot?.count ?? 0 : 0;
  const refreshUnreadMessages = useCallback(() => setUnreadRefresh((version) => version + 1), []);
  const messagesLabel = unreadMessageCount > 0
    ? 'Tin nhắn, ' + unreadMessageCount + ' chưa đọc'
    : 'Tin nhắn';

  useEffect(() => {
    if (!partnerKey) return undefined;
    let active = true;
    let loading = false;

    async function pollUnreadMessages() {
      if (loading) return;
      loading = true;
      try {
        const { count } = await chatService.partnerUnreadCount();
        if (active && Number.isSafeInteger(count) && count >= 0) {
          setUnreadSnapshot((current) => current?.key === partnerKey && current.count === count
            ? current
            : { key: partnerKey, count });
        }
      } catch {
        // Keep the last count while the connection is interrupted.
      } finally {
        loading = false;
      }
    }

    pollUnreadMessages();
    const timer = setInterval(pollUnreadMessages, 5000);
    window.addEventListener('focus', pollUnreadMessages);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', pollUnreadMessages);
    };
  }, [partnerKey, unreadRefresh]);

  useEffect(() => {
    let active = true;
    partnerService.getDashboard().then((response) => {
      if (active && response.success && response.data?.scope === 'partner') {
        setSummary({ key: partnerKey, ...response.data });
      }
    });
    return () => { active = false; };
  }, [partnerKey]);
  const currentSummary = summary?.key === partnerKey ? summary : null;

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/partner') {
      return location.pathname === '/partner';
    }
    return location.pathname.startsWith(path);
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-gray-100">
        <Link to="/partner" className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-br from-[#FF6436] to-[#E85A2A] rounded-xl flex items-center justify-center shadow-md">
            <span className="text-white font-bold text-lg">V</span>
          </div>
          {(!sidebarCollapsed || isMobile) && (
            <div>
              <span className="text-xl font-bold text-[#FF6436]">VinTravel</span>
              <p className="text-xs text-gray-500 -mt-1">Partner Portal</p>
            </div>
          )}
        </Link>
        {!isMobile && (
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label={sidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            className="p-2 hover:bg-gray-100 rounded-lg text-gray-400"
          >
            <Menu size={20} />
          </button>
        )}
      </div>

      {/* Add Service Button */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="p-4">
          <Link
            to="/partner/services/create"
            className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-gradient-to-r from-[#FF6436] to-[#E85A2A] text-white rounded-xl hover:from-[#E85A2A] hover:to-[#D14A20] transition-all shadow-md hover:shadow-lg"
          >
            <Plus size={20} />
            <span className="font-semibold">Thêm dịch vụ mới</span>
          </Link>
        </div>
      )}

      {/* Menu */}
      <nav className="flex-1 py-2 px-3 overflow-y-auto">
        <ul className="space-y-1">
          {menuItems.map((item) => (
            <li key={item.id}>
              <Link
                to={item.path}
                aria-label={item.id === 'messages' ? messagesLabel : sidebarCollapsed && !isMobile ? item.label : undefined}
                onClick={() => isMobile && setMobileMenuOpen(false)}
                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  isActive(item.path)
                    ? 'bg-[#FFF0EB] text-[#FF6436]'
                    : 'text-[#64748B] hover:bg-gray-50 hover:text-gray-900'
                } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`}
              >
                <item.icon size={20} className={isActive(item.path) ? 'text-[#FF6436]' : ''} />
                {(!sidebarCollapsed || isMobile) && (
                  <>
                    <span className={`font-medium flex-1 ${isActive(item.path) ? 'text-[#FF6436]' : ''}`}>
                      {item.label}
                    </span>
                    {isActive(item.path) && (
                      <ChevronRight size={16} className="text-[#FF6436]" />
                    )}
                  </>
                )}
                {item.id === 'messages' && (
                  <UnreadMessageBadge
                    count={unreadMessageCount}
                    className={sidebarCollapsed && !isMobile ? 'absolute right-0 top-0' : ''}
                  />
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Stats Card */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="p-4 mx-3 mb-2">
          <div className="bg-gradient-to-br from-[#FFF0EB] to-[#FFE4D9] rounded-xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-sm">
                <Star size={20} className="text-[#FF6436] fill-[#FF6436]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{currentSummary ? Number(currentSummary.averageRating).toLocaleString('vi-VN') : '—'}</p>
                <p className="text-xs text-gray-500">Đánh giá TB</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Đơn chờ</span>
                <span className="font-semibold text-[#FF6436]">{currentSummary?.pendingOrders ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Doanh thu</span>
                <span className="font-semibold text-[#FF6436]">{currentSummary ? formatOrderMoney(currentSummary.totalRevenue) : '—'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Section */}
      <div className="p-3 border-t border-gray-100">
        {sidebarCollapsed && !isMobile ? (
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="w-10 h-10 bg-[#FF6436] rounded-xl flex items-center justify-center"
            >
              <span className="text-white font-medium">{user?.name?.charAt(0)?.toUpperCase() || 'P'}</span>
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
                    <p className="font-medium text-gray-900">{user?.name || 'Partner'}</p>
                    <p className="text-xs text-gray-500">Đối tác</p>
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
              <div className="w-10 h-10 bg-[#FF6436] rounded-xl flex items-center justify-center">
                <span className="text-white font-medium">{user?.name?.charAt(0)?.toUpperCase() || 'P'}</span>
              </div>
              {(!sidebarCollapsed || isMobile) && (
                <div className="flex-1 text-left">
                  <p className="font-medium text-gray-900 text-sm">{user?.name || 'Partner'}</p>
                  <p className="text-xs text-green-600">Đã xác minh</p>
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
        {renderSidebarContent()}
      </aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200">
        <div className="h-16 flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Đóng menu đối tác' : 'Mở menu đối tác'}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <Link to="/partner" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-[#FF6436] to-[#E85A2A] rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">V</span>
              </div>
              <div>
                <span className="font-bold text-[#FF6436]">VinTravel</span>
                <p className="text-xs text-gray-500 -mt-1">Partner</p>
              </div>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/partner/messages" className="relative p-2 hover:bg-gray-100 rounded-lg" aria-label={messagesLabel}>
              <MessageCircle size={20} />
              <UnreadMessageBadge count={unreadMessageCount} className="absolute -right-0.5 -top-0.5" />
            </Link>
            <Link to="/partner/notifications" className="p-2 hover:bg-gray-100 rounded-lg" aria-label="Thông báo">
              <Bell size={20} />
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
              {renderSidebarContent(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 min-h-screen pt-16 lg:pt-0">
        <div className="p-4 lg:p-6">
          <Outlet context={{ unreadMessageCount, refreshUnreadMessages }} />
        </div>
      </main>
    </div>
  );
}
