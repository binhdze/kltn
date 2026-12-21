import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Search, RefreshCw, Loader2, ShoppingBag, Filter, X } from 'lucide-react';
import { PageHeader, StatusBadge, EmptyState, ErrorState } from '../../components/common';
import { adminService } from '../../services/adminService';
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

const SERVICE_TYPES = [
  { key: '', label: 'Tất cả' },
  { key: 'hotel', label: 'Khách sạn' },
  { key: 'tour', label: 'Tour' },
  { key: 'activity', label: 'Hoạt động' },
  { key: 'combo', label: 'Combo' },
  { key: 'flight', label: 'Bay' },
  { key: 'train', label: 'Tàu' },
  { key: 'bus', label: 'Xe khách' },
];

export default function AdminOrders() {
  const dispatch = useDispatch();
  const currentUser = useSelector((s) => s.auth.user);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [orders, setOrders] = useState([]);
  const [partners, setPartners] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [partnerFilter, setPartnerFilter] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('');
  const [serviceTypeFilter, setServiceTypeFilter] = useState('');

  const normalizeOrder = (o) => ({
    id: o.publicId || o.public_id || o.id,
    orderCode: o.orderCode || o.order_code || o.code || o.publicId || o.public_id,
    serviceName: o.serviceName || o.service_name || o.service?.name || '—',
    serviceType: o.serviceType || o.service_type || '',
    partnerId: o.partnerId || o.partner_id || null,
    partnerName: o.partnerName || o.partner_name || o.partner?.name || '',
    userName: o.userName || o.user_name || o.user?.name || o.guestName || o.guest_name || '—',
    userEmail: o.userEmail || o.user_email || o.user?.email || o.guestEmail || o.guest_email || '',
    userPhone: o.userPhone || o.user_phone || o.user?.phone || o.guestPhone || o.guest_phone || '',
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

  const fetchPartners = async () => {
    try {
      const data = await adminService.listPartners();
      setPartners(Array.isArray(data) ? data : data?.items || data?.content || []);
    } catch (err) {
      // silent — not critical
    }
  };

  const fetchOrders = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const params = {};
      if (dateFrom) params.startDate = dateFrom;
      if (dateTo) params.endDate = dateTo;
      if (partnerFilter) params.partnerId = partnerFilter;
      if (paymentMethodFilter) params.paymentMethod = paymentMethodFilter;
      if (serviceTypeFilter) params.serviceType = serviceTypeFilter;
      const data = await adminService.listOrders(params);
      const list = (Array.isArray(data) ? data : data?.items || data?.content || [])
        .map(normalizeOrder)
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setOrders(list);
    } catch (err) {
      setLoadError(err.message || 'Lỗi kết nối');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchPartners(); }, []);
  useEffect(() => { fetchOrders(); }, [dateFrom, dateTo, partnerFilter, paymentMethodFilter, serviceTypeFilter]);

  const resetFilters = () => {
    setDateFrom('');
    setDateTo('');
    setPartnerFilter('');
    setPaymentMethodFilter('');
    setServiceTypeFilter('');
  };

  const filteredOrders = useMemo(() => orders.filter((o) => {
    const matchSearch =
      !searchTerm ||
      o.serviceName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.orderCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.userEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.partnerName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchSearch && matchStatus;
  }), [orders, searchTerm, statusFilter]);

  const statusCounts = useMemo(() => ({
    all: orders.length,
    pending: orders.filter((o) => o.status === 'pending').length,
    confirmed: orders.filter((o) => o.status === 'confirmed').length,
    completed: orders.filter((o) => o.status === 'completed').length,
    cancelled: orders.filter((o) => o.status === 'cancelled').length,
  }), [orders]);

  const activeFiltersCount = [dateFrom, dateTo, partnerFilter, paymentMethodFilter, serviceTypeFilter].filter(Boolean).length;

  if (loadError) {
    return <ErrorState title="Không tải được đơn hàng" message={loadError} onRetry={fetchOrders} />;
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Đơn hàng"
        subtitle={`${orders.length} đơn · ${currentUser?.name || 'Admin'}`}
        actions={
          <button
            onClick={fetchOrders}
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
              statusFilter === s.key ? 'bg-[#0A68FF] text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {s.label}
            <span className={`px-2 py-0.5 rounded-full text-xs ${statusFilter === s.key ? 'bg-white/20' : 'bg-gray-200 text-gray-600'}`}>
              {statusCounts[s.key] || 0}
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
              placeholder="Tìm theo mã đơn, dịch vụ, khách hàng, đối tác..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-2.5 rounded-xl border inline-flex items-center gap-2 ${
              activeFiltersCount > 0 ? 'bg-[#0A68FF] text-white border-[#0A68FF]' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Filter size={18} />
            Lọc {activeFiltersCount > 0 && `(${activeFiltersCount})`}
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-gray-100">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Từ ngày</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Đến ngày</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Loại dịch vụ</label>
              <select
                value={serviceTypeFilter}
                onChange={(e) => setServiceTypeFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
              >
                {SERVICE_TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Đối tác</label>
              <select
                value={partnerFilter}
                onChange={(e) => setPartnerFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
              >
                <option value="">Tất cả</option>
                {partners.map(p => (
                  <option key={p.id || p.partnerId} value={p.id || p.partnerId}>
                    {p.companyName || p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Phương thức</label>
              <select
                value={paymentMethodFilter}
                onChange={(e) => setPaymentMethodFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
              >
                {PAYMENT_METHODS.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}
              </select>
            </div>
            {activeFiltersCount > 0 && (
              <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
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
          <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="w-12 h-12" />}
          title="Không có đơn hàng nào"
          description={searchTerm || activeFiltersCount > 0 || statusFilter !== 'all' ? 'Thử thay đổi bộ lọc' : 'Đơn hàng từ khách sẽ hiển thị ở đây'}
        />
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Mã đơn / Ngày</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Dịch vụ / Đối tác</th>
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
                      <p className="font-mono font-semibold text-[#0A68FF]">{order.orderCode}</p>
                      <p className="text-xs text-gray-500 mt-1">{formatDateTime(order.createdAt)}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{order.serviceName}</p>
                      <p className="text-xs text-gray-500 capitalize mt-1">
                        {order.serviceType && (
                          <span className="inline-block bg-blue-50 text-blue-700 px-2 py-0.5 rounded mr-2">
                            {order.serviceType}
                          </span>
                        )}
                        {order.partnerName || '—'}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-gray-900">{order.userName}</p>
                      <p className="text-xs text-gray-500">{order.userEmail}</p>
                      {order.userPhone && <p className="text-xs text-gray-500">{order.userPhone}</p>}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <p className="font-bold text-[#0A68FF]">{formatCurrency(order.totalPrice)}</p>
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
                      <Link to={`/admin/orders/${order.id}`} className="text-[#0A68FF] hover:underline font-medium">
                        Chi tiết →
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
