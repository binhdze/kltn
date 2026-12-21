import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, RefreshCw, ShoppingBag, MessageCircle, Info } from 'lucide-react';
import { notificationService } from '../../services/api';

const TYPE_META = {
  booking: { icon: ShoppingBag, className: 'bg-emerald-50 text-emerald-600', label: 'Đặt chỗ' },
  order: { icon: ShoppingBag, className: 'bg-emerald-50 text-emerald-600', label: 'Đơn hàng' },
  payment: { icon: ShoppingBag, className: 'bg-blue-50 text-blue-600', label: 'Thanh toán' },
  message: { icon: MessageCircle, className: 'bg-violet-50 text-violet-600', label: 'Tin nhắn' },
  system: { icon: Info, className: 'bg-gray-100 text-gray-600', label: 'Hệ thống' },
  new_order: { icon: ShoppingBag, className: 'bg-emerald-50 text-emerald-600', label: 'Đơn mới' },
  payment_submitted: { icon: ShoppingBag, className: 'bg-blue-50 text-blue-600', label: 'Chờ kiểm tra chuyển khoản' },
  completion_requested: { icon: ShoppingBag, className: 'bg-emerald-50 text-emerald-600', label: 'Chờ duyệt hoàn thành' },
};

function relativeTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return 'Vừa xong';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} phút trước`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} giờ trước`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}

function notificationLink(item, admin) {
  const { link } = item;
  if (typeof link !== 'string') return null;
  if (!admin) return /^\/(?:orders|messages|support)(?:\/[\w-]+)?$/.test(link) ? link : null;
  if (/^\/admin\/orders\/[\w-]+$/.test(link)) return link;
  if (/^\/admin\/support(?:\/[\w-]+)?$/.test(link)) return '/admin/support';
  if (item.type === 'completion_requested' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(link)) {
    return `/admin/orders/${link}`;
  }
  return null;
}

export default function NotificationsPage({ admin = false }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  const load = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    if (showLoading) setError('');
    try {
      const data = await notificationService.listMine();
      setItems(Array.isArray(data) ? data : []);
    } catch (requestError) {
      if (showLoading) setError(requestError?.message || 'Không thể tải thông báo');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    if (!admin) return;
    const refresh = () => load(false);
    const timer = window.setInterval(refresh, 10000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [admin, load]);

  const unreadCount = items.filter((item) => !item.read).length;
  const visibleItems = useMemo(
    () => filter === 'unread' ? items.filter((item) => !item.read) : items,
    [filter, items]
  );

  const markRead = async (item) => {
    if (item.read) return;
    try {
      await notificationService.markRead(item.id);
      setItems((current) => current.map((entry) =>
        entry.id === item.id ? { ...entry, read: true } : entry
      ));
      if (admin) window.dispatchEvent(new Event('vintravel:notifications-read'));
    } catch (requestError) {
      setError(requestError?.message || 'Không thể đánh dấu đã đọc');
    }
  };

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      if (admin) window.dispatchEvent(new Event('vintravel:notifications-read'));
    } catch (requestError) {
      setError(requestError?.message || 'Không thể đánh dấu tất cả đã đọc');
    }
  };

  return (
    <main className="container mx-auto max-w-5xl px-4 py-8 md:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
        <div>
          <p className="text-sm font-bold text-[#0A68FF] uppercase tracking-wider">{admin ? 'Quản trị viên' : 'Tài khoản'}</p>
          <h1 className="text-3xl font-extrabold text-gray-900 mt-1">Thông báo</h1>
          <p className="text-sm text-gray-500 mt-1">{unreadCount} thông báo chưa đọc</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => load()} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm font-semibold hover:bg-gray-50">
            <RefreshCw size={16} /> Làm mới
          </button>
          {unreadCount > 0 && (
            <button type="button" onClick={markAllRead} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A68FF] text-white text-sm font-semibold hover:bg-blue-700">
              <CheckCheck size={16} /> Đọc tất cả
            </button>
          )}
        </div>
      </div>

      <div className="inline-flex p-1 bg-gray-100 rounded-xl mb-5">
        {[['all', `Tất cả (${items.length})`], ['unread', `Chưa đọc (${unreadCount})`]].map(([value, label]) => (
          <button key={value} type="button" onClick={() => setFilter(value)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${filter === value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
            {label}
          </button>
        ))}
      </div>

      {error && <div role="alert" className="p-4 rounded-xl bg-red-50 text-red-700 mb-5">{error}</div>}
      {loading ? (
        <div className="py-20 text-center text-gray-500">Đang tải thông báo...</div>
      ) : visibleItems.length === 0 ? (
        <div className="py-20 px-5 bg-white border border-gray-100 rounded-2xl text-center">
          <Bell className="mx-auto text-gray-300 mb-3" size={44} />
          <h2 className="font-bold text-gray-900">Không có thông báo</h2>
          <p className="text-sm text-gray-500 mt-1">{admin
            ? 'Đơn đặt chỗ và yêu cầu xử lý mới sẽ xuất hiện tại đây.'
            : 'Thông tin xác nhận đặt chỗ, thanh toán và tin nhắn mới sẽ xuất hiện tại đây.'}</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden divide-y divide-gray-100 shadow-sm">
          {visibleItems.map((item) => {
            const meta = TYPE_META[String(item.type || '').toLowerCase()] || TYPE_META.system;
            const Icon = meta.icon;
            const body = item.body || item.message || '';
            const link = notificationLink(item, admin);
            const content = (
              <div className="flex gap-3 min-w-0">
                <span className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${meta.className}`}><Icon size={19} /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm text-gray-900">{item.title}</strong>
                    {!item.read && <span className="w-2 h-2 rounded-full bg-[#FF6B35]" />}
                    <span className="text-[11px] px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">{meta.label}</span>
                  </span>
                  <span className="block text-sm text-gray-600 mt-1 leading-relaxed">{body}</span>
                  <span className="block text-xs text-gray-400 mt-2">{relativeTime(item.createdAt || item.created_at)}</span>
                </span>
              </div>
            );
            return (
              <div key={item.publicId || item.id} className={`p-4 md:p-5 ${!item.read ? 'bg-orange-50/40' : ''}`}>
                {link ? (
                  <Link to={link} onClick={() => markRead(item)} className="block hover:opacity-80 transition">{content}</Link>
                ) : (
                  <button type="button" onClick={() => markRead(item)} className="block w-full text-left hover:opacity-80 transition">{content}</button>
                )}
                {!item.read && (
                  <button type="button" onClick={() => markRead(item)} className="mt-3 ml-14 inline-flex items-center gap-1 text-xs font-semibold text-[#0A68FF] hover:underline">
                    <Check size={13} /> Đánh dấu đã đọc
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
