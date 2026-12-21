import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search, MapPin, RefreshCw, Eye, EyeOff, Info, Edit2, CheckCircle, XCircle,
  Flag, AlertCircle, Star, Clock, ChevronRight, History, Loader2, Trash2,
  BedDouble, Plane, Train as TrainIcon, Bus, ArrowRight,
} from 'lucide-react';
import { PageHeader, Button, Modal, ConfirmDialog, StatCard, StatusBadge, HistoryTimeline } from '../../components/common';
import { adminService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';
import { SERVICE_STATUS, SERVICE_STATUS_LABEL } from '../../constants/statuses';
import { SERVICE_TYPES, SERVICE_TYPE_LABEL } from '../../constants/serviceTypes';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value || 0);

const STATUS_TABS = [
  { key: 'all',      label: 'Tất cả' },
  { key: SERVICE_STATUS.PENDING,  label: 'Chờ duyệt' },
  { key: SERVICE_STATUS.ACTIVE,   label: 'Hoạt động' },
  { key: SERVICE_STATUS.REJECTED, label: 'Từ chối' },
  { key: SERVICE_STATUS.INACTIVE, label: 'Tạm ẩn' },
];

const TYPE_TABS = [
  { key: 'all',      label: 'Tất cả loại' },
  { key: 'hotel',    label: 'Khách sạn' },
  { key: 'tour',     label: 'Tour' },
  { key: 'activity', label: 'Hoạt động' },
  { key: 'flight',   label: 'Máy bay' },
  { key: 'train',    label: 'Tàu hỏa' },
  { key: 'bus',      label: 'Xe khách' },
];

// Helper: lấy icon cho service type (dùng cho badge trên card)
const TYPE_BADGE = {
  hotel:    { icon: BedDouble, bg: 'bg-rose-500/90',    text: 'Khách sạn' },
  tour:     { icon: MapPin,    bg: 'bg-emerald-500/90', text: 'Tour' },
  activity: { icon: Info,      bg: 'bg-violet-500/90',  text: 'Hoạt động' },
  combo:    { icon: Star,      bg: 'bg-amber-500/90',   text: 'Combo' },
  flight:   { icon: Plane,     bg: 'bg-sky-500/90',     text: 'Máy bay' },
  train:    { icon: TrainIcon, bg: 'bg-lime-600/90',    text: 'Tàu hỏa' },
  bus:      { icon: Bus,       bg: 'bg-orange-500/90',  text: 'Xe khách' },
};

// Helper: hiển thị tuyến đường cho transport (vd: "Hà Nội → Đà Nẵng")
const getRouteText = (item) => {
  if (item.originCity && item.destinationCity) return `${item.originCity} → ${item.destinationCity}`;
  if (item.originStation && item.destinationStation) return `${item.originStation} → ${item.destinationStation}`;
  return null;
};

// Helper: lấy mã chuyến cho transport
const getTransportCode = (item) => {
  return item.flightNumber || item.trainNumber || item.busNumber || null;
};

// Helper: lấy tên hãng/operator
const getTransportOperator = (item) => {
  return item.airline || item.operator || null;
};

export default function AdminServices() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusTab, setStatusTab] = useState('all');
  const [typeTab, setTypeTab] = useState('all');
  const [services, setServices] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, active: 0, rejected: 0, inactive: 0 });
  const [confirm, setConfirm] = useState(null); // {type: 'approve'|'reject'|'delete', item}
  const [rejectReason, setRejectReason] = useState('');
  const [viewing, setViewing] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [rooms, setRooms] = useState([]);
  const [roomsLoading, setRoomsLoading] = useState(false);

  const fetchServices = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getServiceApprovals({
        status: statusTab,
        type: typeTab,
        search: searchTerm,
        page: 0,
        size: 100,
      });
      if (res.success) {
        setServices(res.data.services || []);
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Không tải được danh sách' }));
    } finally {
      setIsLoading(false);
    }
  };

  // Lấy counts riêng (4 request song song) để có số liệu chính xác theo từng status
  // — backend Page chỉ trả 1 status tại 1 thời điểm, nên cần hỏi riêng từng tab.
  const fetchStats = async () => {
    try {
      const res = await adminService.getServiceCounts(typeTab);
      if (res.success) setStats(res.data);
    } catch { /* keep previous stats */ }
  };

  useEffect(() => {
    fetchServices();
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusTab, typeTab]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchServices();
      fetchStats();
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const handleApprove = async (item) => {
    try {
      const res = await adminService.updateServiceApproval(item.publicId, SERVICE_STATUS.ACTIVE);
      if (res.success) {
        dispatch(showToast({ type: 'success', message: `Đã duyệt "${item.name}"` }));
        fetchServices();
        fetchStats();
      } else {
        dispatch(showToast({ type: 'error', message: 'Duyệt thất bại' }));
      }
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Duyệt thất bại: ' + (err?.message || '') }));
    }
    setConfirm(null);
  };

  const handleReject = async (item, reason) => {
    try {
      const res = await adminService.updateServiceApproval(item.publicId, SERVICE_STATUS.REJECTED, reason);
      if (res.success) {
        dispatch(showToast({ type: 'success', message: `Đã từ chối "${item.name}"` }));
        fetchServices();
        fetchStats();
      } else {
        dispatch(showToast({ type: 'error', message: 'Từ chối thất bại' }));
      }
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Từ chối thất bại: ' + (err?.message || '') }));
    }
    setConfirm(null);
    setRejectReason('');
  };

  const handleHide = async (item) => {
    try {
      const res = await adminService.updateServiceApproval(item.publicId, 'inactive');
      if (res.success) {
        dispatch(showToast({ type: 'success', message: `Đã ẩn "${item.name}"` }));
        fetchServices();
        fetchStats();
      }
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Ẩn thất bại: ' + (err?.message || '') }));
    }
  };

  const handleDelete = async () => {
    const target = confirm?.item;
    if (!target) return;
    try {
      const res = await adminService.adminDeleteService(target.publicId);
      if (res.success !== false) {
        dispatch(showToast({ type: 'success', message: `Đã xóa "${target.name}"` }));
        fetchServices();
        fetchStats();
      } else {
        dispatch(showToast({ type: 'error', message: 'Xóa thất bại' }));
      }
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Xóa thất bại: ' + (err?.message || '') }));
    }
    setConfirm(null);
  };

  const handleUnhide = async (item) => {
    try {
      const res = await adminService.updateServiceApproval(item.publicId, 'unhide');
      if (res.success) {
        dispatch(showToast({ type: 'success', message: `Đã khôi phục "${item.name}"` }));
        fetchServices();
        fetchStats();
      }
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Khôi phục thất bại: ' + (err?.message || '') }));
    }
  };

  const handleToggleFeatured = async (item) => {
    try {
      const res = await adminService.toggleFeaturedService(item.publicId, !item.featured);
      if (res.success) {
        dispatch(showToast({
          type: 'success',
          message: !item.featured ? `Đã đánh dấu nổi bật "${item.name}"` : `Đã bỏ nổi bật "${item.name}"`
        }));
        fetchServices();
        fetchStats();
      }
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Toggle featured thất bại: ' + (err?.message || '') }));
    }
  };

  const loadHistory = async (publicId) => {
    setHistoryLoading(true);
    try {
      const res = await adminService.getServiceHistory(publicId);
      if (res.success) {
        setHistory(Array.isArray(res.data) ? res.data : (res.data?.items || []));
      } else {
        setHistory([]);
      }
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (viewing) loadHistory(viewing.publicId);
    else setHistory([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewing?.publicId]);

  // Load rooms cho dịch vụ hotel khi admin mở modal chi tiết (để duyệt)
  useEffect(() => {
    if (!viewing) {
      setRooms([]);
      return;
    }
    if (viewing.type !== SERVICE_TYPES.HOTEL) {
      setRooms([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setRoomsLoading(true);
      try {
        const res = await adminService.listServiceRooms(viewing.publicId);
        if (cancelled) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setRooms(list);
      } catch {
        if (!cancelled) setRooms([]);
      } finally {
        if (!cancelled) setRoomsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [viewing?.publicId, viewing?.type]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Quản lý & duyệt dịch vụ"
        subtitle={`${stats.pending || 0} yêu cầu chờ duyệt`}
        actions={
          <Button variant="outline" onClick={fetchServices}>
            <RefreshCw size={16} /> Làm mới
          </Button>
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard label="Tổng cộng"   value={stats.total}    icon={<Flag className="text-[#0A68FF]" />} />
        <StatCard label="Chờ duyệt"  value={stats.pending}  icon={<AlertCircle className="text-orange-500" />}
                   accent={stats.pending > 0 ? 'orange' : 'default'} />
        <StatCard label="Hoạt động"   value={stats.active}   icon={<CheckCircle className="text-green-500" />} />
        <StatCard label="Từ chối"     value={stats.rejected} icon={<XCircle className="text-red-500" />} />
        <StatCard label="Tạm ẩn"     value={stats.inactive} icon={<Eye className="text-gray-400" />} />
      </div>

      {/* Status tabs */}
      <div className="bg-white rounded-xl p-2 shadow-sm flex gap-1 overflow-x-auto">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 ${
              statusTab === tab.key ? 'bg-[#0A68FF] text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
            <span className={`px-2 py-0.5 rounded-full text-xs ${
              statusTab === tab.key ? 'bg-white/20' : 'bg-gray-200 text-gray-600'
            }`}>
              {tab.key === 'all' ? stats.total : (stats[tab.key] || 0)}
            </span>
          </button>
        ))}
      </div>

      {/* Type tabs + search */}
      <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="flex gap-1 flex-wrap overflow-x-auto">
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setTypeTab(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                typeTab === tab.key ? 'bg-blue-50 text-[#0A68FF]' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 md:max-w-xs md:ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Tìm tên dịch vụ, đối tác..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          />
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A68FF]" />
        </div>
      ) : services.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center text-gray-500">
          <Flag className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          Không có dịch vụ nào trong mục này
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((item) => {
            const isFeatured = Boolean(item.featured);
            const isTransport = ['flight', 'train', 'bus'].includes(item.type);
            const routeText = getRouteText(item);
            const transportCode = getTransportCode(item);
            const transportOperator = getTransportOperator(item);
            const TypeBadgeInfo = TYPE_BADGE[item.type];
            return (
              <motion.div
                key={item.publicId}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all"
              >
                <div className="relative h-40 overflow-hidden bg-gray-100">
                  <img
                    src={item.images?.[0] || CLOUDINARY_PLACEHOLDER_URL}
                    alt={item.name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
                  />
                  {TypeBadgeInfo ? (
                    <span className={`absolute top-3 left-3 px-2.5 py-1 ${TypeBadgeInfo.bg} text-white rounded-full text-xs font-bold inline-flex items-center gap-1 shadow-md`}>
                      <TypeBadgeInfo.icon size={11} /> {SERVICE_TYPE_LABEL[item.type] || item.type}
                    </span>
                  ) : (
                    <span className="absolute top-3 left-3 px-2.5 py-1 backdrop-blur bg-white/90 rounded-full text-xs font-bold text-gray-700">
                      {SERVICE_TYPE_LABEL[item.type] || item.type}
                    </span>
                  )}
                  <div className="absolute top-3 right-3 flex flex-col gap-1 items-end">
                    <StatusBadge status={item.status} size="sm" />
                    {isFeatured && (
                      <span className="px-2 py-0.5 bg-amber-400 text-amber-900 rounded-full text-xs font-bold inline-flex items-center gap-1">
                        <Star size={10} fill="currentColor" /> Nổi bật
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 line-clamp-1 mb-1">{item.name}</h3>
                  {isTransport && routeText ? (
                    <p className="text-xs text-gray-600 mb-1 font-medium inline-flex items-center gap-1 bg-blue-50 px-2 py-0.5 rounded">
                      <ArrowRight size={11} className="text-blue-600" /> {routeText}
                    </p>
                  ) : (
                    <p className="text-xs text-gray-500 mb-1">
                      <MapPin size={11} className="inline mr-1" />
                      {item.location || '—'}
                    </p>
                  )}
                  {isTransport && (transportCode || transportOperator) && (
                    <p className="text-xs text-gray-500 mb-2">
                      {transportOperator && <span className="font-medium">{transportOperator}</span>}
                      {transportOperator && transportCode && <span> · </span>}
                      {transportCode && <span className="px-1.5 py-0.5 bg-gray-100 rounded font-mono">{transportCode}</span>}
                    </p>
                  )}
                  {!isTransport && (item.partnerName || item.partner?.name) && (
                    <p className="text-xs text-gray-500 mb-2">
                      Đối tác: <span className="font-medium text-gray-700">{item.partnerName || item.partner?.name}</span>
                    </p>
                  )}
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-bold text-[#0A68FF]">{formatCurrency(item.price)}</span>
                    {item.discountPercent > 0 && (
                      <span className="text-xs text-red-500 font-bold">-{item.discountPercent}%</span>
                    )}
                  </div>
                  {item.status === SERVICE_STATUS.REJECTED && item.rejectReason && (
                    <div className="mb-3 p-2 bg-red-50 border border-red-100 rounded-lg">
                      <p className="text-xs text-red-700">
                        <strong>Lý do từ chối:</strong> {item.rejectReason}
                      </p>
                    </div>
                  )}
                  <div className="flex items-center justify-end gap-1 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => setViewing(item)}
                      className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
                      title="Xem chi tiết & lịch sử"
                    >
                      <Info size={16} />
                    </button>
                    {item.status === SERVICE_STATUS.ACTIVE && (
                      <a
                        href={`/service/${item.type}/${item.publicId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg inline-flex"
                        title="Mở trang public"
                      >
                        <Eye size={16} />
                      </a>
                    )}
                    <button
                      onClick={() => handleToggleFeatured(item)}
                      className={`p-2 rounded-lg ${
                        isFeatured ? 'text-amber-500 bg-amber-50' : 'text-gray-400 hover:bg-gray-100'
                      }`}
                      title={isFeatured ? 'Bỏ nổi bật' : 'Đánh dấu nổi bật'}
                    >
                      <Star size={16} fill={isFeatured ? 'currentColor' : 'none'} />
                    </button>
                    {item.status === SERVICE_STATUS.PENDING && (
                      <>
                        <button
                          onClick={() => { setRejectReason(''); setConfirm({ type: 'reject', item }); }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Từ chối"
                        >
                          <XCircle size={16} />
                        </button>
                        <button
                          onClick={() => setConfirm({ type: 'approve', item })}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                          title="Duyệt"
                        >
                          <CheckCircle size={16} />
                        </button>
                      </>
                    )}
                    {item.status === SERVICE_STATUS.ACTIVE && (
                      <button
                        onClick={() => handleHide(item)}
                        className="p-2 text-yellow-700 hover:bg-yellow-50 rounded-lg"
                        title="Ẩn tạm thời"
                      >
                        <EyeOff size={16} />
                      </button>
                    )}
                    {item.status === SERVICE_STATUS.INACTIVE && (
                      <button
                        onClick={() => handleUnhide(item)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                        title="Khôi phục"
                      >
                        <Eye size={16} />
                      </button>
                    )}
                    <button
                      onClick={() => setConfirm({ type: 'delete', item })}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      title="Xóa vĩnh viễn"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Modal xem chi tiết + audit history */}
      <Modal
        isOpen={!!viewing}
        onClose={() => setViewing(null)}
        title="Chi tiết dịch vụ"
        size="lg"
      >
        {viewing && (
          <div className="space-y-4">
            <img
              src={viewing.images?.[0] || CLOUDINARY_PLACEHOLDER_URL}
              alt={viewing.name}
              className="w-full h-56 object-cover rounded-xl bg-gray-100"
              onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
            />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{viewing.name}</h3>
                <p className="text-sm text-gray-500 mt-1">
                  <MapPin size={12} className="inline mr-1" />
                  {viewing.location || '—'}
                </p>
              </div>
              <StatusBadge status={viewing.status} size="lg" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Giá bán</p>
                <p className="text-2xl font-bold text-[#0A68FF]">{formatCurrency(viewing.price)}</p>
              </div>
              {viewing.discountPercent > 0 && (
                <span className="px-3 py-1.5 bg-red-100 text-red-700 rounded-full text-sm font-bold">
                  -{viewing.discountPercent}%
                </span>
              )}
            </div>
            {viewing.description && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Mô tả</p>
                <p className="text-gray-900 leading-relaxed text-sm whitespace-pre-line">{viewing.description}</p>
              </div>
            )}
            {viewing.amenities && viewing.amenities.length > 0 && (
              <div>
                <p className="text-xs text-gray-500 mb-2">Tiện ích</p>
                <div className="flex flex-wrap gap-1.5">
                  {viewing.amenities.map((a) => (
                    <span key={a} className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs">{a}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Thông tin vận chuyển (chỉ cho flight / train / bus) — để admin duyệt đầy đủ */}
            {['flight', 'train', 'bus'].includes(viewing.type) && (() => {
              const Icon = viewing.type === 'flight' ? Plane : (viewing.type === 'train' ? TrainIcon : Bus);
              const route = getRouteText(viewing);
              const code = getTransportCode(viewing);
              const operator = getTransportOperator(viewing);
              const colorClass =
                viewing.type === 'flight' ? 'text-sky-600 bg-sky-50' :
                viewing.type === 'train'  ? 'text-lime-600 bg-lime-50' :
                                            'text-orange-600 bg-orange-50';
              return (
                <div className="pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-2 mb-3">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${colorClass}`}>
                      <Icon size={16} />
                    </div>
                    <h4 className="font-semibold text-gray-900">Thông tin vận chuyển</h4>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {code && (
                      <div>
                        <p className="text-xs text-gray-500">Mã chuyến</p>
                        <p className="font-semibold text-gray-900 font-mono">{code}</p>
                      </div>
                    )}
                    {operator && (
                      <div>
                        <p className="text-xs text-gray-500">
                          {viewing.type === 'flight' ? 'Hãng hàng không' : 'Nhà vận hành'}
                        </p>
                        <p className="font-semibold text-gray-900">{operator}</p>
                      </div>
                    )}
                    {viewing.aircraft && (
                      <div>
                        <p className="text-xs text-gray-500">Loại máy bay</p>
                        <p className="font-medium text-gray-900">{viewing.aircraft}</p>
                      </div>
                    )}
                    {viewing.cabinClass && (
                      <div>
                        <p className="text-xs text-gray-500">Hạng vé</p>
                        <p className="font-medium text-gray-900">{viewing.cabinClass}</p>
                      </div>
                    )}
                    {viewing.busType && (
                      <div>
                        <p className="text-xs text-gray-500">Loại xe</p>
                        <p className="font-medium text-gray-900">{viewing.busType}</p>
                      </div>
                    )}
                    {viewing.seatsAvailable != null && (
                      <div>
                        <p className="text-xs text-gray-500">Số chỗ còn</p>
                        <p className="font-medium text-gray-900">{viewing.seatsAvailable}</p>
                      </div>
                    )}
                    {viewing.baggage && (
                      <div>
                        <p className="text-xs text-gray-500">Hành lý</p>
                        <p className="font-medium text-gray-900">{viewing.baggage}</p>
                      </div>
                    )}
                  </div>
                  {route && (
                    <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                      <p className="text-xs text-gray-500 mb-1">Tuyến đường</p>
                      <p className="font-semibold text-gray-900 inline-flex items-center gap-2">
                        <span>{(viewing.originCity || viewing.originStation || '').replace('Ga ', '').replace('BX ', '')}</span>
                        <ArrowRight size={14} className="text-blue-600" />
                        <span>{(viewing.destinationCity || viewing.destinationStation || '').replace('Ga ', '').replace('BX ', '')}</span>
                      </p>
                      {(viewing.departureTime || viewing.arrivalTime) && (
                        <p className="text-xs text-gray-600 mt-1">
                          {viewing.departureTime && <span>Khởi hành: <strong>{String(viewing.departureTime).slice(0, 5)}</strong></span>}
                          {viewing.departureTime && viewing.arrivalTime && <span> · </span>}
                          {viewing.arrivalTime && <span>Đến nơi: <strong>{String(viewing.arrivalTime).slice(0, 5)}</strong></span>}
                          {viewing.duration && <span> · Thời gian: <strong>{viewing.duration}</strong></span>}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Phòng (chỉ cho dịch vụ khách sạn) — để admin duyệt cùng dịch vụ */}
            {viewing.type === SERVICE_TYPES.HOTEL && (
              <div className="pt-3 border-t border-gray-100">
                <div className="flex items-center gap-2 mb-3">
                  <BedDouble size={16} className="text-purple-600" />
                  <h4 className="font-semibold text-gray-900">
                    Danh sách phòng {roomsLoading ? '' : `(${rooms.length})`}
                  </h4>
                </div>
                {roomsLoading ? (
                  <div className="flex items-center gap-2 text-sm text-gray-500 py-4">
                    <Loader2 size={14} className="animate-spin" /> Đang tải phòng...
                  </div>
                ) : rooms.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">Đối tác chưa thêm phòng nào cho khách sạn này.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {rooms.map((r) => (
                      <div
                        key={r.id}
                        className="border border-gray-200 rounded-lg p-3 bg-gray-50 hover:bg-white hover:shadow-sm transition"
                      >
                        <div className="flex items-start gap-3">
                          {r.images?.[0] ? (
                            <img
                              src={r.images[0]}
                              alt={r.roomType}
                              className="w-16 h-16 rounded-lg object-cover bg-gray-200 flex-shrink-0"
                              onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-lg bg-purple-100 flex items-center justify-center text-purple-400 flex-shrink-0">
                              <BedDouble size={24} />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-gray-900 truncate">{r.roomType}</p>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium flex-shrink-0 ${Number(r.available) > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {Number(r.available) > 0 ? `Còn ${r.available}` : 'Hết phòng'}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5 truncate">
                              {[r.bedType, r.beds ? `${r.beds} giường` : null, r.maxGuests ? `${r.maxGuests} khách` : null, r.sizeM2 ? `${r.sizeM2} m²` : null]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                            <p className="text-sm font-bold text-[#0A68FF] mt-1">
                              {formatCurrency(r.price)}<span className="text-xs font-normal text-gray-500"> /đêm</span>
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100 text-sm">
              <div>
                <p className="text-xs text-gray-500">Đối tác</p>
                <p className="font-medium">{viewing.partnerName || viewing.partner?.name || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Loại dịch vụ</p>
                <p className="font-medium">{SERVICE_TYPE_LABEL[viewing.type] || viewing.type}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Ngày gửi</p>
                <p className="font-medium">
                  {viewing.submittedAt ? new Date(viewing.submittedAt).toLocaleString('vi-VN') : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Ngày duyệt</p>
                <p className="font-medium">
                  {viewing.approvedAt ? new Date(viewing.approvedAt).toLocaleString('vi-VN') : '—'}
                </p>
              </div>
            </div>

            {/* Audit history timeline */}
            <div className="pt-3 border-t border-gray-100">
              <div className="flex items-center gap-2 mb-3">
                <History size={16} className="text-gray-500" />
                <h4 className="font-semibold text-gray-900">Lịch sử trạng thái</h4>
              </div>
              {historyLoading ? (
                <div className="flex items-center gap-2 text-sm text-gray-500 py-4">
                  <Loader2 size={14} className="animate-spin" /> Đang tải...
                </div>
              ) : history.length === 0 ? (
                <p className="text-xs text-gray-400 italic">Chưa có lịch sử</p>
              ) : (
                <HistoryTimeline history={history} />
              )}
            </div>

            {viewing.status === SERVICE_STATUS.PENDING && (
              <div className="flex gap-2 pt-4 border-t border-gray-100">
                <Button
                  variant="outline"
                  className="flex-1 !text-red-600 !border-red-200 hover:!bg-red-50"
                  onClick={() => { setRejectReason(''); setConfirm({ type: 'reject', item: viewing }); setViewing(null); }}
                >
                  <XCircle size={16} /> Từ chối
                </Button>
                <Button
                  className="flex-1 !bg-green-600 hover:!bg-green-700"
                  onClick={() => { setConfirm({ type: 'approve', item: viewing }); setViewing(null); }}
                >
                  <CheckCircle size={16} /> Duyệt
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Confirm duyệt */}
      <ConfirmDialog
        isOpen={confirm?.type === 'approve'}
        onClose={() => setConfirm(null)}
        onConfirm={() => handleApprove(confirm.item)}
        title="Duyệt dịch vụ này?"
        message={`Dịch vụ "${confirm?.item?.name}" sẽ được đăng công khai trên hệ thống.`}
        confirmText="Duyệt"
        variant="info"
      />

      {/* Modal nhập lý do từ chối */}
      <Modal
        isOpen={confirm?.type === 'reject'}
        onClose={() => { setConfirm(null); setRejectReason(''); }}
        title="Từ chối dịch vụ"
        size="md"
      >
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-xs text-gray-500">Dịch vụ</p>
            <p className="font-semibold">{confirm?.item?.name}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Lý do từ chối <span className="text-red-500">*</span>
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="VD: Ảnh không đúng thực tế, giá chưa phù hợp, mô tả thiếu thông tin..."
              rows={4}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20 resize-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              Lý do sẽ được gửi đến đối tác để họ chỉnh sửa và gửi lại.
            </p>
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" onClick={() => { setConfirm(null); setRejectReason(''); }}>
              Huỷ
            </Button>
            <Button
              className="!bg-red-600 hover:!bg-red-700"
              disabled={!rejectReason.trim()}
              onClick={() => handleReject(confirm.item, rejectReason)}
            >
              <XCircle size={16} /> Từ chối
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirm xóa vĩnh viễn */}
      <ConfirmDialog
        isOpen={confirm?.type === 'delete'}
        onClose={() => setConfirm(null)}
        onConfirm={handleDelete}
        title="Xóa vĩnh viễn dịch vụ?"
        message={`Hành động này sẽ xóa "${confirm?.item?.name}" khỏi hệ thống và không thể hoàn tác. Lịch sử đơn hàng liên quan vẫn được giữ lại.`}
        variant="danger"
        confirmText="Xóa vĩnh viễn"
      />
    </motion.div>
  );
}
