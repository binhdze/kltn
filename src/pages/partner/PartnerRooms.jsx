import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, Edit2, Trash2, BedDouble, Upload, X, Loader2, AlertCircle, CalendarDays } from 'lucide-react';
import RoomCalendar from './RoomCalendar';
import { PageHeader, Button, Modal, ConfirmDialog } from '../../components/common';
import { partnerService } from '../../services/partnerService';
import { showToast } from '../../store/slices/toastSlice';
import { useImageUpload } from '../../hooks/useImageUpload';

const EMPTY_ROOM = {
  roomType: '',
  bedType: '',
  beds: 1,
  maxGuests: 2,
  price: '',
  available: 0,
  sizeM2: '',
  amenities: [],
  images: [],
};

const formatCurrency = (v) => new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
}).format(v || 0);

export default function PartnerRooms() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { id: servicePublicId } = useParams();

  const [service, setService] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [calendarRoom, setCalendarRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [formData, setFormData] = useState(EMPTY_ROOM);
  const [submitting, setSubmitting] = useState(false);
  const [previews, setPreviews] = useState([]);
  const fileInputRef = useRef(null);

  const { upload, uploading, error: uploadError, clearError } = useImageUpload();

  useEffect(() => {
    if (!servicePublicId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        // 1. Lấy thông tin service (cũng kiểm tra ownership + type=hotel)
        const svcRes = await partnerService.getService(servicePublicId);
        if (cancelled) return;
        // Backend trả raw DTO (không wrap {success, data}) → check publicId thay vì success.
        // Nếu response có field publicId/public_id → coi như OK.
        const svcData = svcRes?.data || svcRes;
        const hasService = svcData?.publicId || svcData?.public_id || svcRes?.publicId || svcRes?.public_id;
        if (!hasService) {
          dispatch(showToast({ type: 'error', message: svcRes?.error || svcRes?.message || 'Không tải được dịch vụ' }));
          navigate('/partner/services');
          return;
        }
        setService(svcData);

        // 2. Lấy rooms  BE HotelRoomService đã hỗ trợ cả publicId lẫn numeric id.
        const roomsRes = await partnerService.listRooms(servicePublicId);
        if (cancelled) return;
        const roomsData = roomsRes?.data || roomsRes;
        if (Array.isArray(roomsData)) {
          setRooms(roomsData);
        } else if (roomsRes?.success && Array.isArray(roomsRes.data)) {
          setRooms(roomsRes.data);
        }
      } catch (e) {
        dispatch(showToast({ type: 'error', message: 'Lỗi tải dữ liệu: ' + e.message }));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [servicePublicId, dispatch, navigate]);

  const refreshRooms = async () => {
    const roomsRes = await partnerService.listRooms(servicePublicId);
    const roomsData = roomsRes?.data || roomsRes;
    if (Array.isArray(roomsData)) setRooms(roomsData);
    else if (roomsRes?.success && Array.isArray(roomsRes.data)) setRooms(roomsRes.data);
  };

  const openCreate = () => {
    setEditingRoom(null);
    setFormData(EMPTY_ROOM);
    setPreviews([]);
    clearError();
    setShowForm(true);
  };

  const openEdit = (room) => {
    setEditingRoom(room);
    setFormData({
      roomType: room.roomType || '',
      bedType: room.bedType || '',
      beds: room.beds ?? 1,
      maxGuests: room.maxGuests ?? 2,
      price: room.price ?? '',
      available: room.available ?? 0,
      sizeM2: room.sizeM2 ?? '',
      amenities: Array.isArray(room.amenities) ? room.amenities : [],
      images: Array.isArray(room.images) ? room.images : [],
    });
    setPreviews(
      (Array.isArray(room.images) ? room.images : []).map((url) => ({ previewUrl: url, isLocal: false })),
    );
    clearError();
    setShowForm(true);
  };

  const handleFileSelect = async (e) => {
    clearError();
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    e.target.value = '';
    for (const file of files) {
      const localUrl = URL.createObjectURL(file);
      const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setPreviews((prev) => [...prev, { previewUrl: localUrl, isLocal: true, tempId }]);
      const url = await upload(file, 'rooms');
      if (!url) {
        setPreviews((prev) => prev.filter((p) => p.tempId !== tempId));
        URL.revokeObjectURL(localUrl);
        dispatch(showToast({ type: 'error', message: uploadError || 'Upload thất bại' }));
        continue;
      }
      setPreviews((prev) => prev.map((p) =>
        p.tempId === tempId ? { previewUrl: url, isLocal: false } : p));
      URL.revokeObjectURL(localUrl);
      setFormData((prev) => ({ ...prev, images: [...(prev.images || []), url] }));
    }
  };

  const removeImage = (idx) => {
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
    setFormData((prev) => ({ ...prev, images: (prev.images || []).filter((_, i) => i !== idx) }));
  };

  const setCsvField = (key, text) => {
    const arr = text.split(',').map((s) => s.trim()).filter(Boolean);
    setFormData((prev) => ({ ...prev, [key]: arr }));
  };

  const handleSubmit = async () => {
    if (!formData.roomType.trim()) {
      dispatch(showToast({ type: 'error', message: 'Vui lòng nhập loại phòng' }));
      return;
    }
    if (!formData.price || Number(formData.price) <= 0) {
      dispatch(showToast({ type: 'error', message: 'Giá phòng phải > 0' }));
      return;
    }
    if (!servicePublicId && !editingRoom) {
      dispatch(showToast({ type: 'error', message: 'Không xác định được serviceId' }));
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        roomType: formData.roomType.trim(),
        bedType: formData.bedType.trim() || null,
        beds: Number(formData.beds) || 1,
        maxGuests: Number(formData.maxGuests) || 2,
        price: Number(formData.price),
        available: Number(formData.available) || 0,
        sizeM2: formData.sizeM2 ? Number(formData.sizeM2) : null,
        amenities: formData.amenities,
        images: formData.images,
      };
      const res = editingRoom
        ? await partnerService.updateRoom(servicePublicId, editingRoom.id, payload)
        : await partnerService.createRoom(servicePublicId, payload);
      // Backend trả raw DTO (có id) khi thành công → check presence of `id` thay vì success.
      const resData = res?.data || res;
      const hasRoom = resData?.id || res?.id;
      if (!hasRoom) {
        dispatch(showToast({ type: 'error', message: res?.error || res?.message || 'Lưu thất bại' }));
        return;
      }
      dispatch(showToast({ type: 'success', message: editingRoom ? 'Đã cập nhật phòng' : 'Đã thêm phòng' }));
      setShowForm(false);
      await refreshRooms();
    } catch (e) {
      const msg = e?.normalized?.message || e?.response?.data?.message || e?.message || 'Không rõ';
      dispatch(showToast({ type: 'error', message: 'Lỗi: ' + msg }));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    if (!servicePublicId) {
      dispatch(showToast({ type: 'error', message: 'Không xác định được dịch vụ' }));
      setConfirmDelete(null);
      return;
    }
    if (!confirmDelete.id) {
      dispatch(showToast({ type: 'error', message: 'Thiếu ID phòng' }));
      setConfirmDelete(null);
      return;
    }
    try {
      const res = await partnerService.deleteRoom(servicePublicId, confirmDelete.id);
      const resData = res?.data || res;
      const hasRoom = resData?.id !== undefined || res?.success === true;
      if (!hasRoom) {
        dispatch(showToast({ type: 'error', message: res?.error || res?.message || 'Xóa thất bại' }));
        return;
      }
      setRooms((prev) => prev.filter((r) => r.id !== confirmDelete.id));
      dispatch(showToast({ type: 'success', message: 'Đã xóa phòng' }));
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi: ' + (e?.message || 'Không rõ') }));
    } finally {
      setConfirmDelete(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-[#FF6436]" size={32} />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/partner/services')}
          className="p-2 hover:bg-[var(--color-neutral-100)] rounded-lg"
        >
          <ArrowLeft size={20} />
        </button>
        <PageHeader
          title={`Quản lý phòng  ${service?.name || ''}`}
          subtitle={`${rooms.length} phòng`}
          actions={
            <Button onClick={openCreate} className="bg-[#FF6436] hover:bg-[var(--color-accent-500)]">
              <Plus size={18} /> Thêm phòng
            </Button>
          }
        />
      </div>

      {calendarRoom && <RoomCalendar key={calendarRoom.id} room={calendarRoom} onClose={() => setCalendarRoom(null)} />}
      {rooms.length === 0 ? (
        <div className="bg-white rounded-lg p-12 text-center border border-gray-100">
          <p className="text-[var(--color-text-tertiary)] mb-4">Chưa có phòng nào cho khách sạn này.</p>
          <Button onClick={openCreate} className="bg-[#FF6436] hover:bg-[var(--color-accent-500)]">
            <Plus size={18} /> Thêm phòng đầu tiên
          </Button>
        </div>
      ) : (
        <div className="vt-card !p-0 overflow-hidden">
          <table className="w-full">
            <thead className="bg-[var(--color-neutral-50)]">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-[var(--color-text-secondary)]">Phòng</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-[var(--color-text-secondary)]">Loại giường</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-[var(--color-text-secondary)]">Sức chứa</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-[var(--color-text-secondary)]">Giá</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-[var(--color-text-secondary)]">Còn trống</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-[var(--color-text-secondary)]">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rooms.map((room) => (
                <tr key={room.id} className="hover:bg-[var(--color-neutral-50)]">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {room.images?.[0] ? (
                        <img src={room.images[0]} alt="" className="w-14 h-14 rounded-lg object-cover" />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-[var(--color-neutral-100)] flex items-center justify-center text-[var(--color-text-disabled)]">
                          <BedDouble size={20} />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-[var(--color-text-primary)]">{room.roomType}</p>
                        <p className="text-xs text-[var(--color-text-tertiary)]">
                          {room.beds} giường {room.sizeM2 ? `· ${room.sizeM2}m²` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center text-sm text-[var(--color-text-secondary)]">
                    {room.bedType || ''}
                  </td>
                  <td className="px-6 py-4 text-center text-sm text-[var(--color-text-secondary)]">
                    {room.maxGuests} khách
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-[#FF6436]">
                    {formatCurrency(room.price)}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                      room.available > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {room.available > 0 ? `${room.available} phòng` : 'Hết phòng'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setCalendarRoom(room)}
                        className="rounded-lg p-2 text-blue-700 hover:bg-blue-100"
                        aria-label={'Lịch phòng ' + room.roomType} title="Lịch tồn phòng và giá">
                        <CalendarDays size={18} />
                      </button>
                      <button
                        onClick={() => openEdit(room)}
                        className="p-2 hover:bg-blue-100 rounded-lg text-blue-600"
                        title="Sửa"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => setConfirmDelete(room)}
                        className="p-2 hover:bg-red-100 rounded-lg text-red-600"
                        title="Xóa"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal thêm/sửa phòng */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={editingRoom ? 'Sửa phòng' : 'Thêm phòng mới'}
        size="lg"
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Loại phòng *</label>
              <input
                type="text"
                value={formData.roomType}
                onChange={(e) => setFormData({ ...formData, roomType: e.target.value })}
                placeholder="Standard, Deluxe, Suite..."
                className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Loại giường</label>
              <input
                type="text"
                value={formData.bedType}
                onChange={(e) => setFormData({ ...formData, bedType: e.target.value })}
                placeholder="King, Queen, Twin..."
                className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
              />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Số giường</label>
              <input
                type="number"
                min="1"
                value={formData.beds}
                onChange={(e) => setFormData({ ...formData, beds: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Sức chứa</label>
              <input
                type="number"
                min="1"
                value={formData.maxGuests}
                onChange={(e) => setFormData({ ...formData, maxGuests: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Diện tích (m²)</label>
              <input
                type="number"
                value={formData.sizeM2}
                onChange={(e) => setFormData({ ...formData, sizeM2: e.target.value })}
                placeholder="32"
                className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Còn trống</label>
              <input
                type="number"
                min="0"
                value={formData.available}
                onChange={(e) => setFormData({ ...formData, available: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Giá (VND) *</label>
            <input
              type="number"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              placeholder="1200000"
              className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              Tiện ích (phân cách dấu phẩy)
            </label>
            <input
              type="text"
              value={formData.amenities.join(', ')}
              onChange={(e) => setCsvField('amenities', e.target.value)}
              placeholder="TV, AC, Wifi, Minibar"
              className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Hình ảnh phòng</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              id="room-image-upload"
            />
            <label
              htmlFor="room-image-upload"
              className="flex flex-col items-center gap-2 py-3 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:bg-[var(--color-neutral-50)]"
            >
              {uploading ? (
                <Loader2 className="animate-spin text-[#FF6436]" size={24} />
              ) : (
                <Upload className="text-[var(--color-text-disabled)]" size={24} />
              )}
              <span className="text-xs text-[var(--color-text-secondary)]">
                {uploading ? 'Đang upload…' : 'Nhấp để chọn ảnh'}
              </span>
            </label>
            {uploadError && (
              <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> {uploadError}
              </p>
            )}
            {previews.length > 0 && (
              <div className="grid grid-cols-4 gap-2 mt-3">
                {previews.map((p, idx) => (
                  <div key={p.previewUrl} className="relative group">
                    <img
                      src={p.previewUrl}
                      alt=""
                      className="w-full h-20 object-cover rounded-lg border"
                    />
                    {p.isLocal && (
                      <div className="absolute inset-0 bg-black/40 rounded-lg flex items-center justify-center text-xs text-white">
                        …
                      </div>
                    )}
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
        </div>
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100">
          <Button onClick={() => setShowForm(false)} className="bg-[var(--color-neutral-100)] text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-200)]">
            Hủy
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || uploading}
            className="bg-[#FF6436] hover:bg-[var(--color-accent-500)] disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="animate-spin mr-2" size={16} />
                Đang lưu...
              </>
            ) : editingRoom ? 'Cập nhật' : 'Tạo phòng'}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Xóa phòng"
        message={`Bạn có chắc muốn xóa phòng "${confirmDelete?.roomType}"?`}
        variant="danger"
        confirmText="Xóa"
      />
    </motion.div>
  );
}
