import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown, Menu, User, ShoppingBag, ShoppingCart, MessageCircle,
  Bell, Star, Heart, LogOut, Compass, Plane, Train, Bus, Ticket,
  BookOpen, Tag, Headphones, ReceiptText, Hotel, Sparkles, X,
  Mail, Phone, MapPin, Send, Shield, Award, Camera, Video
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Outlet } from 'react-router-dom';
import { logout } from '../store/slices/authSlice';
import { apiMediaUrl } from '../services/httpClient';
import { AIChatWidget } from '../components/common';
import { adminService, chatService, notificationService } from '../services/api';

const NavLinks = [
  { label: 'Cẩm nang', href: '/travel-guide', icon: BookOpen },
  { label: 'Khuyến mãi', href: '/promotions', icon: Tag },
  { label: 'Hỗ trợ', href: '/support', icon: Headphones },
  { label: 'Đặt chỗ của tôi', href: '/orders', icon: ReceiptText },
];

const CategoryLinks = [
  { label: 'Khách sạn', href: '/search?type=hotel', icon: Hotel, color: 'from-blue-500 to-blue-600' },
  { label: 'Vé máy bay', href: '/search?type=flight', icon: Plane, color: 'from-sky-500 to-indigo-600' },
  { label: 'Tàu cao tốc', href: '/search?type=train', icon: Train, color: 'from-emerald-500 to-teal-600' },
  { label: 'Xe khách', href: '/search?type=bus', icon: Bus, color: 'from-amber-500 to-orange-600' },
  { label: 'Tour du lịch', href: '/search?type=tour', icon: Compass, color: 'from-pink-500 to-rose-600' },
  { label: 'Vé tham quan', href: '/search?type=activity', icon: Ticket, color: 'from-purple-500 to-fuchsia-600' },
  { label: 'Combo du lịch', href: '/search?type=combo', icon: Sparkles, color: 'from-cyan-500 to-blue-600' },
];

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { isAuthenticated, user, role } = useSelector((state) => state.auth);
  const notificationsPath = { admin: '/admin/notifications', partner: '/partner/notifications' }[role] || '/notifications';

  // Site settings (BE-ready: admin thay đổi ở /admin/settings → user thấy ngay)
  const [siteSettings, setSiteSettings] = useState({
    siteName: 'VinTravel',
    logoText: 'V',
    description: 'Nền tảng đặt dịch vụ du lịch thông minh hàng đầu Việt Nam',
    hotline: '1900 1234',
    supportEmail: 'support@vintravel.com',
  });
  useEffect(() => {
    let cancelled = false;
    adminService
      .getPublicSettings()
      .then((res) => {
        if (!cancelled && res.success && res.data?.general) {
          setSiteSettings((prev) => ({ ...prev, ...res.data.general }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  const [notifUnread, setNotifUnread] = useState(0);
  const userMenuRef = useRef(null);
  const servicesMenuRef = useRef(null);

  const refreshCartCount = () => {
    try {
      const stored = JSON.parse(localStorage.getItem('bookingCart') || '[]');
      setCartCount(stored.length);
    } catch {
      setCartCount(0);
    }
  };

  // Poll unread counts for chat + notifications (khi đã đăng nhập)
  useEffect(() => {
    if (!isAuthenticated) {
      setChatUnread(0);
      setNotifUnread(0);
      return undefined;
    }
    let cancelled = false;
    const fetchUnread = async () => {
      try {
        const [c, n] = await Promise.all([
          chatService.totalUserUnread(),
          notificationService.unreadCount(),
        ]);
        if (!cancelled) {
          setChatUnread(c);
          setNotifUnread(n);
        }
      } catch {
        /* silent */
      }
    };
    fetchUnread();
    const id = setInterval(fetchUnread, 30000); // 30s
    const onFocus = () => fetchUnread();
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [isAuthenticated, location.pathname]);

  useEffect(() => {
    refreshCartCount();
    window.addEventListener('storage', refreshCartCount);
    window.addEventListener('bookingCartUpdated', refreshCartCount);
    return () => {
      window.removeEventListener('storage', refreshCartCount);
      window.removeEventListener('bookingCartUpdated', refreshCartCount);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (servicesMenuRef.current && !servicesMenuRef.current.contains(event.target)) {
        setServicesMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    dispatch(logout());
    setUserMenuOpen(false);
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Glassmorphism Header - Sticky */}
      <header className="sticky top-0 z-50">
        {/* Layer 1: gradient mesh subtle background */}
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/90 to-white/95 backdrop-blur-xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_-20%,rgba(10,104,255,0.08),transparent_40%),radial-gradient(circle_at_85%_-10%,rgba(255,107,53,0.08),transparent_35%)] pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />

        {/* Top Bar */}
        {/* Main Nav */}
        <div className="relative z-10">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              {/* Logo */}
              <Link to="/" className="flex items-center gap-2.5 group shrink-0">
                <div className="hidden sm:flex flex-col leading-tight">
                  <span className="text-lg font-bold tracking-tight">
                    <span className="bg-gradient-to-r from-[#003399] to-[#0A68FF] bg-clip-text text-transparent">Vin</span>
                    <span className="bg-gradient-to-r from-[#FF6B35] to-orange-500 bg-clip-text text-transparent">Travel</span>
                  </span>
                  <span className="text-[10px] font-medium text-gray-500 tracking-wider uppercase">Khám phá Việt Nam</span>
                </div>
              </Link>

              {/* Center Nav Links */}
              <nav className="hidden lg:flex items-center gap-1">
                {/* Services Dropdown */}
                <div className="relative" ref={servicesMenuRef}>
                  <button
                    onClick={() => setServicesMenuOpen(!servicesMenuOpen)}
                    className={`group flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-full transition-all duration-200 ${
                      servicesMenuOpen
                        ? 'bg-gradient-to-r from-blue-50 to-blue-50/50 text-[#0A68FF] ring-1 ring-blue-100'
                        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    Dịch vụ
                    <ChevronDown size={14} className={`transition-transform duration-200 ${servicesMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {servicesMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-72 bg-white rounded-2xl shadow-2xl shadow-gray-900/10 overflow-hidden z-50 border border-gray-100 p-2"
                      >
                        <div className="px-3 pt-2 pb-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                          Khám phá dịch vụ
                        </div>
                        {CategoryLinks.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.label}
                              to={item.href}
                              onClick={() => setServicesMenuOpen(false)}
                              className="group flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 text-gray-700 hover:text-gray-900 transition-all duration-200"
                            >
                              <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${item.color} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform`}>
                                <Icon size={16} className="text-white" strokeWidth={2.5} />
                              </div>
                              <span className="font-medium text-sm flex-1">{item.label}</span>
                              <ChevronDown size={14} className="text-gray-300 -rotate-90 group-hover:text-[#0A68FF] group-hover:translate-x-0.5 transition-all" />
                            </Link>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {NavLinks.map((link) => {
                  const active = location.pathname === link.href || (link.href !== '/' && location.pathname.startsWith(link.href));
                  return (
                    <Link
                      key={link.label}
                      to={link.href}
                      className={`group flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-full transition-all duration-200 ${
                        active
                          ? 'bg-gradient-to-r from-blue-50 to-blue-50/50 text-[#0A68FF] ring-1 ring-blue-100'
                          : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>

              {/* Right Actions */}
              <div className="flex items-center gap-1.5 shrink-0">
                {isAuthenticated ? (
                  <>
                    {/* Messages (chat với đối tác) */}
                    <Link
                      to="/messages"
                      className="group relative p-2.5 bg-gray-100 hover:bg-gradient-to-br hover:from-blue-500 hover:to-blue-600 rounded-full transition-all duration-200"
                      title="Tin nhắn"
                      aria-label="Tin nhắn"
                    >
                      <MessageCircle size={18} className="text-gray-700 group-hover:text-white transition-colors" />
                      {chatUnread > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full text-white text-[10px] flex items-center justify-center font-bold ring-2 ring-white">
                          {chatUnread > 99 ? '99+' : chatUnread}
                        </span>
                      )}
                    </Link>

                    {/* Notifications */}
                    {role !== 'admin' && <Link
                      to={notificationsPath}
                      className="group relative p-2.5 bg-gray-100 hover:bg-gradient-to-br hover:from-rose-500 hover:to-red-600 rounded-full transition-all duration-200"
                      title="Thông báo"
                      aria-label="Thông báo"
                    >
                      <Bell size={18} className="text-gray-700 group-hover:text-white transition-colors" />
                      {notifUnread > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 bg-gradient-to-br from-rose-500 to-red-600 rounded-full text-white text-[10px] flex items-center justify-center font-bold ring-2 ring-white animate-pulse">
                          {notifUnread > 99 ? '99+' : notifUnread}
                        </span>
                      )}
                    </Link>}

                    {/* Cart */}
                    <Link
                      to="/my-orders"
                      className="group relative p-2.5 bg-gray-100 hover:bg-gradient-to-br hover:from-[#FF6B35] hover:to-orange-500 rounded-full transition-all duration-200"
                      title="Giỏ đơn hàng"
                    >
                      <ShoppingCart size={18} className="text-gray-700 group-hover:text-white transition-colors" />
                      {cartCount > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 bg-gradient-to-br from-[#FF6B35] to-orange-500 rounded-full text-white text-[10px] flex items-center justify-center font-bold ring-2 ring-white">
                          {cartCount}
                        </span>
                      )}
                    </Link>

                    {/* User Dropdown */}
                    <div className="relative" ref={userMenuRef}>
                      <button
                        onClick={() => setUserMenuOpen(!userMenuOpen)}
                        className={`group flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full transition-all duration-200 border ${
                          userMenuOpen
                            ? 'bg-gradient-to-r from-blue-50 to-blue-50/50 border-blue-200'
                            : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="w-8 h-8 bg-gradient-to-br from-[#0A68FF] via-blue-600 to-[#003399] rounded-full flex items-center justify-center text-white text-xs font-bold shadow-md shadow-blue-500/30">
                          {user?.avatarUrl
                            ? <img src={apiMediaUrl(user.avatarUrl)} alt="" className="h-full w-full rounded-full object-cover" referrerPolicy="no-referrer" />
                            : user?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <span className="text-gray-900 text-sm font-semibold hidden md:block max-w-[100px] truncate">
                          {user?.name?.split(' ')[0] || 'Tài khoản'}
                        </span>
                        <ChevronDown size={14} className={`text-gray-500 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`} />
                      </button>

                      <AnimatePresence>
                        {userMenuOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.96 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            className="absolute right-0 top-full mt-3 w-72 bg-white rounded-2xl shadow-2xl shadow-gray-900/10 overflow-hidden z-50 border border-gray-100"
                          >
                            <div className="relative p-4 bg-gradient-to-br from-[#003399] via-[#0A68FF] to-blue-500 overflow-hidden">
                              <div className="absolute -top-6 -right-6 w-24 h-24 bg-white/10 rounded-full" />
                              <div className="absolute -bottom-8 -left-4 w-20 h-20 bg-white/10 rounded-full" />
                              <div className="relative flex items-center gap-3">
                                <div className="w-11 h-11 bg-white/20 backdrop-blur rounded-full flex items-center justify-center text-white font-bold text-base ring-2 ring-white/30">
                                  {user?.avatarUrl
                                    ? <img src={apiMediaUrl(user.avatarUrl)} alt="" className="h-full w-full rounded-full object-cover" referrerPolicy="no-referrer" />
                                    : user?.name?.charAt(0)?.toUpperCase() || 'U'}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-white truncate">{user?.name || 'Người dùng'}</p>
                                  <p className="text-xs text-white/80 truncate">{user?.email}</p>
                                </div>
                              </div>
                            </div>
                            <div className="p-2">
                              <Link to="/profile" className="group flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-blue-50 text-gray-700 transition-all duration-200" onClick={() => setUserMenuOpen(false)}>
                                <div className="w-9 h-9 bg-blue-100 group-hover:bg-blue-500 rounded-lg flex items-center justify-center transition-colors">
                                  <User size={16} className="text-blue-600 group-hover:text-white transition-colors" />
                                </div>
                                <span className="font-medium text-sm flex-1">Tài khoản</span>
                              </Link>
                              <Link to="/orders" className="group flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-emerald-50 text-gray-700 transition-all duration-200" onClick={() => setUserMenuOpen(false)}>
                                <div className="w-9 h-9 bg-emerald-100 group-hover:bg-emerald-500 rounded-lg flex items-center justify-center transition-colors">
                                  <ShoppingBag size={16} className="text-emerald-600 group-hover:text-white transition-colors" />
                                </div>
                                <span className="font-medium text-sm flex-1">Đơn hàng</span>
                              </Link>
                              <Link to="/trips" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-blue-50" onClick={() => setUserMenuOpen(false)}>
                                <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-100 text-blue-700"><Compass size={16} /></span>
                                Lịch trình của tôi
                              </Link>
                              <Link to="/favorites" className="group flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-rose-50 text-gray-700 transition-all duration-200" onClick={() => setUserMenuOpen(false)}>
                                <div className="w-9 h-9 bg-rose-100 group-hover:bg-rose-500 rounded-lg flex items-center justify-center transition-colors">
                                  <Heart size={16} className="text-rose-500 group-hover:text-white transition-colors" />
                                </div>
                                <span className="font-medium text-sm flex-1">Yêu thích</span>
                              </Link>
                              <Link to="/my-reviews" className="group flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-amber-50 text-gray-700 transition-all duration-200" onClick={() => setUserMenuOpen(false)}>
                                <div className="w-9 h-9 bg-amber-100 group-hover:bg-amber-500 rounded-lg flex items-center justify-center transition-colors">
                                  <Star size={16} className="text-amber-500 group-hover:text-white transition-colors" />
                                </div>
                                <span className="font-medium text-sm flex-1">Đánh giá của tôi</span>
                              </Link>
                            </div>
                            <div className="p-2 border-t border-gray-100">
                              <button onClick={handleLogout} className="group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-red-50 text-gray-700 hover:text-red-600 transition-all duration-200">
                                <div className="w-9 h-9 bg-red-100 group-hover:bg-red-500 rounded-lg flex items-center justify-center transition-colors">
                                  <LogOut size={16} className="text-red-500 group-hover:text-white transition-colors" />
                                </div>
                                <span className="font-medium text-sm flex-1 text-left">Đăng xuất</span>
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </>
                ) : (
                  <>
                    <Link to="/login" className="hidden sm:block px-5 py-2.5 text-gray-700 text-sm font-semibold rounded-full hover:bg-gray-100 transition-all duration-200">
                      Đăng nhập
                    </Link>
                    <Link to="/register" className="px-5 py-2.5 bg-gradient-to-r from-[#FF6B35] to-orange-500 hover:from-orange-600 hover:to-[#FF6B35] text-white text-sm font-bold rounded-full transition-all duration-200 shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-105 active:scale-95 flex items-center gap-1.5">
                      Đăng ký
                    </Link>
                  </>
                )}
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="lg:hidden p-2.5 bg-gray-100 hover:bg-gray-200 rounded-full transition-all duration-200 ml-1"
                  aria-label="Menu"
                >
                  {mobileMenuOpen ? <X size={20} className="text-gray-900" /> : <Menu size={20} className="text-gray-900" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden absolute inset-x-0 top-full bg-white/98 backdrop-blur-xl border-t border-gray-200 shadow-2xl"
            >
              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="container mx-auto px-4 py-4 max-h-[calc(100vh-80px)] overflow-y-auto"
              >
                {/* Services mobile */}
                <div className="mb-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">Dịch vụ</p>
                  <div className="grid grid-cols-2 gap-2">
                    {CategoryLinks.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.label}
                          to={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className="group flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-50 hover:bg-gradient-to-br hover:from-blue-50 hover:to-orange-50/30 transition-all"
                        >
                          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${item.color} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform`}>
                            <Icon size={14} className="text-white" strokeWidth={2.5} />
                          </div>
                          <span className="font-medium text-xs text-gray-700 group-hover:text-gray-900">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Nav links mobile */}
                <div className="border-t border-gray-100 pt-3">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">Khác</p>
                  {NavLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <Link
                        key={link.label}
                        to={link.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 text-gray-700 transition-colors"
                      >
                        <div className="w-8 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                          <Icon size={14} className="text-gray-500" />
                        </div>
                        <span className="font-medium text-sm">{link.label}</span>
                      </Link>
                    );
                  })}
                </div>

                {!isAuthenticated && (
                  <div className="border-t border-gray-100 pt-4 mt-2 grid grid-cols-2 gap-2">
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="px-4 py-3 text-center text-gray-700 font-semibold bg-gray-100 rounded-xl text-sm hover:bg-gray-200 transition-colors">
                      Đăng nhập
                    </Link>
                    <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="px-4 py-3 text-center text-white font-semibold bg-gradient-to-r from-[#FF6B35] to-orange-500 rounded-xl text-sm shadow-md shadow-orange-500/30">
                      Đăng ký
                    </Link>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer — Modern Dark */}
      <footer className="relative bg-gradient-to-br from-[#0A1B3D] via-[#0E2557] to-[#0A1B3D] text-gray-300 overflow-hidden">

        {/* Top border accent */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-400/50 to-transparent" />

        {/* Main footer content */}
        <div className="relative container mx-auto px-4 py-12">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-8">
            {/* Brand block */}
            <div className="col-span-2 md:col-span-4">
              <Link to="/" className="flex items-center gap-2.5 mb-5">
                <span className="text-2xl font-extrabold text-white tracking-tight">{siteSettings.siteName}</span>
              </Link>
              <p className="text-sm text-gray-400 leading-relaxed">
                {siteSettings.description}
              </p>
            </div>

            {/* Link columns */}
            <div className="col-span-1 md:col-span-2">
              <h3 className="font-bold text-white mb-4 text-xs uppercase tracking-wider">Về {siteSettings.siteName}</h3>
              <ul className="space-y-2.5 text-sm text-gray-400">
                <li><Link to="/info/about" className="hover:text-orange-400 transition-colors">Về chúng tôi</Link></li>
                <li><Link to="/info/news" className="hover:text-orange-400 transition-colors">Tin tức</Link></li>
                <li><Link to="/info/careers" className="hover:text-orange-400 transition-colors">Tuyển dụng</Link></li>
                <li><Link to="/info/contact" className="hover:text-orange-400 transition-colors">Liên hệ</Link></li>
              </ul>
            </div>

            <div className="col-span-1 md:col-span-3">
              <h3 className="font-bold text-white mb-4 text-xs uppercase tracking-wider">Hỗ trợ</h3>
              <ul className="space-y-2.5 text-sm text-gray-400">
                <li><Link to="/info/help-center" className="hover:text-orange-400 transition-colors">Trung tâm trợ giúp</Link></li>
                <li><Link to="/info/faq" className="hover:text-orange-400 transition-colors">Câu hỏi thường gặp</Link></li>
                <li><Link to="/info/refund-policy" className="hover:text-orange-400 transition-colors">Chính sách hoàn tiền</Link></li>
                <li><Link to="/info/report-issue" className="hover:text-orange-400 transition-colors">Báo cáo sự cố</Link></li>
              </ul>

              {/* Contact mini-block */}
              <div className="mt-5 space-y-2">
                <a href="tel:19001234" className="flex items-center gap-2 text-xs text-gray-300 hover:text-orange-400 transition-colors">
                  <Phone size={13} className="text-orange-400" />
                  <span className="font-semibold">{siteSettings.hotline}</span>
                </a>
                <a href={`mailto:${siteSettings.supportEmail}`} className="flex items-center gap-2 text-xs text-gray-400 hover:text-orange-400 transition-colors">
                  <Mail size={13} className="text-blue-400" />
                  <span>{siteSettings.supportEmail}</span>
                </a>
                <div className="flex items-start gap-2 text-xs text-gray-400">
                  <MapPin size={13} className="text-emerald-400 mt-0.5 shrink-0" />
                  <span>Hà Nội, Việt Nam</span>
                </div>
              </div>
            </div>

            <div className="col-span-2 md:col-span-3">
              <h3 className="font-bold text-white mb-4 text-xs uppercase tracking-wider">Pháp lý</h3>
              <ul className="space-y-2.5 text-sm text-gray-400">
                <li><Link to="/info/terms" className="hover:text-orange-400 transition-colors">Điều khoản sử dụng</Link></li>
                <li><Link to="/info/privacy" className="hover:text-orange-400 transition-colors">Chính sách bảo mật</Link></li>
                <li><Link to="/info/cookies" className="hover:text-orange-400 transition-colors">Chính sách cookie</Link></li>
              </ul>

              {/* App download badge */}
              <div className="mt-5">
                <p className="text-xs text-gray-500 mb-2">Tải ứng dụng</p>
                <div className="flex gap-2">
                  <Link to="/info/mobile-app" className="flex-1 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all">
                    <p className="text-[10px] text-gray-400 leading-none mb-0.5">Tải trên</p>
                    <p className="text-xs font-bold text-white leading-none">App Store</p>
                  </Link>
                  <Link to="/info/mobile-app" className="flex-1 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all">
                    <p className="text-[10px] text-gray-400 leading-none mb-0.5">Tải trên</p>
                    <p className="text-xs font-bold text-white leading-none">Google Play</p>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="mt-10 pt-6 border-t border-white/10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <p className="text-xs text-gray-500">
                © 2024 {siteSettings.siteName}. Mọi quyền được bảo lưu.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {['VISA', 'Mastercard', 'MoMo', 'ZaloPay', 'VNPay'].map((p) => (
                  <span
                    key={p}
                    className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-md text-gray-300 text-[11px] font-bold tracking-wider hover:bg-white/10 hover:border-white/20 transition-all"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </footer>
      {/* AI Chat Widget */}
      <AIChatWidget />
    </div>
  );
}
