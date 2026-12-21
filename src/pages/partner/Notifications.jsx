import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bell, Check, CheckCheck, RefreshCw, Star, ShoppingCart,
  Flag, DollarSign, MessageSquare, Settings as SettingsIcon, Info,
} from 'lucide-react';
import { PageHeader, Button, EmptyState, StatCard } from '../../components/common';
import { partnerService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch, useSelector } from 'react-redux';

const TYPE_META = {
  service_approval: { icon: Flag, color: 'text-blue-600 bg-blue-50', label: 'Duyệt dịch vụ' },
  review: { icon: Star, color: 'text-yellow-600 bg-yellow-50', label: 'Đánh giá' },
  booking: { icon: ShoppingCart, color: 'text-green-600 bg-green-50', label: 'Đơn đặt' },
  payout: { icon: DollarSign, color: 'text-purple-600 bg-purple-50', label: 'Thanh toán' },
  system: { icon: Info, color: 'text-gray-600 bg-gray-100', label: 'Hệ thống' },
  message: { icon: MessageSquare, color: 'text-orange-600 bg-orange-50', label: 'Tin nhắn' },
};

export default function PartnerNotifications() {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const partnerId = user?.partnerId || user?.id || 'partner-1';
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all'); // all | unread

  const fetchNotifs = async () => {
    setIsLoading(true);
    try {
      const res = await partnerService.getNotifications({
        partnerId,
        status: filter,
      });
      if (res.success) setNotifications(res.data || []);
    } catch {
      dispatch(showToast({ type: 'error', message: 'Không tải được thông báo' }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const handleMarkRead = async (id) => {
    const res = await partnerService.markNotificationRead(id);
    if (res.success) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    }
  };

  const handleMarkAllRead = async () => {
    const res = await partnerService.markAllNotificationsRead();
    if (res.success) {
      dispatch(showToast({ type: 'success', message: 'Đã đánh dấu đọc tất cả' }));
      fetchNotifs();
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Thông báo"
        subtitle={`${unreadCount} thông báo chưa đọc`}
        actions={
          <>
            <Button variant="outline" onClick={fetchNotifs}>
              <RefreshCw size={16} /> Làm mới
            </Button>
            {unreadCount > 0 && (
              <Button variant="outline" onClick={handleMarkAllRead}>
                <CheckCheck size={16} /> Đọc tất cả
              </Button>
            )}
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Tổng thông báo"
          value={notifications.length}
          icon={<Bell className="text-[#FF6436]" />}
        />
        <StatCard
          label="Chưa đọc"
          value={unreadCount}
          icon={<Bell className="text-orange-500" />}
          accent={unreadCount > 0 ? 'orange' : 'default'}
        />
        <StatCard
          label="Đã đọc"
          value={notifications.length - unreadCount}
          icon={<CheckCheck className="text-green-500" />}
        />
        <StatCard
          label="Hôm nay"
          value={
            notifications.filter((n) => {
              const d = new Date(n.createdAt);
              const today = new Date();
              return d.toDateString() === today.toDateString();
            }).length
          }
          icon={<Info className="text-blue-500" />}
        />
      </div>

      {/* Filter tabs */}
      <div className="bg-white rounded-xl p-2 shadow-sm flex gap-1 overflow-x-auto">
        {[
          { key: 'all', label: 'Tất cả' },
          { key: 'unread', label: 'Chưa đọc' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 ${
              filter === tab.key
                ? 'bg-[#FF6436] text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
            <span className={`px-2 py-0.5 rounded-full text-xs ${
              filter === tab.key ? 'bg-white/20' : 'bg-gray-200 text-gray-600'
            }`}>
              {tab.key === 'all'
                ? notifications.length
                : unreadCount}
            </span>
          </button>
        ))}
      </div>

      {/* Notifications list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6436]" />
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-12 h-12" />}
          title="Không có thông báo"
          description="Bạn sẽ nhận được thông báo khi có sự kiện mới"
        />
      ) : (
        <div className="bg-white rounded-xl shadow-sm divide-y divide-gray-100">
          {notifications.map((n) => {
            const type = String(n.type || '').toLowerCase();
            const meta = TYPE_META[type === 'chat_message' ? 'message' : type] || TYPE_META.system;
            const Icon = meta.icon;
            // Older partner notifications stored a bare order ID or a customer-side message path.
            let link = typeof n.link === 'string' ? n.link : '';
            if (type === 'new_order' && /^[\w-]+$/.test(link)) link = `/partner/bookings/${link}`;
            if (type === 'chat_message' && /^\/messages\/[\w-]+$/.test(link)) link = `/partner${link}`;
            const canOpen = /^\/partner\/(?:bookings|messages|services|reviews|payouts|support)(?:\/[\w-]+)?$/.test(link);
            return (
              <motion.div
                key={n.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`p-4 hover:bg-gray-50 transition-colors ${
                  !n.read ? 'bg-orange-50/30' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.color}`}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className={`font-semibold text-sm ${!n.read ? 'text-gray-900' : 'text-gray-700'}`}>
                          {n.title}
                        </p>
                        {!n.read && (
                          <span className="w-2 h-2 bg-[#FF6436] rounded-full" />
                        )}
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600">
                          {meta.label}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500 shrink-0">
                        {formatRelativeTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed mb-2">
                      {n.body || n.message}
                    </p>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      {canOpen && (
                        <Link
                          to={link}
                          onClick={() => !n.read && handleMarkRead(n.id)}
                          className="text-xs text-[#FF6436] hover:underline font-medium"
                        >
                          Xem chi tiết →
                        </Link>
                      )}
                      {!n.read && (
                        <button
                          onClick={() => handleMarkRead(n.id)}
                          className="text-xs text-gray-500 hover:text-gray-700 inline-flex items-center gap-1"
                        >
                          <Check size={14} /> Đánh dấu đã đọc
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

function formatRelativeTime(iso) {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now - date;
  const diffMin = Math.floor(diffMs / (60 * 1000));
  const diffHour = Math.floor(diffMs / (3600 * 1000));
  const diffDay = Math.floor(diffMs / (86400 * 1000));

  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  if (diffHour < 24) return `${diffHour} giờ trước`;
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}
