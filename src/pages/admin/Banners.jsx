import { useState, useEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Search, Plus, Image as ImageIcon, Eye, Edit2, Trash2, RefreshCw, X, ExternalLink,
} from 'lucide-react';
import { PageHeader, Button, StatusBadge, ConfirmDialog, ImageUpload } from '../../components/common';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/httpClient';
import { showToast } from '../../store/slices/toastSlice';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';

// FE shape dùng `id` (là publicId từ BE) cho key + UI; các field còn lại map thẳng từ BE.
const EMPTY_FORM = {
  id: null, // = publicId khi edit
  imageUrl: '',
  title: '',
  subtitle: '',
  link: '',
  displayOrder: 0,
  active: true,
};

export default function AdminBanners() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [banners, setBanners] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewingBanner, setViewingBanner] = useState(null);
  const [editingBanner, setEditingBanner] = useState(null); // null | EMPTY_FORM | { ...banner }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, target: null });
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchBanners = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.listBanners();
      if (res && Array.isArray(res)) {
        setBanners(res.map(normalize));
      } else if (res?.success && Array.isArray(res.data)) {
        setBanners(res.data.map(normalize));
      } else {
        setBanners([]);
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: getErrorMessage(e) || 'Lỗi tải dữ liệu' }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  const filteredBanners = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const sorted = [...banners].sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
    );
    if (!q) return sorted;
    return sorted.filter(
      (b) =>
        b.title?.toLowerCase().includes(q) ||
        b.subtitle?.toLowerCase().includes(q) ||
        b.link?.toLowerCase().includes(q)
    );
  }, [banners, searchTerm]);

  const openCreate = () => setEditingBanner({ ...EMPTY_FORM });

  const openEdit = (banner) => setEditingBanner({ ...banner });

  const handleSave = async () => {
    if (!editingBanner) return;
    if (!editingBanner.imageUrl) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng chọn ảnh cho banner' }));
      return;
    }
    if (!editingBanner.title?.trim()) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng nhập tiêu đề' }));
      return;
    }

    setIsSubmitting(true);
    const payload = {
      imageUrl: editingBanner.imageUrl,
      title: editingBanner.title.trim(),
      subtitle: editingBanner.subtitle?.trim() || '',
      link: editingBanner.link?.trim() || null,
      displayOrder: Number(editingBanner.displayOrder) || 0,
      active: !!editingBanner.active,
    };

    try {
      if (editingBanner.id) {
        // Update
        const res = await adminService.updateBanner(editingBanner.id, payload);
        const saved = res?.data ?? res;
        if (saved) {
          setBanners((prev) =>
            prev.map((b) => (b.id === editingBanner.id ? normalize(saved) : b))
          );
          dispatch(showToast({ type: 'success', message: 'Đã cập nhật banner' }));
        }
      } else {
        // Create
        const res = await adminService.createBanner(payload);
        const created = res?.data ?? res;
        if (created) {
          setBanners((prev) => [normalize(created), ...prev]);
          dispatch(showToast({ type: 'success', message: 'Đã thêm banner mới' }));
        }
      }
      setEditingBanner(null);
    } catch (e) {
      dispatch(showToast({ type: 'error', message: getErrorMessage(e) || 'Thao tác thất bại' }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    const target = confirmDialog.target;
    if (!target?.id) return;
    setIsDeleting(true);
    try {
      await adminService.deleteBanner(target.id);
      setBanners((prev) => prev.filter((b) => b.id !== target.id));
      dispatch(showToast({ type: 'success', message: `Đã xóa "${target.title}"` }));
      setConfirmDialog({ open: false, target: null });
    } catch (e) {
      dispatch(showToast({ type: 'error', message: getErrorMessage(e) || 'Xóa thất bại' }));
    } finally {
      setIsDeleting(false);
    }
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
        title="Banner quảng cáo"
        subtitle={`${banners.length} banner — quản lý banner dùng cho mục đích quảng cáo chung`}
        actions={
          <div className="flex gap-2">
            <Button onClick={fetchBanners} className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50">
              <RefreshCw size={18} /> Làm mới
            </Button>
            <Button onClick={openCreate} className="bg-[#0A68FF] text-white hover:bg-[#0052CC]">
              <Plus size={18} /> Thêm banner
            </Button>
          </div>
        }
      />

      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Tìm theo tiêu đề, mô tả, link..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredBanners.map((banner) => (
          <div
            key={banner.id}
            className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all"
          >
            <div className="relative h-40 group bg-gray-100">
              <img
                src={banner.imageUrl || CLOUDINARY_PLACEHOLDER_URL}
                alt={banner.title || 'banner'}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL;
                }}
              />
              <StatusBadge
                status={banner.active ? 'active' : 'inactive'}
                className="absolute top-2 left-2"
              />
              <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/60 text-white text-xs font-medium">
                #{banner.displayOrder ?? 0}
              </span>
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => setViewingBanner(banner)}
                  className="p-2 bg-white rounded-lg hover:bg-gray-100"
                  title="Xem"
                >
                  <Eye size={16} />
                </button>
                <button
                  onClick={() => openEdit(banner)}
                  className="p-2 bg-white rounded-lg hover:bg-gray-100"
                  title="Sửa"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => setConfirmDialog({ open: true, target: banner })}
                  className="p-2 bg-white rounded-lg hover:bg-red-50 text-red-500"
                  title="Xóa"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-gray-900 line-clamp-1">{banner.title || '(Chưa có tiêu đề)'}</h3>
              {banner.subtitle && (
                <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{banner.subtitle}</p>
              )}
              {banner.link && (
                <a
                  href={banner.link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#0A68FF] hover:underline mt-1 line-clamp-1"
                >
                  <ExternalLink size={12} /> {banner.link}
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredBanners.length === 0 && (
        <div className="bg-white rounded-xl p-12 text-center text-gray-500">
          <ImageIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          {searchTerm ? 'Không tìm thấy banner nào phù hợp' : 'Chưa có banner nào — nhấn "Thêm banner" để bắt đầu'}
        </div>
      )}

      {/* View Modal */}
      {viewingBanner && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setViewingBanner(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={viewingBanner.imageUrl || CLOUDINARY_PLACEHOLDER_URL}
              alt={viewingBanner.title}
              className="w-full h-64 object-cover"
            />
            <div className="p-5">
              <div className="flex items-center justify-between mb-2 gap-2">
                <h2 className="text-xl font-bold text-gray-900">{viewingBanner.title || '(Chưa có tiêu đề)'}</h2>
                <StatusBadge status={viewingBanner.active ? 'active' : 'inactive'} />
              </div>
              {viewingBanner.subtitle && (
                <p className="text-sm text-gray-600 mb-2">{viewingBanner.subtitle}</p>
              )}
              <div className="flex items-center gap-3 text-sm text-gray-500 flex-wrap">
                <span>Thứ tự: <span className="font-medium text-gray-700">#{viewingBanner.displayOrder ?? 0}</span></span>
                {viewingBanner.link && (
                  <a
                    href={viewingBanner.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0A68FF] hover:underline"
                  >
                    <ExternalLink size={14} /> {viewingBanner.link}
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Edit / Create Modal */}
      {editingBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                {editingBanner.id ? 'Chỉnh sửa banner' : 'Thêm banner mới'}
              </h2>
              <button
                onClick={() => setEditingBanner(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
                disabled={isSubmitting}
              >
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Hình ảnh <span className="text-red-500">*</span>
                </label>
                <ImageUpload
                  value={editingBanner.imageUrl ? [editingBanner.imageUrl] : []}
                  onChange={(urls) =>
                    setEditingBanner((prev) => ({ ...prev, imageUrl: urls[0] || '' }))
                  }
                  subDir="banners"
                  multiple={false}
                  maxCount={1}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tiêu đề <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editingBanner.title || ''}
                  onChange={(e) => setEditingBanner((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="VD: Summer Sale - Giảm đến 50%"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả phụ</label>
                <input
                  type="text"
                  value={editingBanner.subtitle || ''}
                  onChange={(e) => setEditingBanner((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="VD: Ưu đãi mùa hè cho các khu nghỉ dưỡng Vinpearl"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Liên kết (khi click banner)</label>
                <input
                  type="text"
                  value={editingBanner.link || ''}
                  onChange={(e) => setEditingBanner((prev) => ({ ...prev, link: e.target.value }))}
                  placeholder="VD: /search?type=hotel"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Thứ tự hiển thị</label>
                  <input
                    type="number"
                    value={editingBanner.displayOrder ?? 0}
                    onChange={(e) =>
                      setEditingBanner((prev) => ({ ...prev, displayOrder: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                  <select
                    value={editingBanner.active ? 'active' : 'inactive'}
                    onChange={(e) =>
                      setEditingBanner((prev) => ({ ...prev, active: e.target.value === 'active' }))
                    }
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  >
                    <option value="active">Hoạt động</option>
                    <option value="inactive">Tắt</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                onClick={() => setEditingBanner(null)}
                disabled={isSubmitting}
                className="px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-xl disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={handleSave}
                disabled={isSubmitting}
                className="px-4 py-2.5 bg-[#0A68FF] text-white rounded-xl hover:bg-[#0052CC] disabled:opacity-50 inline-flex items-center gap-2"
              >
                {isSubmitting && (
                  <span className="inline-block w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                )}
                {editingBanner.id ? 'Lưu thay đổi' : 'Tạo banner'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmDialog.open}
        onClose={() => !isDeleting && setConfirmDialog({ open: false, target: null })}
        onConfirm={handleDelete}
        title="Xóa banner"
        message={`Bạn có chắc muốn xóa banner "${confirmDialog.target?.title}"?`}
        variant="danger"
        confirmText={isDeleting ? 'Đang xóa...' : 'Xóa'}
        isLoading={isDeleting}
      />
    </motion.div>
  );
}

// Map BE Banner entity → shape FE dùng
function normalize(b) {
  if (!b) return null;
  return {
    id: b.publicId ?? b.public_id ?? b.id,
    imageUrl: b.imageUrl ?? b.image_url ?? b.image ?? '',
    title: b.title ?? '',
    subtitle: b.subtitle ?? '',
    link: b.link ?? '',
    displayOrder: b.displayOrder ?? b.display_order ?? 0,
    active: b.active ?? true,
    createdAt: b.createdAt ?? b.created_at,
    updatedAt: b.updatedAt ?? b.updated_at,
  };
}