import { useState, useEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Search, Plus, Gift, Edit2, Trash2, RefreshCw, X, Eye, Power,
  Users, TrendingUp, Calendar, Percent,
} from 'lucide-react';
import { PageHeader, Button, ConfirmDialog } from '../../components/common';
import { voucherService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import {
  VOUCHER_STATUS, VOUCHER_FILTER_OPTIONS, VOUCHER_STATUS_LABEL, VOUCHER_STATUS_COLOR,
} from '../../constants/statuses';

const todayStr = () => new Date().toISOString().slice(0, 10);
const inDaysStr = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const fmtVND = (n) => (n != null ? Number(n).toLocaleString('vi-VN') + 'đ' : '—');
const fmtDateTime = (s) => (s ? new Date(s).toLocaleString('vi-VN') : '—');

const initialForm = {
  publicId: null,
  code: '',
  title: '',
  description: '',
  discountType: 'percentage',
  discountValue: '',
  minOrderValue: 0,
  maxDiscount: '',
  quantity: '',
  validFrom: todayStr(),
  validTo: '',
  status: VOUCHER_STATUS.ACTIVE,
};

export default function AdminVouchers() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [vouchers, setVouchers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [usageModal, setUsageModal] = useState(null); // { voucher, loading, rows }

  const fetchVouchers = async () => {
    setIsLoading(true);
    try {
      const data = await voucherService.listAll();
      // BE trả về Page<{ content: [...] }> (Spring Data Page).
      // httpClient unwrap → { success, data: { items: [...], total, page, ... } }
      // Một số endpoint có thể trả List raw trực tiếp.
      let list = [];
      if (Array.isArray(data)) {
        list = data;
      } else if (Array.isArray(data?.items)) {
        list = data.items;
      } else if (Array.isArray(data?.content)) {
        list = data.content;
      } else if (Array.isArray(data?.data)) {
        list = data.data;
      } else if (Array.isArray(data?.data?.items)) {
        list = data.data.items;
      } else if (Array.isArray(data?.data?.content)) {
        list = data.data.content;
      }
      setVouchers(list);
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi tải dữ liệu: ' + (e?.normalized?.message || e?.message) }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchVouchers();
  }, []);

  const filteredVouchers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return vouchers.filter((v) => {
      const matchSearch = !q ||
        v.code?.toLowerCase().includes(q) ||
        v.title?.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || v.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [vouchers, searchTerm, statusFilter]);

  const openCreate = async () => {
    // Reset đầy đủ state form về mặc định, tránh state cũ từ lần edit trước.
    setForm({ ...initialForm, validTo: inDaysStr(30) });
    setFormError('');
    setSubmitting(false);
    setShowForm(true);
    // Refresh danh sách voucher từ BE để đảm bảo state `vouchers` luôn mới nhất —
    // tránh trường hợp có voucher mới được tạo ở tab khác / bởi admin khác nhưng
    // FE vẫn báo "đã tồn tại" do check duplicate trên state cũ.
    try { await fetchVouchers(); } catch (_) { /* non-blocking */ }
  };

  const closeForm = () => {
    if (submitting) return;
    setShowForm(false);
    setFormError('');
    setForm(initialForm);
  };

  const openEdit = async (v) => {
    setForm({
      publicId: v.publicId,
      code: v.code || '',
      title: v.title || '',
      description: v.description || '',
      discountType: v.discountType || 'percentage',
      discountValue: v.discountValue ?? '',
      minOrderValue: v.minOrderValue ?? 0,
      maxDiscount: v.maxDiscount ?? '',
      quantity: v.quantity ?? '',
      validFrom: v.validFrom || todayStr(),
      validTo: v.validTo || '',
      status: v.status || VOUCHER_STATUS.ACTIVE,
    });
    setFormError('');
    setShowForm(true);
    try { await fetchVouchers(); } catch (_) { /* non-blocking */ }
  };

  const validateForm = () => {
    if (!form.code.trim()) return 'Mã code không được rỗng';
    if (!form.title.trim()) return 'Vui lòng nhập tiêu đề';
    if (form.discountValue === '' || isNaN(Number(form.discountValue))) return 'Giá trị giảm không hợp lệ';
    if (form.discountType === 'percentage' && (Number(form.discountValue) <= 0 || Number(form.discountValue) > 100)) {
      return 'Phần trăm giảm phải từ 1 đến 100';
    }
    if (!form.quantity || Number(form.quantity) < 1) return 'Số lượng phải ≥ 1';
    if (!form.validFrom) return 'Chọn ngày bắt đầu';
    if (!form.validTo) return 'Chọn ngày hết hạn';
    if (form.validFrom > form.validTo) return 'Ngày hết hạn phải sau ngày bắt đầu';
    return '';
  };

  const normalizeCode = (s) => (s || '').trim().toUpperCase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const err = validateForm();
    if (err) {
      setFormError(err);
      return;
    }
    // Check duplicate mã ngay tại client trước khi gọi BE — tránh 409 và UX tốt hơn.
    const codeUpper = normalizeCode(form.code);
    const selfPublicId = form.publicId || null;
    const exists = vouchers.some(
      (v) => normalizeCode(v.code) === codeUpper && v.publicId !== selfPublicId
    );
    if (exists) {
      setFormError(`Mã voucher "${codeUpper}" đã tồn tại trong hệ thống. Vui lòng chọn mã khác.`);
      return;
    }
    setFormError('');
    setSubmitting(true);
    const payload = {
      code: codeUpper,
      title: form.title.trim(),
      description: form.description?.trim() || '',
      discountType: form.discountType,
      discountValue: Number(form.discountValue) || 0,
      minOrderValue: Number(form.minOrderValue) || 0,
      maxDiscount: form.maxDiscount === '' || form.maxDiscount == null ? null : Number(form.maxDiscount),
      quantity: Number(form.quantity) || 0,
      validFrom: form.validFrom,
      validTo: form.validTo,
      status: form.status,
    };
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.log('[Vouchers.submit]', { mode: form.publicId ? 'edit' : 'create', codeUpper, payload });
    }
    try {
      if (form.publicId) {
        const updated = await voucherService.update(form.publicId, payload);
        const v = updated?.publicId ? updated : { ...payload, publicId: form.publicId };
        setVouchers((prev) => prev.map((x) => (x.publicId === form.publicId ? { ...x, ...v } : x)));
        dispatch(showToast({ type: 'success', message: 'Đã cập nhật mã ' + form.code }));
      } else {
        const created = await voucherService.create(payload);
        const v = created?.publicId ? created : { ...payload, publicId: created?.publicId || `tmp-${Date.now()}`, used: 0 };
        setVouchers((prev) => [v, ...prev]);
        dispatch(showToast({ type: 'success', message: 'Đã tạo mã ' + form.code }));
      }
      setShowForm(false);
      setForm(initialForm);
    } catch (e2) {
      // Race-condition fallback: nếu BE trả 409 thì client list đã cũ — refresh và báo lỗi rõ.
      const status = e2?.response?.status;
      const serverCode = e2?.response?.data?.code;
      let msg = e2?.normalized?.message || e2?.response?.data?.message || e2?.message || 'Lỗi không xác định';
      if (status === 409 || serverCode === 'CODE_EXISTS') {
        msg = `Mã voucher "${codeUpper}" đã tồn tại trong hệ thống. Vui lòng chọn mã khác.`;
        try { await fetchVouchers(); } catch (_) { /* ignore */ }
      }
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.error('[Vouchers.submit] error', { status, serverCode, msg, e2 });
      }
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await voucherService.delete(confirmDelete.publicId);
      setVouchers((prev) => prev.filter((v) => v.publicId !== confirmDelete.publicId));
      dispatch(showToast({ type: 'success', message: `Đã xóa mã ${confirmDelete.code}` }));
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Xóa thất bại: ' + (e?.normalized?.message || e?.message) }));
    }
    setConfirmDelete(null);
  };

  const handleToggleStatus = async (v) => {
    const next = v.status === VOUCHER_STATUS.ACTIVE ? VOUCHER_STATUS.INACTIVE : VOUCHER_STATUS.ACTIVE;
    try {
      const updated = await voucherService.toggleStatus(v.publicId, next);
      setVouchers((prev) => prev.map((x) => (x.publicId === v.publicId ? { ...x, status: updated?.status || next } : x)));
      dispatch(showToast({
        type: 'success',
        message: next === VOUCHER_STATUS.ACTIVE ? `Đã kích hoạt ${v.code}` : `Đã tạm ngưng ${v.code}`,
      }));
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi: ' + (e?.normalized?.message || e?.message) }));
    }
  };

  const openUsageDetail = async (v) => {
    setUsageModal({ voucher: v, loading: true, rows: [] });
    try {
      const rows = await voucherService.getUsage(v.publicId);
      setUsageModal({ voucher: v, loading: false, rows: Array.isArray(rows) ? rows : [] });
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Không tải được lịch sử: ' + (e?.normalized?.message || e?.message) }));
      setUsageModal(null);
    }
  };

  const stats = useMemo(() => {
    const total = vouchers.length;
    const active = vouchers.filter((v) => v.status === VOUCHER_STATUS.ACTIVE).length;
    const used = vouchers.reduce((sum, v) => sum + (v.used || 0), 0);
    const qty = vouchers.reduce((sum, v) => sum + (v.quantity || 0), 0);
    return { total, active, used, qty };
  }, [vouchers]);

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
        title="Quản lý mã giảm giá"
        subtitle={`${stats.total} mã · ${stats.active} đang hoạt động · Đã dùng ${stats.used}/${stats.qty} lượt`}
        actions={
          <div className="flex gap-2">
            <Button onClick={fetchVouchers} className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50">
              <RefreshCw size={18} /> Làm mới
            </Button>
            <Button onClick={openCreate} className="bg-[#0A68FF]">
              <Plus size={18} /> Tạo mã mới
            </Button>
          </div>
        }
      />

      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Tìm theo mã hoặc tiêu đề..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          >
            {VOUCHER_FILTER_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-4 text-left text-sm font-semibold text-gray-600">Mã & Tiêu đề</th>
                <th className="px-4 py-4 text-left text-sm font-semibold text-gray-600">Giảm giá</th>
                <th className="px-4 py-4 text-left text-sm font-semibold text-gray-600">Đơn tối thiểu</th>
                <th className="px-4 py-4 text-center text-sm font-semibold text-gray-600">Sử dụng</th>
                <th className="px-4 py-4 text-left text-sm font-semibold text-gray-600">Hạn dùng</th>
                <th className="px-4 py-4 text-center text-sm font-semibold text-gray-600">Trạng thái</th>
                <th className="px-4 py-4 text-right text-sm font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredVouchers.map((voucher) => {
                const usagePct = voucher.quantity > 0
                  ? Math.min(100, (voucher.used / voucher.quantity) * 100) : 0;
                const remaining = Math.max(0, (voucher.quantity || 0) - (voucher.used || 0));
                const expired = voucher.validTo && voucher.validTo < todayStr();
                return (
                  <tr key={voucher.publicId} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Gift className="text-[#0A68FF] flex-shrink-0" size={18} />
                        <div>
                          <p className="font-mono font-semibold text-[#0A68FF]">{voucher.code}</p>
                          <p className="text-xs text-gray-500 mt-0.5 max-w-xs truncate" title={voucher.title}>
                            {voucher.title || '(Chưa có tiêu đề)'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="font-bold text-green-600">
                        {voucher.discountType === 'percentage'
                          ? `${voucher.discountValue}%`
                          : fmtVND(voucher.discountValue)}
                      </span>
                      {voucher.discountType === 'percentage' && voucher.maxDiscount ? (
                        <p className="text-xs text-gray-500">tối đa {fmtVND(voucher.maxDiscount)}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-4 text-gray-600">{fmtVND(voucher.minOrderValue)}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col items-center gap-1 min-w-[120px]">
                          <div className="w-28 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${usagePct >= 90 ? 'bg-red-500' : 'bg-[#0A68FF]'}`}
                              style={{ width: `${usagePct}%` }}
                            />
                          </div>
                        <span className="text-xs text-gray-500">{voucher.used || 0}/{voucher.quantity}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-gray-600 text-sm">
                      <div className="flex items-center gap-1">
                        <Calendar size={14} className="text-gray-400" />
                        <span>{voucher.validFrom} → {voucher.validTo}</span>
                      </div>
                      {expired && voucher.status !== 'expired' && (
                        <span className="text-xs text-red-500">Đã hết hạn</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <StatusPill status={voucher.status} />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openUsageDetail(voucher)}
                          className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg"
                          title="Chi tiết sử dụng"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(voucher)}
                          className={`p-2 rounded-lg ${
                            voucher.status === VOUCHER_STATUS.ACTIVE
                              ? 'text-orange-600 hover:bg-orange-50'
                              : 'text-green-600 hover:bg-green-50'
                          }`}
                          title={voucher.status === VOUCHER_STATUS.ACTIVE ? 'Tạm ngưng' : 'Kích hoạt'}
                        >
                          <Power size={16} />
                        </button>
                        <button
                          onClick={() => openEdit(voucher)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="Sửa"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => setConfirmDelete(voucher)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Xóa"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredVouchers.length === 0 && (
          <div className="p-12 text-center text-gray-500">Không tìm thấy mã giảm giá nào</div>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {form.publicId ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá mới'}
              </h2>
              <button onClick={closeForm} className="p-2 hover:bg-gray-100 rounded-lg" disabled={submitting}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mã code *</label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => {
                      const next = e.target.value.toUpperCase();
                      setForm({ ...form, code: next });
                      // Real-time duplicate warning khi tạo mới.
                      if (!form.publicId) {
                        const dup = vouchers.some((v) => normalizeCode(v.code) === normalizeCode(next));
                        if (dup && next.trim()) {
                          setFormError(`Mã "${next.trim().toUpperCase()}" đã tồn tại. Vui lòng chọn mã khác.`);
                        } else {
                          setFormError('');
                        }
                      }
                    }}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20 uppercase"
                    placeholder="VD: SUMMER50"
                    disabled={!!form.publicId}
                  />
                  {form.publicId && <p className="text-xs text-gray-400 mt-1">Mã code không thể sửa</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                    placeholder="VD: Giảm 50% mùa hè"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  placeholder="Mô tả chi tiết về chương trình giảm giá"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Loại</label>
                  <select
                    value={form.discountType}
                    onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  >
                    <option value="percentage">Phần trăm (%)</option>
                    <option value="fixed">Số tiền (đ)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Giá trị *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.discountValue}
                    onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                    placeholder={form.discountType === 'percentage' ? '20' : '50000'}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {form.discountType === 'percentage' ? 'Giảm tối đa' : '—'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={form.discountType !== 'percentage'}
                    value={form.maxDiscount}
                    onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20 disabled:bg-gray-100 disabled:text-gray-400"
                    placeholder="500000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Đơn tối thiểu</label>
                  <input
                    type="number"
                    min="0"
                    value={form.minOrderValue}
                    onChange={(e) => setForm({ ...form, minOrderValue: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tổng lượt *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                    placeholder="500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  >
                    {VOUCHER_FILTER_OPTIONS.filter((s) => s.value !== 'all').map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Có hiệu lực từ *</label>
                  <input
                    type="date"
                    required
                    value={form.validFrom}
                    onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Đến *</label>
                  <input
                    type="date"
                    required
                    value={form.validTo}
                    onChange={(e) => setForm({ ...form, validTo: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  />
                </div>
              </div>

              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
<button
                type="button"
                onClick={closeForm}
                disabled={submitting}
                className="px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-xl disabled:opacity-50"
              >
                Hủy
              </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2.5 bg-[#0A68FF] text-white rounded-xl hover:bg-[#0052CC] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Đang xử lý...' : (form.publicId ? 'Cập nhật' : 'Tạo mới')}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Xóa mã giảm giá"
        message={`Bạn có chắc muốn xóa mã "${confirmDelete?.code}"? Hành động này không thể hoàn tác.`}
        variant="danger"
        confirmText="Xóa"
      />

      {/* Usage Detail Modal */}
      {usageModal && (
        <UsageDetailModal
          data={usageModal}
          onClose={() => setUsageModal(null)}
        />
      )}
    </motion.div>
  );
}

function StatusPill({ status }) {
  const label = VOUCHER_STATUS_LABEL[status] || status;
  const color = VOUCHER_STATUS_COLOR[status] || 'gray';
  const colorMap = {
    green:  'bg-green-100 text-green-800 border-green-200',
    red:    'bg-red-100 text-red-800 border-red-200',
    gray:   'bg-gray-100 text-gray-700 border-gray-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${colorMap[color]}`}>
      {label}
    </span>
  );
}

function UsageDetailModal({ data, onClose }) {
  const { voucher, loading, rows } = data;
  const totalDiscount = rows.reduce((s, r) => s + (Number(r.discountAmount) || 0), 0);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Gift className="text-[#0A68FF]" size={20} />
              Chi tiết sử dụng: {voucher.code}
            </h2>
            <p className="text-sm text-gray-500 mt-1">{voucher.title}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="p-3 bg-blue-50 rounded-xl">
            <div className="flex items-center gap-2 text-blue-700 text-xs font-medium">
              <Users size={14} /> Đã dùng
            </div>
            <p className="text-2xl font-bold text-blue-900 mt-1">{voucher.used || 0}/{voucher.quantity}</p>
          </div>
          <div className="p-3 bg-purple-50 rounded-xl">
            <div className="flex items-center gap-2 text-purple-700 text-xs font-medium">
              <Percent size={14} /> Loại giảm
            </div>
            <p className="text-lg font-bold text-purple-900 mt-1">
              {voucher.discountType === 'percentage'
                ? `${voucher.discountValue}%`
                : fmtVND(voucher.discountValue)}
            </p>
          </div>
          <div className="p-3 bg-green-50 rounded-xl">
            <div className="flex items-center gap-2 text-green-700 text-xs font-medium">
              <TrendingUp size={14} /> Tổng tiền giảm
            </div>
            <p className="text-lg font-bold text-green-900 mt-1">{fmtVND(totalDiscount)}</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0A68FF]" />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-gray-500 border border-gray-200 rounded-xl">
            Mã này chưa được sử dụng.
          </div>
        ) : (
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Người dùng</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Mã đơn</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">Số tiền giảm</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900">{row.userName || 'N/A'}</p>
                      {row.userEmail && <p className="text-xs text-gray-500">{row.userEmail}</p>}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {row.orderId ? `#${row.orderId}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-green-600">
                      {fmtVND(row.discountAmount)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{fmtDateTime(row.usedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
}