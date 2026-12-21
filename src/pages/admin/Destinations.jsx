import { useState, useEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Search, Plus, Edit2, Trash2, RefreshCw, MapPin, X, Eye,
} from 'lucide-react';
import { PageHeader, Button, ConfirmDialog, StatusBadge, ImageUpload, SafeImage } from '../../components/common';
import { adminService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';

const EMPTY_DEST = {
  publicId: null,
  name: '',
  slug: '',
  region: '',
  country: 'Vi!t Nam',
  imageUrl: '',
  description: '',
  displayOrder: 0,
  active: true,
};

export default function AdminDestinations() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [destinations, setDestinations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const fetchList = async () => {
    setIsLoading(true);
    try {
      // Backend: GET /admin/destinations (đã có sẵn trong adminService)
      const res = await adminService.getDestinations();
      if (res?.success) {
        setDestinations(Array.isArray(res.data) ? res.data : []);
      } else {
        dispatch(showToast({ type: 'error', message: res?.error || 'Lỗi tải điểm đến' }));
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi tải: ' + (e?.message || '') }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchList(); }, []);

  const filtered = useMemo(
    () => destinations.filter((d) =>
      !searchTerm ||
      d.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.region?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.country?.toLowerCase().includes(searchTerm.toLowerCase())
    ),
    [destinations, searchTerm]
  );

  const handleSave = async () => {
    if (!editing) return;
    if (!editing.name?.trim()) {
      dispatch(showToast({ type: 'error', message: 'Vui lòng nhập tên điểm đến' }));
      return;
    }
    try {
      const payload = {
        name: editing.name.trim(),
        slug: editing.slug?.trim() || slugify(editing.name),
        region: editing.region || '',
        country: editing.country || 'Vi!t Nam',
        imageUrl: editing.imageUrl || '',
        description: editing.description || '',
        displayOrder: Number(editing.displayOrder) || 0,
        active: editing.active !== false,
      };
      let res;
      if (editing.publicId) {
        res = await adminService.updateDestination(editing.publicId, payload);
      } else {
        res = await adminService.createDestination(payload);
      }
      if (res.success) {
        await fetchList();
        dispatch(showToast({ type: 'success', message: editing.publicId ? 'Đã cập nhật điểm đến' : 'Đã tạo điểm đến mới' }));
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
      await adminService.deleteDestination(confirmTarget.publicId);
      setDestinations((prev) => prev.filter((d) => d.publicId !== confirmTarget.publicId));
      dispatch(showToast({ type: 'success', message: `Đã xóa "${confirmTarget.name}"` }));
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Xóa thất bại: ' + (e?.message || '') }));
    }
    setConfirmTarget(null);
  };

  const handleAdd = () => setEditing({ ...EMPTY_DEST });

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
        title="Điểm đến"
        subtitle={`${destinations.length} điểm đến trong hệ thống`}
        actions={
          <div className="flex gap-2">
            <Button onClick={fetchList} className="bg-white border border-gray-200 text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-50)]">
              <RefreshCw size={18} /> Làm m:i
            </Button>
            <Button onClick={handleAdd} className="bg-[var(--color-brand)]">
              <Plus size={18} /> Thêm điểm đến
            </Button>
          </div>
        }
      />

      <div className="vt-card">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-disabled)]" size={20} />
          <input
            type="text"
            placeholder="Tìm theo tên, vùng miền..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((d) => (
          <div key={d.publicId || d.id} className="vt-card !p-0 overflow-hidden hover:shadow-sm transition-all">
            <div className="relative h-40 group">
              {d.imageUrl ? (
                <SafeImage src={d.imageUrl} alt={d.name} className="w-full h-full object-cover" aspectRatio="video" />
              ) : (
                <div className="w-full h-full bg-blue-50 flex items-center justify-center text-blue-300 text-sm">
                  Chưa có hình
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button onClick={() => setViewing(d)} className="p-2 bg-white rounded-lg hover:bg-[var(--color-neutral-100)]" title="Xem">
                  <Eye size={16} />
                </button>
                <button onClick={() => setEditing({ ...d })} className="p-2 bg-white rounded-lg hover:bg-[var(--color-neutral-100)]" title="Sửa">
                  <Edit2 size={16} />
                </button>
                <button onClick={() => setConfirmTarget(d)} className="p-2 bg-white rounded-lg hover:bg-red-50 text-red-500" title="Xóa">
                  <Trash2 size={16} />
                </button>
              </div>
              <StatusBadge status={d.active === false ? 'inactive' : 'active'} className="absolute top-2 left-2" />
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-[var(--color-text-primary)] line-clamp-1">{d.name}</h3>
              <p className="text-xs text-[var(--color-text-tertiary)] mt-1">{d.region || '—'}, {d.country || 'Việt Nam'}</p>
              {d.description && (
                <p className="text-sm text-[var(--color-text-secondary)] mt-2 line-clamp-2">{d.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white rounded-lg p-12 text-center text-[var(--color-text-tertiary)] border border-gray-100">
          Không tìm thấy điểm đến nào
        </div>
      )}

      {/* View Modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setViewing(null)}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {viewing.imageUrl && (
              <SafeImage src={viewing.imageUrl} alt={viewing.name} className="w-full h-64 object-cover" />
            )}
            <div className="p-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-bold text-[var(--color-text-primary)]">{viewing.name}</h2>
                <StatusBadge status={viewing.active === false ? 'inactive' : 'active'} />
              </div>
              <p className="text-sm text-[var(--color-text-tertiary)] mb-3">Vùng: {viewing.region || '—'} · Quốc gia: {viewing.country}</p>
              {viewing.description && (
                <p className="text-sm text-[var(--color-text-secondary)]">{viewing.description}</p>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[var(--color-text-primary)]">
                {editing.publicId ? 'Chỉnh sửa điểm đến' : 'Thêm điểm đến'}
              </h2>
              <button onClick={() => setEditing(null)} className="p-2 hover:bg-[var(--color-neutral-100)] rounded-lg">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Tên điểm đến *</label>
                <input
                  type="text"
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="VD: Đà Nẵng, Phú Quốc, Hà Nội..."
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Vùng miền</label>
                  <input
                    type="text"
                    value={editing.region || ''}
                    onChange={(e) => setEditing({ ...editing, region: e.target.value })}
                    placeholder="VD: Miền Trung"
                    className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Quốc gia</label>
                  <input
                    type="text"
                    value={editing.country || 'Vi!t Nam'}
                    onChange={(e) => setEditing({ ...editing, country: e.target.value })}
                    className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
                  Hình ảnh điểm đến
                </label>
                <ImageUpload
                  value={editing.imageUrl}
                  onChange={(url) => setEditing({ ...editing, imageUrl: url })}
                  subDir="destinations"
                  aspectRatio="video"
                  placeholder="Chưa có ảnh — hãy upload từ thiết bị"
                />
                <p className="text-xs text-[var(--color-text-tertiary)] mt-1">
                  JPG/PNG/WEBP, tối đa 10MB. Ảnh được lưu trên Cloudinary.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Mô tả</label>
                <textarea
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Thứ tự hiển thị</label>
                  <input
                    type="number"
                    min="0"
                    value={editing.displayOrder ?? 0}
                    onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 border border-[var(--color-border-default)] rounded-lg"
                  />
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
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button onClick={() => setEditing(null)} className="px-4 py-2.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-100)] rounded-lg">Hủy</button>
              <button onClick={handleSave} className="px-4 py-2.5 bg-[var(--color-brand)] text-white rounded-lg hover:bg-[var(--color-brand-700)]">
                {editing.publicId ? 'Lưu thay đổi' : 'Tạo điểm đến'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleDelete}
        title="Xóa điểm đến"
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
