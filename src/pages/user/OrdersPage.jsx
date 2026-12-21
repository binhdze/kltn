import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calendar, Clock, MapPin, ChevronRight, Star,
  CheckCircle, XCircle, Hourglass, Wallet, Loader2,
  Ticket, Search
} from 'lucide-react';
import { Button } from '../../components/common';
import { bookingService, reviewService } from '../../services/api';
import { useState, useEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { showToast } from '../../store/slices/toastSlice';

const STATUS_CONFIG = {
  pending:    { icon: Hourglass,  color: 'text-yellow-700', bg: 'bg-yellow-50',  label: 'Chờ xác nhận' },
  confirmed:  { icon: CheckCircle, color: 'text-blue-700',  bg: 'bg-blue-50',    label: 'Đã xác nhận' },
  upcoming:   { icon: Calendar,   color: 'text-purple-700',bg: 'bg-purple-50',  label: 'Sắp tới' },
  completed:  { icon: CheckCircle, color: 'text-green-700', bg: 'bg-green-50',   label: 'Hoàn thành' },
  cancelled:  { icon: XCircle,    color: 'text-red-700',   bg: 'bg-red-50',     label: 'Đã hủy' },
};

const PAYMENT_STATUS = {
  paid:       { label: 'Đã thanh toán',         color: 'text-green-700', bg: 'bg-green-100' },
  pending:    { label: 'Chưa thanh toán',       color: 'text-yellow-700',bg: 'bg-yellow-100' },
  submitted:  { label: 'Chờ xác nhận CK',       color: 'text-blue-700',  bg: 'bg-blue-100' },
  failed:     { label: 'Thanh toán thất bại',   color: 'text-red-700',   bg: 'bg-red-100' },
  refunded:   { label: 'Đã hoàn tiền',          color: 'text-purple-700',bg: 'bg-purple-100' },
};

const SERVICE_TYPE_LABEL = {
  hotel: 'Khách sạn', tour: 'Tour', activity: 'Hoạt động',
  combo: 'Combo', flight: 'Bay', train: 'Tàu', bus: 'Xe',
};

const fmtVND = (n) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
    .format(Number(n) || 0);

const TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'pending', label: 'Chờ xử lý' },
  { id: 'confirmed', label: 'Đã xác nhận' },
  { id: 'completed', label: 'Hoàn thành' },
  { id: 'cancelled', label: 'Đã hủy' },
];

export default function OrdersPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [reviewedOrderIds, setReviewedOrderIds] = useState(new Set());

  useEffect(() => { loadOrders(); }, []);

  const loadOrders = async () => {
    setIsLoading(true);
    try {
      // BE: GET /orders/me — trả List<OrderEntity> đã snake_case, httpClient convert sang camelCase
      const list = await bookingService.listMyOrders();
      setOrders(Array.isArray(list) ? list : []);
      // Load thêm danh sách review của user để đánh dấu đơn đã review
      try {
        const reviews = await reviewService.getMyReviews();
        if (Array.isArray(reviews)) {
          const set = new Set(
            reviews
              .map((r) => r.orderPublicId || r.orderId)
              .filter(Boolean)
          );
          setReviewedOrderIds(set);
        }
      } catch {
        // ignore — nếu fail vẫn list đơn bình thường
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: e?.normalized?.message || 'Không tải được danh sách đơn hàng' }));
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => filter === 'all' || o.status === filter)
      .filter((o) => !q ||
        (o.orderCode || '').toLowerCase().includes(q) ||
        (o.serviceName || '').toLowerCase().includes(q));
  }, [orders, filter, search]);

  const tabsWithCount = TABS.map((t) => ({
    ...t,
    count: t.id === 'all' ? orders.length : orders.filter((o) => o.status === t.id).length,
  }));

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">Đơn hàng của tôi</h1>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo mã đơn hoặc tên dịch vụ..."
          className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {tabsWithCount.map((tab) => (
          <button key={tab.id} onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all flex items-center gap-1 ${
              filter === tab.id ? 'bg-[#0A68FF] text-white' : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}>
            {tab.label}
            <span className={`text-xs ${filter === tab.id ? 'text-blue-100' : 'text-gray-400'}`}>({tab.count})</span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="animate-spin text-blue-500" size={32} />
        </div>
      ) : filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((order) => {
            const status = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
            const StatusIcon = status.icon;
            const payment = PAYMENT_STATUS[order.paymentStatus] || PAYMENT_STATUS.pending;

            return (
              <motion.div key={order.publicId || order.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                whileHover={{ scale: 1.005 }}
                className="bg-white rounded-2xl shadow-sm overflow-hidden cursor-pointer"
                onClick={() => navigate(`/orders/${order.publicId || order.id}`)}>
                <div className="p-4 flex gap-4">
                  {order.serviceImage ? (
                    <img src={order.serviceImage} alt={order.serviceName}
                      className="w-24 h-24 rounded-xl object-cover flex-shrink-0" />
                  ) : (
                    <div className="w-24 h-24 rounded-xl bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center flex-shrink-0">
                      <Ticket className="text-blue-500" size={28} />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded mb-1">
                          {SERVICE_TYPE_LABEL[order.serviceType] || order.serviceType}
                        </span>
                        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-1">{order.serviceName}</h3>
                        <p className="text-xs text-gray-500">Mã: <span className="font-mono">{order.orderCode}</span></p>
                      </div>
                      <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${status.bg} ${status.color}`}>
                        <StatusIcon size={12} />{status.label}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar size={12} />
                          {order.checkIn
                            ? `${order.checkIn} → ${order.checkOut}`
                            : order.serviceDate || '—'}
                        </span>
                        <span>· SL: {order.quantity}</span>
                      </div>
                      <p className="text-lg font-bold text-orange-500">{fmtVND(order.totalPrice)}</p>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 bg-gray-50 flex items-center justify-between">
                  <span className={`text-xs px-2 py-1 rounded-full ${payment.bg} ${payment.color}`}>{payment.label}</span>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    {(order.status === 'pending' || order.status === 'confirmed')
                      && (order.paymentStatus === 'pending' || order.paymentStatus === 'submitted') && (
                      <Link to={`/payment/${order.publicId}`}>
                        <Button size="sm" variant="secondary">
                          <Wallet size={14} /> Thanh toán
                        </Button>
                      </Link>
                    )}
                    {order.status === 'completed' && order.publicId && (() => {
                      const reviewed = reviewedOrderIds.has(order.publicId) ||
                        reviewedOrderIds.has(String(order.id));
                      return (
                        <Link to={`/review/${order.publicId}`}>
                          <Button size="sm" variant="outline" className={reviewed ? 'border-green-200 text-green-700' : ''}>
                            <Star size={14} className={reviewed ? 'fill-green-500 text-green-500' : ''} />
                            {reviewed ? 'Xem đánh giá' : 'Đánh giá'}
                          </Button>
                        </Link>
                      );
                    })()}
                    <Button size="sm" variant="ghost">
                      Chi tiết <ChevronRight size={14} />
                    </Button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Calendar className="text-gray-400" size={40} />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            {search || filter !== 'all' ? 'Không có đơn phù hợp' : 'Chưa có đơn đặt nào'}
          </h3>
          <p className="text-gray-500 mb-6">Bắt đầu khám phá và đặt dịch vụ du lịch ngay!</p>
          <Link to="/"><Button>Khám phá ngay</Button></Link>
        </div>
      )}
    </div>
  );
}
