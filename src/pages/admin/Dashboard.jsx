import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Users, ShoppingCart, Wallet, Star, Building2, Loader2 } from 'lucide-react';
import { PageHeader, StatCard, StatusBadge, ErrorState } from '../../components/common';
import { adminService } from '../../services/adminService';
import { showToast } from '../../store/slices/toastSlice';

const formatShortCurrency = (value) => {
  if (value >= 1000000000) return `${(value / 1000000000).toFixed(1)}B`;
  if (value >= 1000000) return `${(value / 1000000).toFixed(0)}M`;
  return (value || 0).toString();
};

export default function AdminDashboard() {
  const dispatch = useDispatch();
  const currentUser = useSelector((s) => s.auth.user);
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const [dashData, orderData] = await Promise.all([
          adminService.getDashboard().catch(() => ({})),
          adminService.listOrders({ size: 5 }).catch(() => []),
        ]);
        setStats(dashData || {});
        const list = Array.isArray(orderData) ? orderData : (orderData?.items || orderData?.content || []);
        const normalized = list.map((o) => ({
          id: o.publicId || o.id,
          serviceName: o.serviceName || o.service?.name || '—',
          orderCode: o.orderCode || o.code || o.publicId,
          status: o.status || 'pending',
        }));
        setOrders(normalized);
      } catch (err) {
        setLoadError(err.message || 'Lỗi tải dashboard');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [dispatch]);

  if (loadError) {
    return <ErrorState title="Không tải được dashboard" message={loadError} onRetry={() => window.location.reload()} />;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tổng quan"
        subtitle={`Chào mừng ${currentUser?.name || 'Admin'} quay trở lại!`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <StatCard
          icon={Wallet}
          label="Doanh thu"
          value={`${formatShortCurrency(stats?.revenue?.total || stats?.totalRevenue || 0)}đ`}
          growth={stats?.revenue?.growth || stats?.revenueGrowth}
          color="bg-gradient-to-br from-green-500 to-green-600"
          iconBg="bg-green-50"
          iconColor="text-green-500"
        />
        <StatCard
          icon={Users}
          label="Người dùng"
          value={(stats?.users?.total || stats?.totalUsers || 0).toLocaleString()}
          growth={stats?.users?.growth}
          color="bg-gradient-to-br from-blue-500 to-blue-600"
          iconBg="bg-blue-50"
          iconColor="text-blue-500"
        />
        <StatCard
          icon={ShoppingCart}
          label="Đơn hàng"
          value={stats?.orders?.total || stats?.totalOrders || orders.length}
          color="bg-gradient-to-br from-purple-500 to-purple-600"
          iconBg="bg-purple-50"
          iconColor="text-purple-500"
        />
        <StatCard
          icon={Star}
          label="Đối tác"
          value={stats?.partners?.total || stats?.totalPartners || 0}
          color="bg-gradient-to-br from-orange-500 to-orange-600"
          iconBg="bg-orange-50"
          iconColor="text-orange-500"
        />
        <StatCard
          icon={Building2}
          label="Dịch vụ"
          value={stats?.services?.total || stats?.totalServices || 0}
          color="bg-gradient-to-br from-cyan-500 to-cyan-600"
          iconBg="bg-cyan-50"
          iconColor="text-cyan-500"
        />
        <StatCard
          icon={ShoppingCart}
          label="Đơn chờ"
          value={stats?.orders?.pending || stats?.pendingOrders || 0}
          color="bg-gradient-to-br from-yellow-500 to-yellow-600"
          iconBg="bg-yellow-50"
          iconColor="text-yellow-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-6 shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Đơn hàng gần đây</h3>
            <Link to="/admin/orders" className="text-sm text-[#0A68FF] hover:underline">
              Xem tất cả →
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">Chưa có đơn hàng nào</p>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 5).map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 truncate">{order.serviceName}</p>
                    <p className="text-sm text-gray-500 font-mono">{order.orderCode}</p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl p-6 shadow-sm"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Hành động nhanh</h3>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/admin/users" className="p-4 bg-blue-50 rounded-xl text-center hover:bg-blue-100 transition-colors">
              <Users className="w-8 h-8 mx-auto mb-2 text-blue-500" />
              <p className="font-medium text-gray-900 text-sm">Người dùng</p>
            </Link>
            <Link to="/admin/partners" className="p-4 bg-orange-50 rounded-xl text-center hover:bg-orange-100 transition-colors">
              <Building2 className="w-8 h-8 mx-auto mb-2 text-orange-500" />
              <p className="font-medium text-gray-900 text-sm">Đối tác</p>
            </Link>
            <Link to="/admin/services" className="p-4 bg-purple-50 rounded-xl text-center hover:bg-purple-100 transition-colors">
              <Star className="w-8 h-8 mx-auto mb-2 text-purple-500" />
              <p className="font-medium text-gray-900 text-sm">Dịch vụ</p>
            </Link>
            <Link to="/admin/promotions" className="p-4 bg-green-50 rounded-xl text-center hover:bg-green-100 transition-colors">
              <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-green-500" />
              <p className="font-medium text-gray-900 text-sm">Khuyến mãi</p>
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
