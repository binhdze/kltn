import { useState, useEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Search, Plus, Edit2, Trash2, RefreshCw, X, Eye,
} from 'lucide-react';
import { PageHeader, Button, ConfirmDialog, StatusBadge, ImageUpload, SafeImage } from '../../components/common';
import { adminService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';

const EMPTY_PROMO = {
  publicId: null,
  title: '',
  subtitle: '',
  imageUrl: '',
  link: '',
  badge: '',
  displayOrder: 0,
  active: true,
};

export default function AdminPromotions() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [promotions, setPromotions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const fetchList = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getPromotions();
      if (res.success) setPromotions(Array.isArray(res.data) ? res.data : []);
      else dispatch(showToast({ type: 'error', message: res.error || 'Lỗi tải khuyến mãi' }));
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi tải: ' + (e?.message || '') }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchList(); }, []);

  const filtered = useMemo(
    () => promotions.filter((p) =>
      !searchTerm ||
      p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.badge?.toLowerCase().includes(searchTerm.toLowerCase())
    ),
    [promotions, searchTerm]
  );

  const handleSave = async () => {
    if (!editing) return;
    if (!editing.title?.trim()) {
      dispatch(showToast({ type: 'error', message: 'Vui lòng nhập tiêu đề' }));
      return;
    }
    try {
      const payload = {
        title: editing.title.trim(),
        subtitle: editing.subtitle || '',
        imageUrl: editing.imageUrl || '',
        link: editing.link || '',
        badge: editing.badge || '',
        displayOrder: Number(editing.displayOrder) || 0,
        active: editing.active !== false,
      };
      let res;
      if (editing.publicId) {
        res = await adminService.updatePromotion(editing.publicId, payload);
      } else {
        res = await adminService.createPromotion(payload);
      }
      if (res.success) {
        await fetchList();
        dispatch(showToast({ type: 'success', message: editing.publicId ? 'Đã cập nhật khuyến mãi' : 'Đã tạo khuyến mãi m:i' }));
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
      await adminService.deletePromotion(confirmTarget.publicId);
      setPromotions((prev) => prev.filter((p) => p.publicId !== confirmTarget.publicId));
      dispatch(showToast({ type: 'success', message: `Đã xóa "${confirmTarget.title}"` }));
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Xóa thất bại: ' + (e?.message || '') }));
    }
    setConfirmTarget(null);
  };

  const handleAdd = () => setEditing({ ...EMPTY_PROMO });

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
        title="Khuyến mãi"
        subtitle={`${promotions.length} khuyến mãi`}
        actions={
          <div className="flex gap-2">
            <Button onClick={fetchList} className="bg-white border border-gray-200 text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-50)]">
              <RefreshCw size={18} /> Làm m:i
            </Button>
            <Button onClick={handleAdd} className="bg-[var(--color-brand)]">
              <Plus size={18} /> Thêm khuyến mãi
            </Button>
          </div>
        }
      />

      <div className="vt-card">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-disabled)]" size={20} />
          <input
            type="text"
            placeholder="Tìm theo tiêu đề, badge..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <div key={p.publicId || p.id} className="vt-card !p-0 overflow-hidden hover:shadow-sm transition-all">
            <div className="relative h-40 group">
              {p.imageUrl ? (
                <SafeImage src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" aspectRatio="video" />
              ) : (
                <div className="w-full h-full bg-orange-50 flex items-center justify-center text-orange-400 text-sm">
                  Chưa có hình
                </div>
              )}
              {p.badge && (
                <span className="absolute top-3 left-3 px-2.5 py-1 bg-red-500 text-white text-xs font-bold rounded-full">
                  {p.badge}
                </span>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button onClick={() => setViewing(p)} className="p-2 bg-white rounded-lg hover:bg-[var(--color-neutral-100)]" title="Xem">
                  <Eye size={16} />
                </button>
                <button onClick={() => setEditing({ ...p })} className="p-2 bg-white rounded-lg hover:bg-[var(--color-neutral-100)]" title="Sửa">
                  <Edit2 size={16} />
                </button>
                <button onClick={() => setConfirmTarget(p)} className="p-2 bg-white rounded-lg hover:bg-red-50 text-red-500" title="Xóa">
                  <Trash2 size={16} />
                </button>
              </div>
              <StatusBadge status={p.active === false ? 'inactive' : 'active'} className="absolute top-3 right-3" />
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-[var(--color-text-primary)] line-clamp-1">{p.title}</h3>
              {p.subtitle && <p className="text-sm text-[var(--color-text-secondary)] mt-1 line-clamp-2">{p.subtitle}</p>}
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white rounded-lg p-12 text-center text-[var(--color-text-tertiary)] border border-gray-100">
          Chưa có khuyến mãi nào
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
            {viewing.imageUrl && <SafeImage src={viewing.imageUrl} alt={viewing.title} className="w-full h-64 object-cover" />}
            <div className="p-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-bold text-[var(--color-text-primary)]">{viewing.title}</h2>
                <StatusBadge status={viewing.active === false ? 'inactive' : 'active'} />
              </div>
              {viewing.subtitle && <p className="text-sm text-[var(--color-text-secondary)] mb-2">{viewing.subtitle}</p>}
              {viewing.badge && <p className="text-xs text-[var(--color-text-tertiary)]">Badge: <span className="font-semibold">{viewing.badge}</span></p>}
              {viewing.link && <p className="text-xs text-[var(--color-text-tertiary)]">Link: <a href={viewing.link} className="text-blue-500">{viewing.link}</a></p>}
            </div>
          </motion.div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[var(--color-text-primary)]">
                {editing.publicId ? 'Ch0nh sửa khuyến mãi' : 'Thêm khuyến mãi'}
              </h2>
              <button onClick={() => setEditing(null)} className="p-2 hover:bg-[var(--color-neutral-100)] rounded-lg">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Tiêu đề *</label>
                <input
                  type="text"
                  value={editing.title || ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  placeholder="VD: Giảm 50% tour hè"
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Phụ đề</label>
                <input
                  type="text"
                  value={editing.subtitle || ''}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  placeholder="Mô tả ngắn"
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Badge</label>
                  <input
                    type="text"
                    value={editing.badge || ''}
                    onChange={(e) => setEditing({ ...editing, badge: e.target.value })}
                    placeholder="VD: GIẢM 50%, FLASH SALE"
                    className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Thứ tự</label>
                  <input
                    type="number"
                    min="0"
                    value={editing.displayOrder ?? 0}
                    onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Liên kết</label>
                <input
                  type="text"
                  value={editing.link || ''}
                  onChange={(e) => setEditing({ ...editing, link: e.target.value })}
                  placeholder="/search?type=tour"
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
                  Hình ảnh khuyến mãi
                </label>
                <ImageUpload
                  value={editing.imageUrl}
                  onChange={(url) => setEditing({ ...editing, imageUrl: url })}
                  subDir="promotions"
                  aspectRatio="video"
                  placeholder="Chưa có ảnh — upload từ thiết bị"
                />
                <p className="text-xs text-[var(--color-text-tertiary)] mt-1">
                  JPG/PNG/WEBP, tối đa 10MB. Ảnh được lưu trên Cloudinary.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Trạng thái</label>
                <select
                  value={editing.active !== false ? 'active' : 'inactive'}
                  onChange={(e) => setEditing({ ...editing, active: e.target.value === 'active' })}
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
                >
                  <option value="active">Hoạt động</option>
                  <option value="inactive">Tắt</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button onClick={() => setEditing(null)} className="px-4 py-2.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-100)] rounded-lg">Hủy</button>
              <button onClick={handleSave} className="px-4 py-2.5 bg-[var(--color-brand)] text-white rounded-lg hover:bg-[var(--color-brand-700)]">
                {editing.publicId ? 'Lưu thay đổi' : 'Tạo khuyến mãi'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleDelete}
        title="Xóa khuyến mãi"
        message={`Bạn có chắc muốn xóa "${confirmTarget?.title}"?`}
        variant="danger"
        confirmText="Xóa"
      />
    </motion.div>
  );
}