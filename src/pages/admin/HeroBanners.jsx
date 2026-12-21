import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Trash2, Edit2, Eye, EyeOff, X, Check, Image as ImageIcon, RefreshCw,
  Info, LayoutGrid, Search,
} from 'lucide-react';
import { PageHeader, Button, StatusBadge, ConfirmDialog, ImageUpload } from '../../components/common';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/httpClient';
import { showToast } from '../../store/slices/toastSlice';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';

// Hero slide shape (giống shape lưu trong site_settings.hero.slides)
const EMPTY_SLIDE = {
  id: null,
  image: '',
  title: '',
  subtitle: '',
  link: '',
  active: true,
};

export default function AdminHeroBanners() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [slides, setSlides] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingSlide, setEditingSlide] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, target: null });
  const [isDeleting, setIsDeleting] = useState(false);

  // Cờ đánh dấu có đang chỉnh sửa (tạo/sửa) slide hay không
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSlides = async () => {
    setIsLoading(true);
    try {
      // BE: GET /settings trả về Map { general, hero, payment, ... }
      // Sau khi qua getData() helper, `res` chính là object unwrap (đã bỏ envelope success/data)
      const res = await adminService.getSettings();
      const hero = res?.hero || {};
      const list = Array.isArray(hero.slides) ? hero.slides : [];
      setSlides(list);
    } catch (e) {
      dispatch(showToast({ type: 'error', message: getErrorMessage(e) || 'Lỗi tải dữ liệu' }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSlides();
  }, []);

  const filteredSlides = (() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return slides;
    return slides.filter(
      (s) =>
        s.title?.toLowerCase().includes(q) ||
        s.subtitle?.toLowerCase().includes(q) ||
        s.link?.toLowerCase().includes(q)
    );
  })();

  const addSlide = () => setEditingSlide({ ...EMPTY_SLIDE });

  const editSlide = (s) => setEditingSlide({ ...s });

  const saveSlide = async () => {
    if (!editingSlide) return;
    if (!editingSlide.image) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng chọn ảnh cho hero slide' }));
      return;
    }
    if (!editingSlide.title?.trim()) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng nhập tiêu đề' }));
      return;
    }

    setIsSubmitting(true);
    let next = [...slides];
    if (editingSlide.id) {
      next = next.map((s) => (s.id === editingSlide.id ? editingSlide : s));
    } else {
      // BE không tự tạo id, FE tự sinh
      const newSlide = { ...editingSlide, id: `slide-${Date.now()}` };
      next.push(newSlide);
      setEditingSlide(newSlide); // cập nhật lại để giữ id cho lần save tiếp theo
    }
    const newHero = { slides: next };
    setSlides(next);

    try {
      await adminService.updateSettings({ hero: newHero });
      dispatch(showToast({ type: 'success', message: 'Đã lưu hero slide' }));
      setEditingSlide(null);
    } catch (e) {
      dispatch(showToast({ type: 'error', message: getErrorMessage(e) || 'Lưu slide thất bại' }));
      // rollback bằng cách fetch lại
      fetchSlides();
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteSlide = async () => {
    const target = confirmDialog.target;
    if (!target?.id) return;
    setIsDeleting(true);
    const next = slides.filter((s) => s.id !== target.id);
    const prev = slides;
    setSlides(next);
    try {
      await adminService.updateSettings({ hero: { slides: next } });
      dispatch(showToast({ type: 'success', message: `Đã xóa slide "${target.title}"` }));
      setConfirmDialog({ open: false, target: null });
    } catch (e) {
      setSlides(prev);
      dispatch(showToast({ type: 'error', message: getErrorMessage(e) || 'Xóa thất bại' }));
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleSlideActive = async (s) => {
    const next = slides.map((x) => (x.id === s.id ? { ...x, active: !x.active } : x));
    const prev = slides;
    setSlides(next);
    try {
      await adminService.updateSettings({ hero: { slides: next } });
      dispatch(
        showToast({
          type: 'success',
          message: next.find((x) => x.id === s.id)?.active
            ? `Đã bật slide "${s.title}"`
            : `Đã tắt slide "${s.title}"`,
        })
      );
    } catch (e) {
      setSlides(prev);
      dispatch(showToast({ type: 'error', message: getErrorMessage(e) || 'Cập nhật thất bại' }));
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
        title="Hero Banner trang chủ"
        subtitle={`${slides.length} slide — slide đang hoạt động sẽ hiển thị ở banner trượt đầu trang chủ`}
        actions={
          <div className="flex gap-2">
            <Button
              onClick={fetchSlides}
              className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            >
              <RefreshCw size={18} /> Làm mới
            </Button>
            <Button onClick={addSlide} className="bg-[#0A68FF] text-white hover:bg-[#0052CC]">
              <Plus size={18} /> Thêm slide
            </Button>
          </div>
        }
      />

      {/* Info banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <Info className="text-blue-600 mt-0.5 shrink-0" size={18} />
        <div className="text-sm text-blue-900">
          <p className="font-medium mb-1">Hero Banner — banner trượt chính ở đầu trang chủ</p>
          <p className="text-blue-700">
            Mỗi slide là một ảnh lớn hiển thị theo thứ tự. Khi người dùng click vào slide sẽ đi đến{' '}
            <strong>link</strong> bạn cấu hình (nếu có). Tắt <strong>Hiển thị</strong> nếu muốn ẩn
            slide mà không cần xóa.
          </p>
        </div>
      </div>

      {/* Search bar */}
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

      {/* Slide list */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSlides.map((s) => (
          <div
            key={s.id}
            className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all"
          >
            <div className="relative aspect-video bg-gray-100 group">
              <img
                src={s.image || CLOUDINARY_PLACEHOLDER_URL}
                alt={s.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL;
                }}
              />
              <div className="absolute top-2 left-2">
                <StatusBadge status={s.active ? 'active' : 'inactive'} />
              </div>
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => toggleSlideActive(s)}
                  className="p-2 bg-white rounded-lg hover:bg-gray-100"
                  title={s.active ? 'Tắt hiển thị' : 'Bật hiển thị'}
                >
                  {s.active ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
                <button
                  onClick={() => editSlide(s)}
                  className="p-2 bg-white rounded-lg hover:bg-gray-100"
                  title="Sửa"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => setConfirmDialog({ open: true, target: s })}
                  className="p-2 bg-white rounded-lg hover:bg-red-50 text-red-500"
                  title="Xóa"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div className="p-4 space-y-1">
              <h4 className="font-bold text-gray-900 text-sm line-clamp-1">{s.title || '(Chưa có tiêu đề)'}</h4>
              {s.subtitle && (
                <p className="text-xs text-gray-500 line-clamp-1">{s.subtitle}</p>
              )}
              {s.link && (
                <p className="text-xs text-blue-600 line-clamp-1 font-mono">🔗 {s.link}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredSlides.length === 0 && (
        <div className="bg-white rounded-xl p-12 text-center text-gray-500">
          <ImageIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          {searchTerm
            ? 'Không tìm thấy slide nào phù hợp'
            : 'Chưa có hero slide nào — nhấn "Thêm slide" để bắt đầu'}
        </div>
      )}

      {/* Slide editor modal */}
      <AnimatePresence>
        {editingSlide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between p-5 border-b">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
                    <LayoutGrid className="text-[#0A68FF]" size={18} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {editingSlide.id ? 'Sửa hero slide' : 'Thêm hero slide'}
                  </h3>
                </div>
                <button
                  onClick={() => setEditingSlide(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                  disabled={isSubmitting}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Hình ảnh <span className="text-red-500">*</span>
                  </label>
                  <ImageUpload
                    value={editingSlide.image ? [editingSlide.image] : []}
                    onChange={(urls) =>
                      setEditingSlide({ ...editingSlide, image: urls[0] || '' })
                    }
                    subDir="hero"
                    multiple={false}
                    maxCount={1}
                  />
                </div>

                {editingSlide.image && (
                  <img
                    src={editingSlide.image}
                    alt="preview"
                    className="w-full aspect-video object-cover rounded-lg"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL;
                    }}
                  />
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tiêu đề <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={editingSlide.title || ''}
                    onChange={(e) =>
                      setEditingSlide({ ...editingSlide, title: e.target.value })
                    }
                    placeholder="VD: Khám phá Hà Nội mùa thu"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phụ đề</label>
                  <input
                    type="text"
                    value={editingSlide.subtitle || ''}
                    onChange={(e) =>
                      setEditingSlide({ ...editingSlide, subtitle: e.target.value })
                    }
                    placeholder="VD: Tiết kiệm đến 30% cho chuyến đi mùa thu này"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Link khi click (tuỳ chọn)
                  </label>
                  <input
                    type="text"
                    value={editingSlide.link || ''}
                    onChange={(e) =>
                      setEditingSlide({ ...editingSlide, link: e.target.value })
                    }
                    placeholder="/search?type=tour"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  />
                </div>

                <label className="flex items-center justify-between p-3 bg-gray-50 rounded-xl cursor-pointer">
                  <span className="font-medium text-gray-700">Hiển thị</span>
                  <input
                    type="checkbox"
                    checked={editingSlide.active !== false}
                    onChange={(e) =>
                      setEditingSlide({ ...editingSlide, active: e.target.checked })
                    }
                    className="w-5 h-5 accent-[#0A68FF]"
                  />
                </label>
              </div>

              <div className="flex gap-2 p-5 border-t">
                <Button
                  variant="ghost"
                  onClick={() => setEditingSlide(null)}
                  fullWidth
                  disabled={isSubmitting}
                >
                  Hủy
                </Button>
                <Button
                  onClick={saveSlide}
                  className="bg-[#0A68FF] text-white hover:bg-[#0052CC]"
                  fullWidth
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="inline-block w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}
                  {isSubmitting ? 'Đang lưu...' : 'Lưu slide'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={confirmDialog.open}
        onClose={() => !isDeleting && setConfirmDialog({ open: false, target: null })}
        onConfirm={deleteSlide}
        title="Xóa hero slide"
        message={`Bạn có chắc muốn xóa slide "${confirmDialog.target?.title}"?`}
        variant="danger"
        confirmText={isDeleting ? 'Đang xóa...' : 'Xóa'}
        isLoading={isDeleting}
      />
    </motion.div>
  );
}