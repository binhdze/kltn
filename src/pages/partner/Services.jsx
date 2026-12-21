import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Plus, Search, Edit2, Trash2, Eye, EyeOff, RefreshCw, Send, AlertCircle,
  MapPin, Info, History, Loader2, DoorOpen,
} from 'lucide-react';
import { PageHeader, Button, Modal, StatusBadge, ConfirmDialog, HistoryTimeline } from '../../components/common';
import { partnerService } from '../../services/partnerService';
import { showToast } from '../../store/slices/toastSlice';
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
  { key: 'all',       label: 'Tất cả',     statuses: null },
  { key: 'pending',   label: 'Chờ duyệt',  statuses: [SERVICE_STATUS.PENDING] },
  { key: 'active',    label: 'Hoạt động',  statuses: [SERVICE_STATUS.ACTIVE] },
  { key: 'rejected',  label: 'Từ chối',    statuses: [SERVICE_STATUS.REJECTED] },
  { key: 'inactive',  label: 'Tạm ẩn',     statuses: [SERVICE_STATUS.INACTIVE] },
];

export default function PartnerServices() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [services, setServices] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [typeTab, setTypeTab] = useState('all');
  const [confirmDialog, setConfirmDialog] = useState({ open: false, type: null, target: null });
  const [viewing, setViewing] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchServices = async () => {
    setIsLoading(true);
    try {
      const params = { page: 0, size: 200 };
      const res = await partnerService.listMyServices(params);
      const raw = res?.items || res?.data || res || [];
      setServices(Array.isArray(raw) ? raw : []);
    } catch (err) {
      console.error('fetch services error', err);
      dispatch(showToast({ type: 'error', message: 'Không tải được danh sách dịch vụ' }));
      setServices([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const loadHistory = async (publicId) => {
    setHistoryLoading(true);
    try {
      const res = await partnerService.getServiceHistory(publicId);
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
  }, [viewing?.publicId]);

  const filteredServices = useMemo(() => {
    const tab = STATUS_TABS.find((t) => t.key === activeTab);
    return services
      .filter((s) => !tab?.statuses || tab.statuses.includes(s.status))
      .filter((s) => typeTab === 'all' || s.type === typeTab)
      .filter((s) => {
        if (!searchTerm) return true;
        const q = searchTerm.toLowerCase();
        return (
          s.name?.toLowerCase().includes(q) ||
          s.location?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
  }, [services, activeTab, typeTab, searchTerm]);

  const counts = useMemo(() => ({
    all:       services.length,
    pending:   services.filter((s) => s.status === SERVICE_STATUS.PENDING).length,
    active:    services.filter((s) => s.status === SERVICE_STATUS.ACTIVE).length,
    rejected:  services.filter((s) => s.status === SERVICE_STATUS.REJECTED).length,
    inactive:  services.filter((s) => s.status === SERVICE_STATUS.INACTIVE).length,
  }), [services]);

  const handleDelete = async () => {
    const target = confirmDialog.target;
    if (!target) return;
    try {
      await partnerService.deleteService(target.publicId);
      setServices((prev) => prev.filter((s) => s.publicId !== target.publicId));
      dispatch(showToast({ type: 'success', message: `Đã xóa "${target.name}"` }));
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Xóa thất bại: ' + (err?.message || '') }));
    }
    setConfirmDialog({ open: false, type: null, target: null });
  };

  const handleHide = async (target) => {
    try {
      await partnerService.hideService(target.publicId);
      setServices((prev) =>
        prev.map((s) => (s.publicId === target.publicId ? { ...s, status: SERVICE_STATUS.INACTIVE } : s))
      );
      dispatch(showToast({ type: 'success', message: `Đã ẩn "${target.name}"` }));
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Ẩn thất bại: ' + (err?.message || '') }));
    }
  };

  const handleUnhide = async (target) => {
    try {
      await partnerService.unhideService(target.publicId);
      setServices((prev) =>
        prev.map((s) => (s.publicId === target.publicId ? { ...s, status: SERVICE_STATUS.ACTIVE } : s))
      );
      dispatch(showToast({ type: 'success', message: `Đã mở lại "${target.name}"` }));
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Mở lại thất bại: ' + (err?.message || '') }));
    }
  };

  const handleSubmit = async (target) => {
    try {
      await partnerService.submitService(target.publicId);
      dispatch(showToast({ type: 'success', message: `Đã gửi duyệt "${target.name}"` }));
      // Update local state optimistically
      setServices((prev) =>
        prev.map((s) => (s.publicId === target.publicId ? { ...s, status: SERVICE_STATUS.PENDING, rejectReason: null } : s))
      );
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Gửi duyệt thất bại: ' + (err?.message || '') }));
    }
  };

  const renderRejectReason = (service) => {
    if (service.status !== SERVICE_STATUS.REJECTED) return null;
    return (
      <div className="mt-2 p-2 bg-red-50 border border-red-100 rounded-lg">
        <p className="text-xs text-red-700">
          <strong>Lý do từ chối:</strong> {service.rejectReason || 'Không có lý do cụ thể'}
        </p>
      </div>
    );
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Quản lý dịch vụ"
        subtitle={`${services.length} dịch vụ trong hệ thống`}
        actions={
          <div className="flex gap-2">
            <Button onClick={fetchServices} className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50">
              <RefreshCw size={18} /> Làm mới
            </Button>
            <Link to="/partner/services/create">
              <Button className="bg-[#FF6436] hover:bg-[#E85A2A]">
                <Plus size={18} /> Thêm dịch vụ
              </Button>
            </Link>
          </div>
        }
      />

      {/* Status tabs */}
      <div className="bg-white rounded-xl p-2 shadow-sm flex gap-1 overflow-x-auto">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 ${
              activeTab === tab.key
                ? 'bg-[#FF6436] text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
            <span className={`px-1.5 py-0.5 rounded-full text-xs ${
              activeTab === tab.key ? 'bg-white/20' : 'bg-gray-200 text-gray-600'
            }`}>
              {counts[tab.key] || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Type tabs + search */}
      <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="flex gap-1 flex-wrap overflow-x-auto">
          {[
            { key: 'all', label: 'Tất cả loại' },
            { key: 'hotel', label: 'Khách sạn' },
            { key: 'tour', label: 'Tour' },
            { key: 'activity', label: 'Hoạt động' },
            { key: 'flight', label: 'Máy bay' },
            { key: 'train', label: 'Tàu hỏa' },
            { key: 'bus', label: 'Xe khách' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setTypeTab(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                typeTab === tab.key ? 'bg-orange-50 text-[#FF6436]' : 'text-gray-600 hover:bg-gray-100'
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
            placeholder="Tìm theo tên, địa điểm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
          />
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6436]" />
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center text-gray-500">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>Không có dịch vụ nào trong mục này</p>
          <Link to="/partner/services/create">
            <Button className="bg-[#FF6436] mt-4"><Plus size={18} /> Thêm dịch vụ đầu tiên</Button>
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Dịch vụ</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Loại</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Giá</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">Trạng thái</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredServices.map((service) => (
                  <tr key={service.publicId} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <img
                          src={service.images?.[0] || CLOUDINARY_PLACEHOLDER_URL}
                          alt={service.name}
                          className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                          onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate">{service.name}</p>
                          <p className="text-sm text-gray-500 truncate">{service.location}</p>
                          {renderRejectReason(service)}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-gray-100 rounded-lg text-sm">
                        {SERVICE_TYPE_LABEL[service.type] || service.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-[#FF6436]">
                      {formatCurrency(service.price)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <StatusBadge status={service.status} />
                      {service.status === SERVICE_STATUS.REJECTED && (
                        <p className="text-[10px] text-red-600 mt-1">Cần chỉnh sửa</p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setViewing(service)}
                          className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 inline-flex"
                          title="Xem chi tiết & lịch sử"
                        >
                          <Info size={16} />
                        </button>
                        {service.type === SERVICE_TYPES.HOTEL && (
                          <Link
                            to={`/partner/services/${service.publicId}/rooms`}
                            className="p-2 hover:bg-purple-100 rounded-lg text-purple-600 inline-flex"
                            title="Quản lý phòng"
                          >
                            <DoorOpen size={16} />
                          </Link>
                        )}
                        <Link
                          to={`/partner/services/${service.publicId}/edit`}
                          className="p-2 hover:bg-blue-100 rounded-lg text-blue-600 inline-flex"
                          title={service.status === SERVICE_STATUS.ACTIVE ? 'Sửa (sẽ về chờ duyệt)' : 'Sửa'}
                        >
                          <Edit2 size={16} />
                        </Link>
                        {service.status === SERVICE_STATUS.ACTIVE && (
                          <button
                            onClick={() => handleHide(service)}
                            className="p-2 hover:bg-yellow-100 rounded-lg text-yellow-600"
                            title="Ẩn tạm thời"
                          >
                            <EyeOff size={16} />
                          </button>
                        )}
                        {service.status === SERVICE_STATUS.INACTIVE && (
                          <button
                            onClick={() => handleUnhide(service)}
                            className="p-2 hover:bg-green-100 rounded-lg text-green-600"
                            title="Mở lại dịch vụ"
                          >
                            <Eye size={16} />
                          </button>
                        )}
                        {(service.status === SERVICE_STATUS.REJECTED || service.status === SERVICE_STATUS.DRAFT) && (
                          <button
                            onClick={() => handleSubmit(service)}
                            className="p-2 hover:bg-green-100 rounded-lg text-green-600"
                            title="Gửi duyệt lại"
                          >
                            <Send size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => setConfirmDialog({ open: true, type: 'delete', target: service })}
                          className="p-2 hover:bg-red-100 rounded-lg text-red-600"
                          title={service.status === SERVICE_STATUS.ACTIVE ? 'Xóa (dịch vụ đang hoạt động)' : 'Xóa'}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmDialog.open && confirmDialog.type === 'delete'}
        onClose={() => setConfirmDialog({ open: false, type: null, target: null })}
        onConfirm={handleDelete}
        title="Xóa dịch vụ"
        message={
          confirmDialog.target?.status === SERVICE_STATUS.ACTIVE
            ? `"${confirmDialog.target?.name}" đang hoạt động và hiển thị công khai. Bạn có chắc muốn xóa? Hành động này không thể hoàn tác và ảnh hưởng đến khách hàng.`
            : `Bạn có chắc muốn xóa "${confirmDialog.target?.name}"? Hành động này không thể hoàn tác.`
        }
        variant="danger"
        confirmText="Xóa"
      />

      {/* Modal xem chi tiết + lịch sử (giống admin) */}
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
                <p className="text-2xl font-bold text-[#FF6436]">{formatCurrency(viewing.price)}</p>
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
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100 text-sm">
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
              <div>
                <p className="text-xs text-gray-500">Cập nhật</p>
                <p className="font-medium">
                  {viewing.updatedAt ? new Date(viewing.updatedAt).toLocaleString('vi-VN') : '—'}
                </p>
              </div>
            </div>

            {viewing.status === SERVICE_STATUS.REJECTED && viewing.rejectReason && (
              <div className="p-3 bg-red-50 border border-red-100 rounded-xl">
                <p className="text-xs text-red-700">
                  <strong>Lý do từ chối:</strong> {viewing.rejectReason}
                </p>
              </div>
            )}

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
          </div>
        )}
      </Modal>
    </motion.div>
  );
}
