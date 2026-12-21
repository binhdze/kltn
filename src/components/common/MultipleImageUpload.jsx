import { useRef, useState, useEffect } from 'react';
import { X, Plus, AlertCircle, Loader2, Star, GripVertical } from 'lucide-react';
import { useImageUpload, IMAGE_RULES } from '../../hooks/useImageUpload';
import { useDispatch } from 'react-redux';
import { showToast } from '../../store/slices/toastSlice';

/**
 * <MultipleImageUpload />
 *
 * Component upload nhiều ảnh (gallery tour, multi-image room…).
 *
 * Props:
 *   - value: string[]    — danh sách URL Cloudinary hiện tại
 *   - onChange: (urls: string[]) => void
 *   - subDir: Cloudinary folder
 *   - maxCount: tối đa ảnh (default 10)
 *   - primaryIndex: index ảnh chính (thumbnail). Nếu set, hiển thị badge "Ảnh chính"
 *   - onPrimaryChange: (index) => void
 *   - disabled: disable interaction
 */
export default function MultipleImageUpload({
  value = [],
  onChange,
  subDir = 'services',
  maxCount = 10,
  primaryIndex = 0,
  onPrimaryChange,
  disabled = false,
  className = '',
}) {
  const dispatch = useDispatch();
  const inputRef = useRef(null);
  const previewUrlsRef = useRef([]);
  const { upload, uploading, error, validate, createPreviewUrl } = useImageUpload();

  // Lưu local preview cho từng file đang upload
  const [pendingPreviews, setPendingPreviews] = useState([]); // [{ preview, name }]
  const [localError, setLocalError] = useState(null);

  // Cleanup previews on unmount
  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrlsRef.current = [];
    };
  }, []);

  const handlePick = () => {
    if (disabled || uploading) return;
    inputRef.current?.click();
  };

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = maxCount - value.length - pendingPreviews.length;
    if (remaining <= 0) {
      dispatch(showToast({ type: 'warning', message: `Tối đa ${maxCount} ảnh.` }));
      return;
    }
    const valid = files.slice(0, remaining).filter((f) => {
      const check = validate(f);
      if (!check.ok) {
        dispatch(showToast({ type: 'error', message: `${f.name}: ${check.error}` }));
        return false;
      }
      return true;
    });
    if (valid.length === 0) return;

    // Tạo preview ngay
    const newPreviews = valid.map((f) => {
      const url = createPreviewUrl(f);
      previewUrlsRef.current.push(url);
      return { preview: url, name: f.name };
    });
    setPendingPreviews((p) => [...p, ...newPreviews]);

    // Upload tuần tự để có URL chính thức
    const uploadedUrls = [];
    for (let i = 0; i < valid.length; i++) {
      const file = valid[i];
      const url = await upload(file, subDir);
      if (url) {
        uploadedUrls.push(url);
      } else {
        // Fail  → remove preview tương ứng
        setPendingPreviews((p) => p.filter((_, idx) => idx !== i));
      }
    }
    if (uploadedUrls.length > 0) {
      onChange?.([...value, ...uploadedUrls]);
      dispatch(showToast({ type: 'success', message: `Đã upload ${uploadedUrls.length} ảnh.` }));
    }
    setPendingPreviews([]);
  };

  const handleRemove = (idx) => {
    if (disabled || uploading) return;
    const next = value.filter((_, i) => i !== idx);
    onChange?.(next);
    // Điều ch0nh primaryIndex nếu cần
    if (primaryIndex === idx && next.length > 0) {
      onPrimaryChange?.(0);
    } else if (primaryIndex > idx) {
      onPrimaryChange?.(primaryIndex - 1);
    }
  };

  const handleMakePrimary = (idx, e) => {
    e?.stopPropagation();
    if (disabled) return;
    onPrimaryChange?.(idx);
  };

  const canAddMore = value.length + pendingPreviews.length < maxCount;

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {/* Grid: ảnh đã upload + pending preview + ô thêm */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {/* Ảnh đã upload */}
        {value.map((url, idx) => (
          <div
            key={`existing-${idx}`}
            className="relative group aspect-square rounded-xl overflow-hidden border border-gray-200 bg-gray-50"
          >
            <img
              src={url}
              alt={`ảnh ${idx + 1}`}
              className="w-full h-full object-cover"
            />

            {/* Badge ảnh chính */}
            {idx === primaryIndex && (
              <span className="absolute top-1 left-1 px-2 py-0.5 bg-yellow-400 text-yellow-900 text-xs font-medium rounded-full inline-flex items-center gap-1">
                <Star size={10} /> Ảnh chính
              </span>
            )}

            {/* Hover actions */}
            {!disabled && (
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                {idx !== primaryIndex && (
                  <button
                    type="button"
                    onClick={(e) => handleMakePrimary(idx, e)}
                    title="Đặt làm ảnh chính"
                    className="px-2 py-1 bg-yellow-400 text-yellow-900 text-xs rounded-lg inline-flex items-center gap-1"
                  >
                    <Star size={12} /> Đặt chính
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  title="Xóa ảnh"
                  className="px-2 py-1 bg-red-500 text-white text-xs rounded-lg inline-flex items-center gap-1"
                >
                  <X size={12} /> Xóa
                </button>
              </div>
            )}
          </div>
        ))}

        {/* Pending preview */}
        {pendingPreviews.map((p, idx) => (
          <div
            key={`pending-${idx}-${p.preview}`}
            className="relative aspect-square rounded-xl overflow-hidden border border-blue-300 bg-blue-50"
          >
            <img
              src={p.preview}
              alt="đang tải"
              className="w-full h-full object-cover opacity-70"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-sm">
              <Loader2 size={24} className="animate-spin text-blue-600" />
            </div>
          </div>
        ))}

        {/* — thêm ảnh */}
        {canAddMore && !disabled && (
          <button
            type="button"
            onClick={handlePick}
            disabled={uploading}
            className="aspect-square rounded-xl border-2 border-dashed border-gray-300 hover:border-[var(--color-brand)] hover:bg-blue-50/30 transition-all flex flex-col items-center justify-center text-gray-500 gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <Loader2 size={24} className="animate-spin" />
            ) : (
              <>
                <Plus size={24} />
                <span className="text-xs">Thêm ảnh</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Counter */}
      <p className="text-xs text-gray-500">
        Đã có {value.length}/{maxCount} ảnh
        {pendingPreviews.length > 0 && ` (đang tải ${pendingPreviews.length})`}
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        multiple
        onChange={handleFiles}
        disabled={disabled || uploading}
        className="hidden"
      />

      {/* Validation hint */}
      <p className="text-xs text-gray-400">
        Chấp nhận: {IMAGE_RULES.allowedTypesLabel} · tối đa {IMAGE_RULES.maxSizeLabel}/ảnh
      </p>

      {(localError || error) && (
        <p className="text-xs text-red-600 inline-flex items-center gap-1">
          <AlertCircle size={12} />
          {localError || error}
        </p>
      )}
    </div>
  );
}
