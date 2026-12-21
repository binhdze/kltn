import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Briefcase, ShoppingCart, Wallet, Star } from 'lucide-react';
import { PageHeader, StatCard, StatusBadge } from '../../components/common';
import { partnerService } from '../../services/api';
import { walletService } from '../../services/walletService';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const formatShortCurrency = (value) => {
  if (value >= 1000000000) return `${(value / 1000000000).toFixed(1)}B`;
  if (value >= 1000000) return `${(value / 1000000).toFixed(0)}M`;
  return value?.toString() || '0';
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value || 0);

export default function PartnerDashboard() {
  const dispatch = useDispatch();
  const currentUser = useSelector((s) => s.auth.user);
  const partnerId = currentUser?.id || 'partner-1';
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [wallet, setWallet] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [dashRes, walletRes] = await Promise.all([
          partnerService.getDashboard(),
          walletService.snapshot().catch(() => null),
        ]);
        if (dashRes.success) {
          setStats(dashRes.data);
          setOrders(dashRes.data.recentOrders || []);
        }
        setWallet(walletRes);
      } catch {
        dispatch(showToast({ type: 'error', message: 'Lỗi tải dashboard' }));
      }
    };
    load();
  }, [partnerId, dispatch]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tổng quan"
        subtitle={`Chào mừng ${currentUser?.name || 'Đối tác'} quay trở lại! · Mã: ${partnerId}`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Briefcase}
          label="Tổng dịch vụ"
          value={stats?.totalServices || 0}
          color="bg-gradient-to-br from-purple-500 to-purple-600"
          iconBg="bg-purple-50"
          iconColor="text-purple-500"
        />
        <StatCard
          icon={ShoppingCart}
          label="Đơn đặt"
          value={stats?.totalOrders || 0}
          growth={8.2}
          color="bg-gradient-to-br from-blue-500 to-blue-600"
          iconBg="bg-blue-50"
          iconColor="text-blue-500"
        />
        <StatCard
          icon={Wallet}
          label="Doanh thu"
          value={`${formatShortCurrency(stats?.totalRevenue)}đ`}
          growth={stats?.revenueGrowth}
          color="bg-gradient-to-br from-green-500 to-green-600"
          iconBg="bg-green-50"
          iconColor="text-green-500"
        />
        <StatCard
          icon={Star}
          label="Đánh giá TB"
          value={`${stats?.averageRating || 0} ★`}
          color="bg-gradient-to-br from-yellow-500 to-yellow-600"
          iconBg="bg-yellow-50"
          iconColor="text-yellow-500"
        />
      </div>

      {wallet && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-[#FF6436] to-[#E85A2A] text-white rounded-2xl p-5">
            <div className="flex items-center gap-2 text-white/80 mb-2 text-sm">
              <Wallet size={18} /> Số dư khả dụng
            </div>
            <p className="text-2xl font-bold">{formatCurrency(wallet.balance)}</p>
            <Link to="/partner/payouts" className="text-xs text-white/80 mt-2 inline-block hover:underline">
              Rút tiền →
            </Link>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 text-yellow-600 mb-2 text-sm">
              <span>⏳</span> Đang chờ xử lý
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(wallet.pendingWithdrawal)}</p>
            <p className="text-xs text-gray-500 mt-1">Đang chờ admin duyệt</p>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 text-green-600 mb-2 text-sm">
              <span>📈</span> Tổng doanh thu
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(wallet.lifetimeSettlement)}</p>
            <p className="text-xs text-gray-500 mt-1">Từ khi bắt đầu</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-6 shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Đơn đặt gần đây</h3>
            <Link to="/partner/bookings" className="text-sm text-[#FF6436] hover:underline">
              Xem tất cả →
            </Link>
          </div>
          <div className="space-y-3">
            {orders.slice(0, 5).map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-gray-900 truncate">{order.serviceName}</p>
                  <p className="text-sm text-gray-500">{order.id}</p>
                </div>
                <StatusBadge status={order.status} />
              </div>
            ))}
            {orders.length === 0 && (
              <p className="text-center text-gray-500 py-6">Chưa có đơn đặt nào</p>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl p-6 shadow-sm"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Hành động nhanh</h3>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/partner/services/create" className="p-4 bg-[#FFF0EB] rounded-xl text-center hover:bg-[#FFE4D9] transition-colors">
              <div className="w-12 h-12 bg-[#FF6436] rounded-xl flex items-center justify-center mx-auto mb-2">
                <span className="text-white text-2xl">+</span>
              </div>
              <p className="font-medium text-gray-900 text-sm">Thêm dịch vụ</p>
            </Link>
            <Link to="/partner/bookings" className="p-4 bg-blue-50 rounded-xl text-center hover:bg-blue-100 transition-colors">
              <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-blue-500" />
              <p className="font-medium text-gray-900 text-sm">Xem đơn đặt</p>
            </Link>
            <Link to="/partner/revenue" className="p-4 bg-green-50 rounded-xl text-center hover:bg-green-100 transition-colors">
              <Wallet className="w-8 h-8 mx-auto mb-2 text-green-500" />
              <p className="font-medium text-gray-900 text-sm">Doanh thu</p>
            </Link>
            <Link to="/partner/messages" className="p-4 bg-purple-50 rounded-xl text-center hover:bg-purple-100 transition-colors">
              <span className="text-4xl">💬</span>
              <p className="font-medium text-gray-900 text-sm mt-1">Tin nhắn</p>
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}