import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Search, RefreshCw, Loader2, Calendar, Filter, X } from 'lucide-react';
import { PageHeader, StatusBadge, EmptyState, ErrorState } from '../../components/common';
import { partnerService } from '../../services/partnerService';
import { showToast } from '../../store/slices/toastSlice';

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value || 0);

const formatDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
};

const PAYMENT_METHODS = [
  { key: '', label: 'Tất cả' },
  { key: 'qr', label: 'QR Code' },
  { key: 'bank', label: 'Chuyển khoản' },
  { key: 'momo', label: 'MoMo' },
  { key: 'vnpay', label: 'VNPay' },
  { key: 'payos', label: 'PayOS' },
  { key: 'cash', label: 'Tiền mặt' },
];

export default function PartnerBookings() {
  const dispatch = useDispatch();
  const currentUser = useSelector((s) => s.auth.user);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [orders, setOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('');

  const normalizeOrder = (o) => ({
    id: o.publicId || o.public_id || o.id,
    orderCode: o.orderCode || o.order_code || o.code || o.publicId || o.public_id,
    serviceName: o.serviceName || o.service_name || o.service?.name || '—',
    serviceType: o.serviceType || o.service_type || '',
    userName: o.userName || o.user_name || o.user?.name || o.guestName || o.guest_name || '—',
    userPhone: o.userPhone || o.user_phone || o.user?.phone || o.guestPhone || o.guest_phone || '',
    userEmail: o.userEmail || o.user_email || o.user?.email || o.guestEmail || o.guest_email || '',
    unitPrice: o.unitPrice || o.unit_price || 0,
    quantity: o.quantity || 1,
    nights: o.nights || 1,
    subtotal: o.subtotal || 0,
    discountAmount: o.discountAmount || o.discount_amount || 0,
    totalPrice: o.totalPrice || o.total_price || o.amount || 0,
    paymentMethod: o.paymentMethod || o.payment_method || '',
    status: o.status || 'pending',
    paymentStatus: o.paymentStatus || o.payment_status || 'pending',
    createdAt: o.createdAt || o.created_at,
    checkIn: o.checkIn || o.check_in || null,
    checkOut: o.checkOut || o.check_out || null,
  });

  const fetchBookings = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const params = {};
      if (dateFrom) params.startDate = dateFrom;
      if (dateTo) params.endDate = dateTo;
      if (paymentMethodFilter) params.paymentMethod = paymentMethodFilter;
      const data = await partnerService.listBookings(params);
      const list = (Array.isArray(data) ? data : data?.items || data?.content || [])
        .map(normalizeOrder)
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setOrders(list);
    } catch (err) {
      setLoadError(err.message || 'Lỗi tải dữ liệu');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFrom, dateTo, paymentMethodFilter]);

  const resetFilters = () => {
    setDateFrom('');
    setDateTo('');
    setPaymentMethodFilter('');
  };

  const counts = useMemo(
    () => ({
      all: orders.length,
      pending: orders.filter((o) => o.status === 'pending').length,
      confirmed: orders.filter((o) => o.status === 'confirmed').length,
      completed: orders.filter((o) => o.status === 'completed').length,
      cancelled: orders.filter((o) => o.status === 'cancelled').length,
    }),
    [orders]
  );

  const filteredOrders = useMemo(
    () =>
      orders.filter((o) => {
        const matchSearch =
          !searchTerm ||
          o.serviceName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          o.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          o.userEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          o.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          o.orderCode?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchStatus = statusFilter === 'all' || o.status === statusFilter;
        return matchSearch && matchStatus;
      }),
    [orders, searchTerm, statusFilter]
  );

  const activeFiltersCount = [dateFrom, dateTo, paymentMethodFilter].filter(Boolean).length;

  if (loadError) {
    return <ErrorState title="Không tải được đơn đặt" message={loadError} onRetry={fetchBookings} />;
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Đơn đặt"
        subtitle={`${orders.length} đơn · ${currentUser?.name || 'Đối tác'}`}
        actions={
          <button
            onClick={fetchBookings}
            disabled={isLoading}
            className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 inline-flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} /> Làm mới
          </button>
        }
      />

      <div className="bg-white rounded-xl p-2 shadow-sm flex gap-1 overflow-x-auto">
        {[
          { key: 'all', label: 'Tất cả' },
          { key: 'pending', label: 'Chờ xử lý' },
          { key: 'confirmed', label: 'Đã xác nhận' },
          { key: 'completed', label: 'Hoàn thành' },
          { key: 'cancelled', label: 'Đã hủy' },
        ].map((s) => (
          <button
            key={s.key}
            onClick={() => setStatusFilter(s.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 ${
              statusFilter === s.key ? 'bg-[#FF6436] text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {s.label}
            <span className={`px-2 py-0.5 rounded-full text-xs ${statusFilter === s.key ? 'bg-white/20' : 'bg-gray-200 text-gray-600'}`}>
              {counts[s.key] || 0}
            </span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex gap-2 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Tìm theo mã đơn, dịch vụ, khách hàng..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-2.5 rounded-xl border inline-flex items-center gap-2 ${
              activeFiltersCount > 0 ? 'bg-[#FF6436] text-white border-[#FF6436]' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Filter size={18} />
            Lọc {activeFiltersCount > 0 && `(${activeFiltersCount})`}
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-gray-100">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Từ ngày</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Đến ngày</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Phương thức thanh toán</label>
              <select
                value={paymentMethodFilter}
                onChange={(e) => setPaymentMethodFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
              >
                {PAYMENT_METHODS.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}
              </select>
            </div>
            {activeFiltersCount > 0 && (
              <div className="sm:col-span-3 flex justify-end">
                <button
                  onClick={resetFilters}
                  className="text-sm text-gray-600 hover:text-gray-900 inline-flex items-center gap-1"
                >
                  <X size={14} /> Xóa bộ lọc
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-12 h-12 animate-spin text-[#FF6436]" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-12 h-12" />}
          title="Không có đơn đặt nào"
          description={searchTerm || activeFiltersCount > 0 || statusFilter !== 'all' ? 'Thử thay đổi bộ lọc' : 'Đơn đặt từ khách hàng sẽ hiển thị ở đây'}
        />
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Mã đơn / Ngày đặt</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Dịch vụ</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Khách hàng</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Tổng tiền</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">Thanh toán</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">Trạng thái</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <p className="font-mono font-semibold text-[#FF6436]">{order.orderCode}</p>
                      <p className="text-xs text-gray-500 mt-1">{formatDateTime(order.createdAt)}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{order.serviceName}</p>
                      {order.serviceType && (
                        <span className="inline-block bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs mt-1 capitalize">
                          {order.serviceType}
                        </span>
                      )}
                      {order.checkIn && order.checkOut && (
                        <p className="text-xs text-gray-500 mt-1">
                          {order.checkIn} → {order.checkOut}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-gray-900">{order.userName}</p>
                      {order.userPhone && <p className="text-sm text-gray-500">{order.userPhone}</p>}
                      {order.userEmail && <p className="text-xs text-gray-500">{order.userEmail}</p>}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <p className="font-bold text-[#FF6436]">{formatCurrency(order.totalPrice)}</p>
                      {order.discountAmount > 0 && (
                        <p className="text-xs text-green-600">-{formatCurrency(order.discountAmount)}</p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <StatusBadge status={order.paymentStatus} label={order.paymentMethod?.toUpperCase() || 'Chưa rõ'} />
                    </td>
                    <td className="px-6 py-4 text-center">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link to={`/partner/bookings/${order.id}`} className="text-[#FF6436] hover:underline font-medium">
                        Xem chi tiết →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </motion.div>
  );
}
