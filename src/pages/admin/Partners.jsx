import { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Search, Plus, Edit, Trash2, Ban, CheckCircle, Download,
  LayoutGrid, List, MapPin, Building2, RefreshCw, XCircle,
} from 'lucide-react';
import { PageHeader, Button, ConfirmDialog, StatusBadge } from '../../components/common';
import { adminService } from '../../services/api';
import { mockPartners } from '../../services/mockData';
import { showToast } from '../../store/slices/toastSlice';

export default function AdminPartners() {
  const dispatch = useDispatch();
  const currentUser = useSelector((s) => s.auth.user);
  const [isLoading, setIsLoading] = useState(true);
  const [partners, setPartners] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');

  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [viewingPartner, setViewingPartner] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, type: null, target: null });

  // State riêng cho modal từ chối đối tác — yêu cầu nhập lý do rồi mới gọi API.
  const [rejectModal, setRejectModal] = useState({ open: false, target: null, reason: '' });

  const fetchPartners = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getPartners();
      if (res.success) {
        // Backend Partner entity dùng `companyName`/`publicId` chứ không có `name`/`id` string.
        // Chuẩn hoá để UI render đúng tên + id ổn định (cần cho approve/reject).
        const normalized = (res.data || []).map((p) => ({
          ...p,
          id: p.publicId || p.id,       // đảm bảo luôn có id (ưu tiên publicId cho endpoint approve/reject)
          name: p.name || p.companyName, // UI dùng `name` — fallback sang companyName khi BE không trả
        }));
        // KHÔNG fallback mockPartners ở đây nữa — merge mock sẽ che lấp lỗi auth (403/401)
        // và user thấy danh sách cũ mà tưởng partner mới chưa đăng ký thành công.
        setPartners(normalized);
      } else {
        // Auth fail (401/403) hoặc BE trả success=false — báo rõ để user biết là do quyền, không phải do chưa có data.
        dispatch(showToast({
          type: 'error',
          message: res.error || 'Không tải được danh sách đối tác',
        }));
        setPartners([]);
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi kết nối: ' + (e?.message || 'không xác định') }));
      setPartners([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, []);

  const categories = useMemo(
    () => [...new Set(partners.map((p) => p.category).filter(Boolean))],
    [partners]
  );

  const stats = useMemo(
    () => ({
      total: partners.length,
      approved: partners.filter((p) => p.status === 'approved').length,
      pending: partners.filter((p) => p.status === 'pending').length,
      rejected: partners.filter((p) => p.status === 'rejected' || p.status === 'suspended').length,
    }),
    [partners]
  );

  const filteredPartners = useMemo(
    () =>
      partners.filter((p) => {
        // Backend entity đặt tên là `companyName`; UI hiển thị qua field `name` (đã chuẩn hoá ở fetch).
        // Tìm trên cả 2 để chắc chắn không bỏ sót.
        const nameStr = (p.name || p.companyName || '').toLowerCase();
        const catStr = (p.category || '').toLowerCase();
        const addrStr = (p.address || '').toLowerCase();
        const cityStr = (p.city || '').toLowerCase();
        const matchSearch =
          !searchTerm ||
          nameStr.includes(searchTerm.toLowerCase()) ||
          catStr.includes(searchTerm.toLowerCase()) ||
          addrStr.includes(searchTerm.toLowerCase()) ||
          cityStr.includes(searchTerm.toLowerCase());
        const matchStatus = statusFilter === 'all' || p.status === statusFilter;
        const matchCategory = categoryFilter === 'all' || p.category === categoryFilter;
        return matchSearch && matchStatus && matchCategory;
      }),
    [partners, searchTerm, statusFilter, categoryFilter]
  );

  const handleEdit = (partner) => {
    setEditingPartner({ ...partner });
    setShowEditModal(true);
  };

  const handleView = (partner) => {
    setViewingPartner(partner);
    setShowDetailModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editingPartner) return;
    try {
      // Lưu toàn bộ các trường qua updatePartner (PUT)
      const res = await adminService.updatePartner(editingPartner.id, {
        name: editingPartner.name,
        companyName: editingPartner.companyName,
        category: editingPartner.category,
        address: editingPartner.address,
        email: editingPartner.email,
        phone: editingPartner.phone,
        status: editingPartner.status,
      });
      if (res.success) {
        const updatedPartner = res.data || editingPartner;
        setPartners(partners.map((p) => (p.id === editingPartner.id ? updatedPartner : p)));
        dispatch(showToast({ type: 'success', message: 'Cập nhật đối tác thành công' }));
        setShowEditModal(false);
        setEditingPartner(null);
      } else {
        dispatch(showToast({ type: 'error', message: res.error || 'Cập nhật thất bại' }));
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Cập nhật thất bại: ' + (e?.message || 'lỗi không xác định') }));
    }
  };

  const handleAction = (type, target) => setConfirmDialog({ open: true, type, target });

  const executeAction = async () => {
    const { type, target } = confirmDialog;
    try {
      if (type === 'delete' && target) {
        await adminService.deletePartner(target.id);
        setPartners((prev) => prev.filter((p) => p.id !== target.id));
        dispatch(showToast({ type: 'success', message: `Đã xóa ${target.name}` }));
      } else if (type === 'ban' && target) {
        // Backend dùng endpoint /suspend riêng → status chuyển 'suspended' (không phải 'banned').
        // Toggle: suspended → approved; khác → suspended.
        const willSuspend = target.status !== 'suspended';
        if (willSuspend) {
          const publicId = target.publicId || target.id;
          await adminService.suspendPartner(publicId);
        } else {
          // Re-approve để bỏ suspend — endpoint duyệt set về approved.
          const publicId = target.publicId || target.id;
          await adminService.approvePartner(publicId);
        }
        const newStatus = willSuspend ? 'suspended' : 'approved';
        setPartners((prev) =>
          prev.map((p) => (p.id === target.id ? { ...p, status: newStatus } : p))
        );
        dispatch(showToast({
          type: 'success',
          message: willSuspend ? `Đã tạm khóa ${target.name}` : `Đã bỏ tạm khóa ${target.name}`,
        }));
      } else if (type === 'approve' && target) {
        // Dùng publicId (UUID) vì backend expose endpoint theo publicId.
        // Fallback id nếu backend trả về object chỉ có numeric id (mock data).
        const publicId = target.publicId || target.id;
        await adminService.approvePartner(publicId);
        setPartners((prev) =>
          prev.map((p) => (p.id === target.id ? { ...p, status: 'approved' } : p))
        );
        dispatch(showToast({ type: 'success', message: `Đã duyệt ${target.name}` }));
      } else if (type === 'reject' && target) {
        // Mở modal nhập lý do — không gọi API ngay.
        setConfirmDialog({ open: false, type: null, target: null });
        setRejectModal({ open: true, target, reason: '' });
        return;
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Thao tác thất bại' }));
    }
    setConfirmDialog({ open: false, type: null, target: null });
  };

  // Submit modal từ chối — gọi API reject có lý do, cập nhật UI + toast.
  const submitReject = async () => {
    const { target, reason } = rejectModal;
    if (!target) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      dispatch(showToast({ type: 'error', message: 'Vui lòng nhập lý do từ chối' }));
      return;
    }
    try {
      const publicId = target.publicId || target.id;
      await adminService.rejectPartner(publicId, trimmed);
      setPartners((prev) =>
        prev.map((p) =>
          p.id === target.id ? { ...p, status: 'rejected', rejectReason: trimmed } : p
        )
      );
      dispatch(showToast({ type: 'success', message: `Đã từ chối ${target.name}` }));
      setRejectModal({ open: false, target: null, reason: '' });
    } catch (e) {
      dispatch(showToast({
        type: 'error',
        message: 'Từ chối thất bại: ' + (e?.message || 'lỗi không xác định'),
      }));
    }
  };

  const handleExport = () => {
    const csv = [
      ['ID', 'Tên', 'Danh mục', 'Địa chỉ', 'Dịch vụ', 'Trạng thái'],
      ...filteredPartners.map((p) => [p.id, p.name, p.category, p.address, p.servicesCount || 0, p.status]),
    ]
      .map((row) => row.join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `partners_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A68FF]" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Đối tác"
        subtitle={`${partners.length} đối tác · Đang đăng nhập: ${currentUser?.name || 'Admin'}`}
        actions={
          <div className="flex gap-2">
            <Button onClick={fetchPartners} className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50">
              <RefreshCw size={18} /> Làm mới
            </Button>
            <Button onClick={handleExport} className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50">
              <Download size={18} /> Xuất CSV
            </Button>
            <Button className="bg-[#0A68FF]">
              <Plus size={18} /> Thêm đối tác
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Tổng đối tác', value: stats.total, color: 'from-blue-500 to-blue-600', icon: Building2 },
          { label: 'Đã duyệt', value: stats.approved, color: 'from-green-500 to-green-600', icon: CheckCircle },
          { label: 'Chờ duyệt', value: stats.pending, color: 'from-yellow-500 to-yellow-600', icon: Building2 },
          { label: 'Bị cấm/Từ chối', value: stats.rejected, color: 'from-red-500 to-red-600', icon: Ban },
        ].map((s, i) => (
          <div key={i} className={`bg-gradient-to-br ${s.color} text-white rounded-xl p-4`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">{s.label}</p>
                <p className="text-2xl font-bold mt-1">{s.value}</p>
              </div>
              <s.icon size={32} className="opacity-50" />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Tìm theo tên, danh mục, địa chỉ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          >
            <option value="all">Tất cả danh mục</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="approved">Đã duyệt</option>
            <option value="pending">Chờ duyệt</option>
            <option value="rejected">Từ chối</option>
            <option value="suspended">Tạm khóa</option>
          </select>
        </div>
        <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-gray-100">
          <span className="text-sm text-gray-500 mr-auto">Hiển thị: {filteredPartners.length}/{partners.length}</span>
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-lg ${viewMode === 'grid' ? 'bg-[#0A68FF] text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            <LayoutGrid size={18} />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-lg ${viewMode === 'list' ? 'bg-[#0A68FF] text-white' : 'bg-gray-100 text-gray-600'}`}
          >
            <List size={18} />
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPartners.map((partner) => (
            <motion.div
              key={partner.id}
              whileHover={{ y: -2 }}
              className="bg-white rounded-xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer"
              onClick={() => handleView(partner)}
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#0A68FF] to-[#0052CC] text-white flex items-center justify-center font-bold text-xl">
                  {partner.name?.charAt(0) || 'P'}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{partner.name}</h3>
                  <p className="text-sm text-gray-500 truncate">{partner.category}</p>
                </div>
              </div>
              {partner.address && (
                <div className="flex items-start gap-2 mb-3 text-sm text-gray-600">
                  <MapPin size={16} className="flex-shrink-0 mt-0.5" />
                  <span className="line-clamp-1">{partner.address}</span>
                </div>
              )}
              <div className="flex items-center justify-between mb-4">
                <StatusBadge status={partner.status} />
                <span className="text-sm text-gray-500">{partner.servicesCount || 0} dịch vụ</span>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100" onClick={(e) => e.stopPropagation()}>
                {partner.status === 'pending' && (
                  <button
                    onClick={() => handleAction('approve', partner)}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    title="Duyệt"
                  >
                    <CheckCircle size={18} />
                  </button>
                )}
                {partner.status === 'pending' && (
                  <button
                    onClick={() => handleAction('reject', partner)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Từ chối"
                  >
                    <XCircle size={18} />
                  </button>
                )}
                <button
                  onClick={() => handleEdit(partner)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  title="Chỉnh sửa"
                >
                  <Edit size={18} />
                </button>
                <button
                  onClick={() => handleAction('ban', partner)}
                  className={`p-2 rounded-lg transition-colors ${
                    partner.status === 'banned'
                      ? 'text-green-600 hover:bg-green-50'
                      : 'text-orange-600 hover:bg-orange-50'
                  }`}
                  title={partner.status === 'banned' ? 'Bỏ cấm' : 'Cấm'}
                >
                  {partner.status === 'banned' ? <CheckCircle size={18} /> : <Ban size={18} />}
                </button>
                <button
                  onClick={() => handleAction('delete', partner)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Xóa"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Đối tác</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Danh mục</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">Dịch vụ</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">Trạng thái</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredPartners.map((partner) => (
                <tr key={partner.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleView(partner)}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#0A68FF] to-[#0052CC] text-white flex items-center justify-center font-bold">
                        {partner.name?.charAt(0) || 'P'}
                      </div>
                      <span className="font-medium text-gray-900">{partner.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{partner.category}</td>
                  <td className="px-6 py-4 text-center text-gray-600">{partner.servicesCount || 0}</td>
                  <td className="px-6 py-4 text-center">
                    <StatusBadge status={partner.status} />
                  </td>
                  <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-2">
                      {partner.status === 'pending' && (
                        <button onClick={() => handleAction('approve', partner)} className="p-2 text-green-600 hover:bg-green-50 rounded-lg" title="Duyệt"><CheckCircle size={18} /></button>
                      )}
                      {partner.status === 'pending' && (
                        <button onClick={() => handleAction('reject', partner)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Từ chối"><XCircle size={18} /></button>
                      )}
                      <button onClick={() => handleEdit(partner)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Chỉnh sửa"><Edit size={18} /></button>
                      <button onClick={() => handleAction('ban', partner)} className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg" title="Cấm"><Ban size={18} /></button>
                      <button onClick={() => handleAction('delete', partner)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Xóa"><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filteredPartners.length === 0 && (
        <div className="bg-white rounded-xl p-12 text-center text-gray-500">Không tìm thấy đối tác nào</div>
      )}

      {showDetailModal && viewingPartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowDetailModal(false)}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-32 bg-gradient-to-br from-[#0A68FF] to-[#0052CC]">
              <button
                onClick={() => setShowDetailModal(false)}
                className="absolute top-3 right-3 p-2 bg-white/20 hover:bg-white/30 rounded-lg text-white"
              >
                ✕
              </button>
            </div>
            <div className="px-6 pb-6 -mt-12">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#0A68FF] to-[#0052CC] border-4 border-white shadow-lg flex items-center justify-center text-white text-3xl font-bold">
                {viewingPartner.name?.charAt(0) || 'P'}
              </div>
              <h2 className="text-xl font-bold text-gray-900 mt-3">{viewingPartner.name}</h2>
              <p className="text-gray-500">{viewingPartner.category}</p>
              <div className="grid grid-cols-2 gap-4 mt-5">
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Dịch vụ</p>
                  <p className="font-semibold text-gray-900">{viewingPartner.servicesCount || 0}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Trạng thái</p>
                  <StatusBadge status={viewingPartner.status} />
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Doanh thu</p>
                  <p className="font-semibold text-gray-900">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(viewingPartner.totalRevenue || 0)}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Đánh giá</p>
                  <p className="font-semibold text-gray-900">★ {viewingPartner.rating || 0}</p>
                </div>
              </div>
              {viewingPartner.address && (
                <div className="mt-4 flex items-start gap-2 text-sm text-gray-600">
                  <MapPin size={18} className="flex-shrink-0 mt-0.5" />
                  <span>{viewingPartner.address}</span>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {showEditModal && editingPartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-xl font-bold text-gray-900 mb-4">Chỉnh sửa đối tác</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên đối tác</label>
                <input
                  type="text"
                  value={editingPartner.name}
                  onChange={(e) => setEditingPartner({ ...editingPartner, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Danh mục</label>
                <input
                  type="text"
                  value={editingPartner.category || ''}
                  onChange={(e) => setEditingPartner({ ...editingPartner, category: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Địa chỉ</label>
                <input
                  type="text"
                  value={editingPartner.address || ''}
                  onChange={(e) => setEditingPartner({ ...editingPartner, address: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                <select
                  value={editingPartner.status}
                  onChange={(e) => setEditingPartner({ ...editingPartner, status: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                >
                  <option value="approved">Đã duyệt</option>
                  <option value="pending">Chờ duyệt</option>
                  <option value="rejected">Từ chối</option>
                  <option value="suspended">Tạm khóa</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingPartner(null);
                }}
                className="px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-xl"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-4 py-2.5 bg-[#0A68FF] text-white rounded-xl hover:bg-[#0052CC]"
              >
                Lưu thay đổi
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmDialog.open}
        onClose={() => setConfirmDialog({ open: false, type: null, target: null })}
        onConfirm={executeAction}
        title={
          confirmDialog.type === 'delete'
            ? 'Xóa đối tác'
            : confirmDialog.type === 'ban'
            ? confirmDialog.target?.status === 'banned'
              ? 'Bỏ cấm đối tác'
              : 'Cấm đối tác'
            : confirmDialog.type === 'reject'
            ? 'Từ chối đối tác'
            : 'Duyệt đối tác'
        }
        message={
          confirmDialog.type === 'delete'
            ? `Bạn có chắc muốn xóa "${confirmDialog.target?.name}"?`
            : confirmDialog.type === 'ban'
            ? `Thay đổi trạng thái của "${confirmDialog.target?.name}"?`
            : confirmDialog.type === 'reject'
            ? `Từ chối đối tác "${confirmDialog.target?.name}"? Bạn sẽ được nhập lý do ở bước tiếp theo để gửi email thông báo.`
            : `Duyệt đối tác "${confirmDialog.target?.name}"? Hệ thống sẽ gửi email thông báo đến người đại diện.`
        }
        variant={confirmDialog.type === 'delete' || confirmDialog.type === 'reject' ? 'danger' : confirmDialog.type === 'ban' ? 'warning' : 'info'}
        confirmText={confirmDialog.type === 'delete' ? 'Xóa' : confirmDialog.type === 'reject' ? 'Tiếp tục' : 'Xác nhận'}
      />

      {/* Modal nhập lý do từ chối — đây là phần quan trọng nhất: reason sẽ được gửi vào email cho partner */}
      {rejectModal.open && rejectModal.target && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setRejectModal({ open: false, target: null, reason: '' })}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                <XCircle className="text-red-600" size={22} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Từ chối đối tác</h2>
                <p className="text-sm text-gray-500">{rejectModal.target.name}</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Vui lòng nhập lý do từ chối. Email thông báo sẽ được gửi tới người đại diện
              <strong> {rejectModal.target.representativeEmail || '— (không có email)'}</strong> cùng nội dung này.
            </p>
            <textarea
              value={rejectModal.reason}
              onChange={(e) => setRejectModal((s) => ({ ...s, reason: e.target.value }))}
              placeholder="VD: Giấy phép kinh doanh không rõ ràng, vui lòng bổ sung ảnh chụp..."
              rows={5}
              maxLength={500}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 resize-none"
            />
            <p className="text-xs text-gray-400 mt-1 text-right">{rejectModal.reason.length}/500</p>
            <div className="flex items-center justify-end gap-3 mt-5">
              <button
                onClick={() => setRejectModal({ open: false, target: null, reason: '' })}
                className="px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-xl"
              >
                Hủy
              </button>
              <button
                onClick={submitReject}
                className="px-4 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700"
              >
                Xác nhận từ chối
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}