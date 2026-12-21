import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { PageHeader, Button } from '../../components/common';
import { partnerService } from '../../services/api';
import { mockHotels, mockTours } from '../../services/mockData';
import { showToast } from '../../store/slices/toastSlice';

export default function PartnerServiceForm() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { id } = useParams();
  const currentUser = useSelector((s) => s.auth.user);
  const isEdit = Boolean(id);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: 'hotel',
    price: '',
    location: '',
    description: '',
    images: [],
    capacity: '',
    amenities: '',
  });

  useEffect(() => {
    if (!isEdit) return;
    // Find service in mocks
    const allServices = [...mockHotels, ...mockTours];
    const found = allServices.find((s) => s.id === id);
    if (found) {
      setFormData({
        name: found.name || '',
        type: found.type || 'hotel',
        price: found.price || '',
        location: found.location || '',
        description: found.description || '',
        images: found.images || [],
        capacity: found.capacity || '',
        amenities: (found.amenities || []).join(', '),
      });
    }
  }, [id, isEdit]);

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setFormData((prev) => ({
          ...prev,
          images: [...prev.images, ev.target.result],
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (idx) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        price: Number(formData.price),
        capacity: Number(formData.capacity) || undefined,
        amenities: formData.amenities.split(',').map((a) => a.trim()).filter(Boolean),
        partnerId: currentUser?.id || 'partner-1',
      };

      if (isEdit) {
        await partnerService.updateService(id, payload);
        dispatch(showToast({ type: 'success', message: 'Đã cập nhật dịch vụ' }));
      } else {
        await partnerService.createService(payload);
        dispatch(showToast({ type: 'success', message: 'Đã tạo dịch vụ mới' }));
      }
      navigate('/partner/services');
    } catch {
      dispatch(showToast({ type: 'error', message: 'Thao tác thất bại' }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title={isEdit ? 'Chỉnh sửa dịch vụ' : 'Thêm dịch vụ mới'}
        subtitle={isEdit ? `Đang sửa dịch vụ #${id}` : 'Tạo dịch vụ lưu trú hoặc tour du lịch'}
      />

      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-6 shadow-sm space-y-6 max-w-2xl">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Loại dịch vụ</label>
          <div className="flex gap-4">
            {[
              { key: 'hotel', label: 'Khách sạn' },
              { key: 'tour', label: 'Tour' },
              { key: 'combo', label: 'Combo' },
            ].map((t) => (
              <label key={t.key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value={t.key}
                  checked={formData.type === t.key}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-4 h-4 accent-[#FF6436]"
                />
                <span>{t.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Tên dịch vụ *</label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="VD: Vinpearl Resort & Spa Nha Trang"
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Giá (VND) *</label>
            <input
              type="number"
              required
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              placeholder="VD: 1500000"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Sức chứa</label>
            <input
              type="number"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
              placeholder="VD: 4 người"
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Địa điểm *</label>
          <input
            type="text"
            required
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            placeholder="VD: Nha Trang, Khánh Hòa"
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Mô tả</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Mô tả chi tiết về dịch vụ..."
            rows={4}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Tiện ích (phân cách dấu phẩy)</label>
          <input
            type="text"
            value={formData.amenities}
            onChange={(e) => setFormData({ ...formData, amenities: e.target.value })}
            placeholder="Wifi, Bể bơi, Bãi đỗ xe"
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Hình ảnh</label>
          <div className="border-2 border-dashed border-gray-200 rounded-xl p-4">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="hidden"
              id="image-upload"
            />
            <label
              htmlFor="image-upload"
              className="flex flex-col items-center gap-2 py-4 cursor-pointer hover:bg-gray-50 rounded-xl"
            >
              <Upload className="text-gray-400" size={32} />
              <span className="text-sm text-gray-600">Nhấp để chọn hình ảnh (có thể chọn nhiều)</span>
            </label>
          </div>
          {formData.images.length > 0 && (
            <div className="grid grid-cols-4 gap-2 mt-3">
              {formData.images.map((img, idx) => (
                <div key={idx} className="relative group">
                  <img src={img} alt="" className="w-full h-20 object-cover rounded-lg" />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-4 border-t border-gray-100">
          <Button
            type="button"
            onClick={() => navigate('/partner/services')}
            className="bg-gray-100 text-gray-700 hover:bg-gray-200"
          >
            Hủy
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#FF6436] hover:bg-[#E85A2A]"
          >
            {isSubmitting ? 'Đang lưu...' : isEdit ? 'Cập nhật' : 'Tạo dịch vụ'}
          </Button>
        </div>
      </form>
    </motion.div>
  );
}