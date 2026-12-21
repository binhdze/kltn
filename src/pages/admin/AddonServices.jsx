import { useState, useEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Search, Plus, Edit2, Trash2, RefreshCw, X, Eye,
} from 'lucide-react';
import { PageHeader, Button, ConfirmDialog, StatusBadge, ImageUpload, SafeImage } from '../../components/common';
import { addonService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';

const EMPTY_ADDON = {
  publicId: null,
  name: '',
  nameEn: '',
  slug: '',
  shortDescription: '',
  description: '',
  icon: '',
  imageUrl: '',
  category: 'other',
  pricingUnit: 'per_booking',
  price: 0,
  maxPrice: null,
  durationMinutes: null,
  featured: false,
  active: true,
  displayOrder: 0,
};

const CATEGORIES = [
  { key: 'transport', label: 'Vận chuyển (đưa đón)' },
  { key: 'guide', label: 'Hướng dẫn viên' },
  { key: 'accommodation', label: 'Lưu trú' },
  { key: 'food', label: 'Ăn uống' },
  { key: 'ticket', label: 'Vé tham quan' },
  { key: 'other', label: 'Khác' },
];

export default function AdminAddonServices() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const fetchList = async () => {
    setIsLoading(true);
    try {
      const res = await addonService.adminList();
      if (res.success) setItems(Array.isArray(res.data) ? res.data : []);
      else dispatch(showToast({ type: 'error', message: res.error || 'Lỗi tải' }));
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi: ' + (e?.message || '') }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchList(); }, []);

  const filtered = useMemo(
    () => items.filter((it) =>
      (categoryFilter === 'all' || it.category === categoryFilter) &&
      (!searchTerm || it.name?.toLowerCase().includes(searchTerm.toLowerCase()))
    ),
    [items, searchTerm, categoryFilter]
  );

  const handleSave = async () => {
    if (!editing) return;
    if (!editing.name?.trim()) {
      dispatch(showToast({ type: 'error', message: 'Vui lòng nhập tên dịch vụ' }));
      return;
    }
    try {
      const payload = {
        name: editing.name.trim(),
        nameEn: editing.nameEn || '',
        slug: editing.slug?.trim() || slugify(editing.name),
        shortDescription: editing.shortDescription || '',
        description: editing.description || '',
        icon: editing.icon || '',
        imageUrl: editing.imageUrl || '',
        category: editing.category || 'other',
        pricingUnit: editing.pricingUnit || 'per_booking',
        price: Number(editing.price) || 0,
        maxPrice: editing.maxPrice ? Number(editing.maxPrice) : null,
        durationMinutes: editing.durationMinutes ? Number(editing.durationMinutes) : null,
        featured: !!editing.featured,
        active: editing.active !== false,
        displayOrder: Number(editing.displayOrder) || 0,
      };
      let res;
      if (editing.publicId) {
        res = await addonService.adminUpdate(editing.publicId, payload);
      } else {
        res = await addonService.adminCreate(payload);
      }
      if (res.success) {
        await fetchList();
        dispatch(showToast({ type: 'success', message: editing.publicId ? 'Đã cập nhật' : 'Đã tạo dịch vụ cộng thêm' }));
        setEditing(null);
      } else {
        dispatch(showToast({ type: 'error', message: res.error || 'Thao tác thất bại' }));
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi: ' + (e?.message || '') }));
    }
  };

  const handleDelete = async () => {
    if (!confirmTarget) return;
    try {
      await addonService.adminDelete(confirmTarget.publicId);
      setItems((prev) => prev.filter((it) => it.publicId !== confirmTarget.publicId));
      dispatch(showToast({ type: 'success', message: `Đã xóa "${confirmTarget.name}"` }));
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Xóa thất bại: ' + (e?.message || '') }));
    }
    setConfirmTarget(null);
  };

  const handleAdd = () => setEditing({ ...EMPTY_ADDON });

  const formatPrice = (v) => new Intl.NumberFormat('vi-VN').format(v || 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--color-brand)]" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Dịch vụ cộng thêm"
        subtitle={`${items.length} dịch vụ (đưa đón, hướng dẫn viên, lưu trú, ...)`}
        actions={
          <div className="flex gap-2">
            <Button onClick={fetchList} className="bg-white border border-gray-200 text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-50)]">
              <RefreshCw size={18} /> Làm mới
            </Button>
            <Button onClick={handleAdd} className="bg-[var(--color-brand)]">
              <Plus size={18} /> Thêm dịch vụ
            </Button>
          </div>
        }
      />

      <div className="vt-card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-disabled)]" size={20} />
            <input
              type="text"
              placeholder="Tìm dịch vụ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
          >
            <option value="all">Tất cả nhóm</option>
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((it) => (
          <div key={it.publicId || it.id} className="vt-card !p-0 overflow-hidden hover:shadow-sm transition-all">
            <div className="relative h-32 group">
              {it.imageUrl ? (
                <SafeImage src={it.imageUrl} alt={it.name} className="w-full h-full object-cover" aspectRatio="video" />
              ) : (
                <div className="w-full h-full bg-purple-50 flex items-center justify-center text-purple-400 text-sm">
                  Chưa có hình
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button onClick={() => setViewing(it)} className="p-2 bg-white rounded-lg hover:bg-[var(--color-neutral-100)]" title="Xem"><Eye size={16} /></button>
                <button onClick={() => setEditing({ ...it })} className="p-2 bg-white rounded-lg hover:bg-[var(--color-neutral-100)]" title="Sửa"><Edit2 size={16} /></button>
                <button onClick={() => setConfirmTarget(it)} className="p-2 bg-white rounded-lg hover:bg-red-50 text-red-500" title="Xóa"><Trash2 size={16} /></button>
              </div>
              <StatusBadge status={it.active === false ? 'inactive' : 'active'} className="absolute top-2 left-2" />
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-[var(--color-text-primary)] line-clamp-1">{it.name}</h3>
              <p className="text-xs text-[var(--color-text-tertiary)] mt-1">{CATEGORIES.find(c => c.key === it.category)?.label || it.category}</p>
              <p className="text-blue-600 font-semibold mt-2">{formatPrice(it.price)} {it.pricingUnit === 'per_person' ? '/khách' : it.pricingUnit === 'per_day' ? '/ngày' : '/lượt'}</p>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white rounded-lg p-12 text-center text-[var(--color-text-tertiary)] border border-gray-100">
          Không tìm thấy dịch vụ nào
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setViewing(null)}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {viewing.imageUrl && <SafeImage src={viewing.imageUrl} alt={viewing.name} className="w-full h-64 object-cover" />}
            <div className="p-5">
              <h2 className="text-xl font-bold text-[var(--color-text-primary)] mb-2">{viewing.name}</h2>
              {viewing.shortDescription && <p className="text-sm text-[var(--color-text-secondary)] mb-3">{viewing.shortDescription}</p>}
              <div className="space-y-1 text-sm">
                <p><span className="text-[var(--color-text-tertiary)]">Nhóm:</span> {CATEGORIES.find(c => c.key === viewing.category)?.label || viewing.category}</p>
                <p><span className="text-[var(--color-text-tertiary)]">Giá:</span> <strong className="text-blue-600">{formatPrice(viewing.price)}</strong></p>
                {viewing.durationMinutes && <p><span className="text-[var(--color-text-tertiary)]">Thời lượng:</span> {viewing.durationMinutes} phút</p>}
              </div>
              {viewing.description && (
                <p className="text-sm text-[var(--color-text-secondary)] mt-3 whitespace-pre-wrap">{viewing.description}</p>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[var(--color-text-primary)]">
                {editing.publicId ? 'Chỉnh sửa dịch vụ cộng thêm' : 'Thêm dịch vụ cộng thêm'}
              </h2>
              <button onClick={() => setEditing(null)} className="p-2 hover:bg-[var(--color-neutral-100)] rounded-lg"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Tên dịch vụ *</label>
                <input type="text" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="VD: Xe đưa đón, Hướng dẫn viên"
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Tên tiếng Anh</label>
                <input type="text" value={editing.nameEn || ''} onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })}
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Nhóm</label>
                <select value={editing.category || 'other'} onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg">
                  {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Đơn vị giá</label>
                <select value={editing.pricingUnit || 'per_booking'} onChange={(e) => setEditing({ ...editing, pricingUnit: e.target.value })}
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg">
                  <option value="per_booking">Mỗi lượt đặt</option>
                  <option value="per_person">Mỗi khách</option>
                  <option value="per_day">Mỗi ngày</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Giá (VND)</label>
                <input type="number" min="0" value={editing.price ?? 0} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Thời lượng (phút)</label>
                <input type="number" min="0" value={editing.durationMinutes ?? ''} onChange={(e) => setEditing({ ...editing, durationMinutes: e.target.value ? Number(e.target.value) : null })}
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Icon (emoji)</label>
                <input type="text" value={editing.icon || ''} onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                  placeholder="🧳 / ✈️ / 🚗"
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Thứ tự</label>
                <input type="number" min="0" value={editing.displayOrder ?? 0} onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
                  Hình ảnh dịch vụ
                </label>
                <ImageUpload
                  value={editing.imageUrl}
                  onChange={(url) => setEditing({ ...editing, imageUrl: url })}
                  subDir="services"
                  aspectRatio="video"
                  placeholder="Chưa có ảnh — upload từ thiết bị"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Mô tả ngắn</label>
                <input type="text" value={editing.shortDescription || ''} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Mô tả chi tiết</label>
                <textarea value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} rows={3}
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg" />
              </div>
              <div className="md:col-span-2 flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={!!editing.featured} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                    className="w-4 h-4 accent-[var(--color-brand)]" />
                  <span className="text-sm">Nội bật</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={editing.active !== false} onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                    className="w-4 h-4 accent-[var(--color-brand)]" />
                  <span className="text-sm">Đang hoạt động</span>
                </label>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button onClick={() => setEditing(null)} className="px-4 py-2.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-100)] rounded-lg">Hủy</button>
              <button onClick={handleSave} className="px-4 py-2.5 bg-[var(--color-brand)] text-white rounded-lg hover:bg-[var(--color-brand-700)]">
                {editing.publicId ? 'Lưu thay đổi' : 'Tạo dịch vụ'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleDelete}
        title="Xóa dịch vụ"
        message={`Bạn có chắc muốn xóa "${confirmTarget?.name}"?`}
        variant="danger"
        confirmText="Xóa"
      />
    </motion.div>
  );
}

function slugify(s) {
  if (!s) return '';
  return s.toLowerCase()
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}
