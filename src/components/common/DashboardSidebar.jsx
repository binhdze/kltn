import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, LogOut, ChevronLeft } from 'lucide-react';
import { useState } from 'react';

export default function DashboardSidebar({
  brand = { logoBg: 'var(--color-brand)', initials: 'V', name: 'VinTravel', role: 'Quản tr9 viên', homePath: '/' },
  menuItems = [],
  badgeByPath = {},
  user,
  pendingPartnerRegs = 0,
  onLogout,
  pendingDecorator,
  className = '',
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const isActive = (path) => {
    if (path === brand.homePath) {
      // exact match for index-like paths (e.g. /admin)
      return window.location.pathname === path;
    }
    return window.location.pathname === path || window.location.pathname.startsWith(path + '/');
  };

  const itemsWithBadge = menuItems.map((it) => {
    let badge = badgeByPath[it.path];
    if (!badge && it.showBadge && pendingPartnerRegs) badge = pendingPartnerRegs;
    return { ...it, badge };
  });

  return (
    <div className={`vt-sidebar flex flex-col h-full ${className}`}>
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[var(--color-border-subtle)]">
        <Link to={brand.homePath} className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-lg grid place-items-center text-white font-bold text-sm shrink-0"
            style={{ backgroundColor: brand.logoBg }}
            aria-hidden="true"
          >
            {brand.initials}
          </div>
          {!collapsed && (
            <span className="text-base font-bold text-[var(--color-text-primary)] truncate">
              {brand.name}
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Mx r"ng thanh bên' : 'Thu gọn thanh bên'}
          className="p-1.5 rounded-md text-[var(--color-text-tertiary)] hover:bg-[var(--color-neutral-100)] hover:text-[var(--color-text-primary)] hidden lg:grid place-items-center"
        >
          {collapsed ? <ChevronLeft size={16} /> : <Menu size={16} />}
        </button>
      </div>

      {/* Optional CTA (e.g. "+ Thêm d9ch vụ" cho Partner) */}
      {brand.cta && !collapsed && (
        <div className="p-4">
          <Link to={brand.cta.href} className="vt-btn vt-btn-outline w-full">
            {brand.cta.label}
          </Link>
        </div>
      )}

      {/* Menu */}
      <nav className="flex-1 px-3 py-3 overflow-y-auto" aria-label="Menu điều hướng">
        <ul className="space-y-0.5">
          {itemsWithBadge.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;
            const content = (
              <>
                {Icon && (
                  <Icon
                    size={collapsed ? 18 : 16}
                    strokeWidth={active ? 2.2 : 1.8}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                )}
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.badge > 0 && (
                  <span className="ml-auto text-[11px] font-bold bg-[var(--color-danger)] text-white rounded-full min-w-5 h-5 grid place-items-center px-1.5">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </>
            );
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`vt-sidebar-item ${active ? 'active' : ''} ${collapsed ? 'justify-center px-0 h-10' : ''}`}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                >
                  {content}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User footer */}
      <div className="p-3 border-t border-[var(--color-border-subtle)] relative">
        {collapsed ? (
          <button
            type="button"
            onClick={() => setShowUserMenu((v) => !v)}
            className="w-9 h-9 rounded-lg grid place-items-center text-white font-semibold mx-auto"
            style={{ backgroundColor: brand.logoBg }}
            aria-label="Mx menu tài khoản"
          >
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowUserMenu((v) => !v)}
            className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[var(--color-neutral-50)] transition-colors text-left"
          >
            <div
              className="w-9 h-9 rounded-lg grid place-items-center text-white font-semibold shrink-0"
              style={{ backgroundColor: brand.logoBg }}
            >
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-[var(--color-text-primary)] truncate">
                {user?.name || 'Tài khoản'}
              </p>
              <p className="text-xs text-[var(--color-text-tertiary)] truncate">{brand.role}</p>
            </div>
          </button>
        )}

        <AnimatePresence>
          {showUserMenu && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.15 }}
              className={`absolute ${collapsed ? 'left-full ml-2 bottom-0' : 'left-2 right-2 bottom-full mb-2'} bg-[var(--color-bg-elevated)] rounded-lg shadow-[var(--shadow-lg)] border border-[var(--color-border-subtle)] py-1 z-30`}
            >
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  onLogout?.();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-light)] transition-colors"
              >
                <LogOut size={15} />
                Đăng xuất
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
