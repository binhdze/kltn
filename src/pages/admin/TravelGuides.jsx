import { useState, useEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Plus, BookOpen, Edit2, Trash2, RefreshCw, X,
  ChevronDown, ChevronUp, Image as ImageIcon, Eye, Star, Tag as TagIcon,
  ListOrdered, GripVertical, Save, ArrowLeft, Hash,
} from 'lucide-react';
import { PageHeader, Button, StatusBadge, ConfirmDialog, Modal } from '../../components/common';
import ImageUpload from '../../components/common/ImageUpload';
import MultipleImageUpload from '../../components/common/MultipleImageUpload';
import AvatarUpload from '../../components/common/AvatarUpload';
import { adminService, slugify } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';

const EMPTY_GUIDE = {
  id: null,
  title: '',
  excerpt: '',
  category: 'kinh-nghiem',
  tags: [],
  tagsInput: '',
  readTime: 5,
  publishedAt: new Date().toISOString().split('T')[0],
  author: { name: 'Admin VinTravel', avatar: 'https://i.pravatar.cc/150?img=1' },
  heroImage: '',
  gallery: [],
  sections: [{ heading: '', body: '' }],
  featured: false,
  status: 'published',
};

const STATUS_OPTIONS = [
  { value: 'published', label: 'Đã xuất bản', color: 'success' },
  { value: 'draft', label: 'Bản nháp', color: 'warning' },
];

// Tạo slug từ title + hậu tố ngẫu nhiên ngắn để đảm bảo UNIQUE trong DB.
// VD: "Khám phá Đà Nẵng" -> "kham-pha-da-nang-a1b2"
const autoSlugSuffix = (guide) => {
  // Dùng publicId nếu có (khi sửa bài đã lưu), fallback random 4 ký tự khi tạo mới.
  const seed = guide?.publicId || Math.random().toString(36).slice(2, 6);
  return seed.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 4) || Math.random().toString(36).slice(2, 6);
};

const buildSlug = (guide) => {
  const base = slugify(guide?.title) || 'bai-viet';
  return `${base}-${autoSlugSuffix(guide)}`;
};

export default function AdminTravelGuides() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [guides, setGuides] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewingGuide, setViewingGuide] = useState(null);
  const [editingGuide, setEditingGuide] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, target: null });

  // ===== Fetch data =====
  const fetchAll = async () => {
    setIsLoading(true);
    try {
      const [guidesRes, catRes] = await Promise.all([
        adminService.getTravelGuides(),
        adminService.getGuideCategories(),
      ]);
      if (guidesRes.success) setGuides(guidesRes.data);
      if (catRes.success) setCategories(catRes.data);
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi tải dữ liệu' }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  // ===== Filter =====
  const filtered = useMemo(() => {
    let list = guides;
    if (categoryFilter !== 'all') {
      list = list.filter((g) => g.category === categoryFilter);
    }
    if (statusFilter !== 'all') {
      list = list.filter((g) => (g.status || 'published') === statusFilter);
    }
    const q = searchTerm.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (g) =>
          g.title?.toLowerCase().includes(q) ||
          g.excerpt?.toLowerCase().includes(q) ||
          (g.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
    return list;
  }, [guides, searchTerm, categoryFilter, statusFilter]);

  // ===== CRUD handlers =====
  const openCreate = () => setEditingGuide({ ...EMPTY_GUIDE });

  const openEdit = (g) => {
    setEditingGuide({
      ...EMPTY_GUIDE,
      ...g,
      tags: g.tags || [],
      gallery: g.gallery || [],
      sections: (g.sections && g.sections.length > 0) ? g.sections : [{ heading: '', body: '' }],
      author: g.author || EMPTY_GUIDE.author,
    });
  };

  const handleSave = async () => {
    if (!editingGuide) return;
    if (!editingGuide.title?.trim()) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng nhập tiêu đề' }));
      return;
    }

    // Map FE category string code → Long id (dùng cho BE entity)
    const catCode = editingGuide.category;
    const catEntry = categories.find((c) => c.code === catCode || String(c.id) === String(catCode));
    const categoryId = catEntry?.id != null ? Number(catEntry.id) : undefined;

    // Auto-generate slug từ title — không cho admin nhập tay
    const payload = {
      ...editingGuide,
      slug: buildSlug(editingGuide),
      readTime: Number(editingGuide.readTime) || 5,
      tags: (editingGuide.tags || []).filter(Boolean),
      gallery: (editingGuide.gallery || []).filter(Boolean),
      sections: (editingGuide.sections || []).filter((s) => s.heading?.trim() || s.body?.trim()),
      // categoryId chỉ dùng cho BE (FE giữ `category` as code string)
      categoryId,
    };
    delete payload.tagsInput;
    delete payload.category; // BE dùng categoryId, không cần category string

    try {
      if (payload.id) {
        const beId = editingGuide.publicId || payload.id;
        const res = await adminService.updateTravelGuide(beId, payload);
        if (res.success) {
          setGuides((prev) => prev.map((g) => (g.id === payload.id ? res.data : g)));
          dispatch(showToast({ type: 'success', message: 'Đã cập nhật bài viết' }));
        }
      } else {
        const res = await adminService.createTravelGuide(payload);
        if (res.success) {
          setGuides((prev) => [res.data, ...prev]);
          dispatch(showToast({ type: 'success', message: 'Đã tạo bài viết mới' }));
        }
      }
      setEditingGuide(null);
    } catch {
      dispatch(showToast({ type: 'error', message: 'Thao tác thất bại' }));
    }
  };

  const handleDelete = async () => {
    const target = confirmDialog.target;
    if (!target) return;
    const beId = target.publicId || target.id;
    try {
      const res = await adminService.deleteTravelGuide(beId);
      if (res.success) {
        setGuides((prev) => prev.filter((g) => g.id !== target.id));
        dispatch(showToast({ type: 'success', message: `Đã xóa "${target.title}"` }));
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Xóa thất bại' }));
    }
    setConfirmDialog({ open: false, target: null });
  };

  const toggleFeatured = async (guide) => {
    const beId = guide.publicId || guide.id;
    try {
      const res = await adminService.updateTravelGuide(beId, { featured: !guide.featured });
      if (res.success) {
        setGuides((prev) => prev.map((g) => (g.id === guide.id ? res.data : g)));
        dispatch(
          showToast({
            type: 'info',
            message: !guide.featured ? 'Đã đánh dấu nổi bật' : 'Đã bỏ nổi bật',
          })
        );
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Cập nhật thất bại' }));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A68FF]" />
      </div>
    );
  }

  const catLabel = (code) => categories.find((c) => c.code === code || c.id === code);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Quản lý Cẩm nang"
        subtitle={`${guides.length} bài viết · Quản lý nội dung hiển thị ở trang Cẩm nang du lịch`}
        actions={
          <div className="flex gap-2">
            <Button
              onClick={fetchAll}
              className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            >
              <RefreshCw size={18} /> Làm mới
            </Button>
            <Button onClick={openCreate} className="bg-[#0A68FF]">
              <Plus size={18} /> Viết bài mới
            </Button>
          </div>
        }
      />

      {/* Filter bar */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative md:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Tìm theo tiêu đề, tag, mô tả..."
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
            <option value="all">Tất cả chủ đề</option>
            {categories
              .filter((c) => c.code !== 'all')
              .map((c) => (
                <option key={c.code} value={c.code}>
                  {c.icon} {c.label}
                </option>
              ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="published">Đã xuất bản</option>
            <option value="draft">Bản nháp</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600 w-2/5">
                  Bài viết
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">
                  Chủ đề
                </th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">
                  Trạng thái
                </th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">
                  Ngày đăng
                </th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((g) => {
                const cat = catLabel(g.category);
                return (
                  <tr key={g.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        <img
                          src={g.heroImage}
                          alt={g.title}
                          className="w-16 h-16 rounded-lg object-cover shrink-0"
                          onError={(e) => {
                            e.currentTarget.src =
                              CLOUDINARY_PLACEHOLDER_URL;
                          }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            {g.featured && (
                              <span className="text-xs px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full font-medium">
                                ⭐ Nổi bật
                              </span>
                            )}
                            <span className="text-xs text-gray-500">
                              {g.readTime} phút đọc
                            </span>
                          </div>
                          <p className="font-semibold text-gray-900 line-clamp-2">{g.title}</p>
                          <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                            /{g.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${cat?.color || 'bg-gray-100 text-gray-700'}`}
                      >
                        <span>{cat?.icon || '📝'}</span>
                        {cat?.label || g.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <StatusBadge status={g.status || 'published'} />
                    </td>
                    <td className="px-6 py-4 text-center text-sm text-gray-600">
                      {new Date(g.publishedAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => toggleFeatured(g)}
                          className={`p-2 rounded-lg ${
                            g.featured
                              ? 'text-orange-500 bg-orange-50'
                              : 'text-gray-400 hover:bg-gray-100'
                          }`}
                          title={g.featured ? 'Bỏ nổi bật' : 'Đánh dấu nổi bật'}
                        >
                          <Star size={16} fill={g.featured ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          onClick={() => setViewingGuide(g)}
                          className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
                          title="Xem trước"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => openEdit(g)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="Sửa"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() =>
                            setConfirmDialog({ open: true, target: g })
                          }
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
        {filtered.length === 0 && (
          <div className="p-12 text-center text-gray-500">
            <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="font-medium">Không tìm thấy bài viết nào</p>
            <p className="text-sm mt-1">Bấm "Viết bài mới" để tạo bài viết đầu tiên.</p>
          </div>
        )}
      </div>

      {/* ============ EDITOR MODAL ============ */}
      <Modal
        isOpen={!!editingGuide}
        onClose={() => setEditingGuide(null)}
        size="full"
        showCloseButton={false}
        closeOnOverlayClick={false}
      >
        {editingGuide && (
          <GuideEditor
            guide={editingGuide}
            setGuide={setEditingGuide}
            categories={categories}
            onSave={handleSave}
            onCancel={() => setEditingGuide(null)}
          />
        )}
      </Modal>

      {/* ============ PREVIEW MODAL ============ */}
      <Modal
        isOpen={!!viewingGuide}
        onClose={() => setViewingGuide(null)}
        title="Xem trước bài viết"
        size="xl"
      >
        {viewingGuide && <GuidePreview guide={viewingGuide} category={catLabel(viewingGuide.category)} />}
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDialog
        isOpen={confirmDialog.open}
        onClose={() => setConfirmDialog({ open: false, target: null })}
        onConfirm={handleDelete}
        title="Xóa bài viết"
        message={`Bạn có chắc muốn xóa "${confirmDialog.target?.title}"? Hành động này không thể hoàn tác.`}
        confirmText="Xóa"
      />
    </motion.div>
  );
}

// ============ EDITOR COMPONENT ============
function GuideEditor({ guide, setGuide, categories, onSave, onCancel }) {
  const dispatch = useDispatch();
  const update = (patch) => setGuide((g) => ({ ...g, ...patch }));
  const updateSection = (idx, patch) => {
    const sections = [...guide.sections];
    sections[idx] = { ...sections[idx], ...patch };
    update({ sections });
  };
  const addSection = () =>
    update({ sections: [...guide.sections, { heading: '', body: '' }] });
  const removeSection = (idx) =>
    update({ sections: guide.sections.filter((_, i) => i !== idx) });
  const moveSection = (idx, dir) => {
    const next = idx + dir;
    if (next < 0 || next >= guide.sections.length) return;
    const sections = [...guide.sections];
    [sections[idx], sections[next]] = [sections[next], sections[idx]];
    update({ sections });
  };

  const addTag = () => {
    const t = (guide.tagsInput || '').trim();
    if (!t) return;
    if (guide.tags.includes(t)) {
      dispatch(showToast({ type: 'warning', message: 'Tag đã tồn tại' }));
      return;
    }
    update({ tags: [...guide.tags, t], tagsInput: '' });
  };
  const removeTag = (t) => update({ tags: guide.tags.filter((x) => x !== t) });

  return (
    <div className="-m-6 max-h-[90vh] flex flex-col">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="p-2 hover:bg-gray-100 rounded-lg"
            title="Quay lại"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {guide.id ? 'Chỉnh sửa bài viết' : 'Viết bài viết mới'}
            </h2>
            <p className="text-xs text-gray-500">
              {guide.id ? `ID: ${guide.id}` : 'Bài viết sẽ được lưu vào localStorage'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={onCancel} variant="ghost">
            Hủy
          </Button>
          <Button onClick={onSave} className="bg-[#0A68FF]">
            <Save size={18} /> Lưu bài viết
          </Button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Tiêu đề <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={guide.title}
              onChange={(e) => update({ title: e.target.value })}
              placeholder="VD: Kinh nghiệm du lịch Đà Lạt 3N2Đ tự túc"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20 text-lg font-semibold"
            />
          </div>

          {/* Slug (auto-generated từ tiêu đề, chỉ hiển thị khi sửa bài) */}
          {guide.publicId && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Liên kết
            </label>
            <div className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-sm text-gray-700">
              <span className="text-gray-500">/travel-guide/</span>
              <span className="font-mono truncate">
                {(guide.slug || `${slugify(guide.title) || '...'}-${autoSlugSuffix(guide)}`)}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Liên kết được tạo tự động từ tiêu đề + số ngẫu nhiên.
            </p>
          </div>
          )}

          {/* Excerpt */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Mô tả ngắn
            </label>
            <textarea
              value={guide.excerpt}
              onChange={(e) => update({ excerpt: e.target.value })}
              rows={2}
              placeholder="Tóm tắt nội dung bài viết (1-2 câu)"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20 resize-none"
            />
          </div>

          {/* Sections */}
          <div className="border-t pt-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ListOrdered size={18} className="text-gray-700" />
                <h3 className="font-bold text-gray-900">Nội dung bài viết</h3>
                <span className="text-xs text-gray-500">({guide.sections.length} mục)</span>
              </div>
              <Button onClick={addSection} size="sm" className="bg-[#0A68FF]">
                <Plus size={14} /> Thêm mục
              </Button>
            </div>

            <div className="space-y-3">
              {guide.sections.map((sec, idx) => (
                <div
                  key={idx}
                  className="border border-gray-200 rounded-xl p-4 bg-gray-50/50 hover:bg-white transition-colors"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xs font-mono font-bold text-gray-400 w-8">
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 hover:bg-gray-200 rounded disabled:opacity-30"
                      >
                        <ChevronUp size={14} />
                      </button>
                      <button
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === guide.sections.length - 1}
                        className="p-1 hover:bg-gray-200 rounded disabled:opacity-30"
                      >
                        <ChevronDown size={14} />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={sec.heading}
                      onChange={(e) => updateSection(idx, { heading: e.target.value })}
                      placeholder="Tiêu đề mục (VD: 1. Thời điểm lý tưởng)"
                      className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20 font-semibold bg-white"
                    />
                    <button
                      onClick={() => removeSection(idx)}
                      disabled={guide.sections.length === 1}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <textarea
                    value={sec.body}
                    onChange={(e) => updateSection(idx, { body: e.target.value })}
                    rows={4}
                    placeholder="Nội dung chi tiết..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20 resize-none bg-white text-sm leading-relaxed"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Status & Featured */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-gray-900 text-sm">Xuất bản</h4>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Trạng thái</label>
              <select
                value={guide.status || 'published'}
                onChange={(e) => update({ status: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center justify-between p-2.5 bg-white rounded-lg cursor-pointer">
              <span className="text-sm font-medium text-gray-700">Bài viết nổi bật</span>
              <input
                type="checkbox"
                checked={!!guide.featured}
                onChange={(e) => update({ featured: e.target.checked })}
                className="w-4 h-4 accent-[#FF6B35]"
              />
            </label>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Ngày đăng</label>
              <input
                type="date"
                value={guide.publishedAt}
                onChange={(e) => update({ publishedAt: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Thời gian đọc (phút)</label>
              <input
                type="number"
                min="1"
                value={guide.readTime}
                onChange={(e) => update({ readTime: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
              />
            </div>
          </div>

          {/* Category */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-gray-900 text-sm">Phân loại</h4>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Chủ đề</label>
              <select
                value={guide.category || ''}
                onChange={(e) => update({ category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
              >
                {categories
                  .filter((c) => c.code !== 'all')
                  .map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.icon} {c.label}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Tag</label>
              <div className="flex gap-1.5 mb-2 flex-wrap">
                {guide.tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-xs"
                  >
                    #{t}
                    <button onClick={() => removeTag(t)} className="hover:text-red-500">
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={guide.tagsInput || ''}
                  onChange={(e) => update({ tagsInput: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  placeholder="Nhập tag + Enter"
                  className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                />
                <button
                  onClick={addTag}
                  className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 rounded-lg text-sm"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Hero Image */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
              <ImageIcon size={14} /> Ảnh đại diện
            </h4>
            <ImageUpload
              value={guide.heroImage ? [guide.heroImage] : []}
              onChange={(urls) => update({ heroImage: urls[0] || '' })}
              subDir="guides"
              maxCount={1}
              multiple={false}
              accept="image/*"
            />
          </div>

          {/* Gallery */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-gray-900 text-sm">Thư viện ảnh</h4>
            <MultipleImageUpload
              value={guide.gallery || []}
              onChange={(urls) => update({ gallery: urls })}
              subDir="guides"
              maxCount={10}
            />
          </div>

          {/* Author */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <h4 className="font-semibold text-gray-900 text-sm">Tác giả</h4>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Tên</label>
              <input
                type="text"
                value={guide.author?.name || ''}
                onChange={(e) => update({ author: { ...guide.author, name: e.target.value } })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-2">Avatar</label>
              <AvatarUpload
                value={guide.author?.avatar ? [guide.author.avatar] : []}
                onChange={(urls) =>
                  update({ author: { ...guide.author, avatar: urls[0] || '' } })
                }
                subDir="avatars"
                size="w-20 h-20"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============ PREVIEW COMPONENT ============
function GuidePreview({ guide, category }) {
  return (
    <div className="space-y-4">
      <div className="aspect-video rounded-xl overflow-hidden bg-gray-100">
        <img
          src={guide.heroImage}
          alt={guide.title}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL;
          }}
        />
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${category?.color || 'bg-gray-100 text-gray-700'}`}>
          {category?.icon} {category?.label}
        </span>
        <StatusBadge status={guide.status || 'published'} />
        {guide.featured && (
          <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-medium">
            ⭐ Nổi bật
          </span>
        )}
        <span className="text-gray-500 ml-auto">{guide.readTime} phút đọc</span>
      </div>
      <h1 className="text-2xl font-bold text-gray-900">{guide.title}</h1>
      <p className="text-gray-600">{guide.excerpt}</p>
      <div className="border-t pt-4 space-y-4">
        {guide.sections.map((sec, idx) => (
          <div key={idx}>
            <h3 className="font-bold text-gray-900 mb-2">{sec.heading}</h3>
            <p className="text-gray-700 leading-relaxed whitespace-pre-line text-sm">
              {sec.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
