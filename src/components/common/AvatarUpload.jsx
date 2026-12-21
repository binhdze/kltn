import { useRef, useState } from 'react';
import { Camera, X, Loader2 } from 'lucide-react';
import { useImageUpload } from '../../hooks/useImageUpload';

/**
 * <AvatarUpload /> — dùng cho avatar user/partner/admin.
 * Hiển thị preview tròn với nút upload ở giữa; click để đổi ảnh.
 *
 * Props:
 *   - value:      string | string[]   URL ảnh hiện tại
 *   - onChange:   (urls: string[]) => void   khi upload xong / xóa
 *   - subDir:     thư mục Cloudinary (default 'avatars')
 *   - size:       Tailwind size class (default 'w-24 h-24')
 *   - disabled:   khóa input
 */
export default function AvatarUpload({
  value,
  onChange,
  subDir = 'avatars',
  size = 'w-24 h-24',
  disabled = false,
  uploadFile,
  removable = true,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const { upload } = useImageUpload();

  const url = Array.isArray(value) ? value[0] : value;

  const pick = () => {
    if (!disabled && !uploading) inputRef.current?.click();
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const uploaded = await (uploadFile ? uploadFile(file) : upload(file, subDir));
      if (uploaded) {
        onChange?.([uploaded]);
      } else {
        setError('Tải ảnh thất bại');
      }
    } catch (exception) {
      setError(exception?.message || 'Tải ảnh thất bại');
    } finally {
      setUploading(false);
    }
  };

  const remove = (e) => {
    e.stopPropagation();
    if (disabled) return;
    onChange?.([]);
  };

  return (
    <div className="inline-flex flex-col items-start gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        disabled={disabled || uploading}
        className="hidden"
        aria-hidden
      />
      <div className="relative group shrink-0">
        <button
          type="button"
          onClick={pick}
          disabled={disabled || uploading}
          className={`relative ${size} rounded-full overflow-hidden border-2 border-gray-200 bg-gray-100 grid place-items-center focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/40 disabled:opacity-60 transition-colors hover:border-[#0A68FF]`}
          title="Đổi ảnh đại diện"
          aria-label="Đổi ảnh đại diện"
        >
          {url ? (
            <img src={url} alt="avatar" className="w-full h-full object-cover" />
          ) : (
            <Camera size={24} className="text-gray-400" />
          )}
          {uploading && (
            <div className="absolute inset-0 bg-black/40 grid place-items-center">
              <Loader2 size={20} className="text-white animate-spin" />
            </div>
          )}
        </button>
        {url && removable && !disabled && !uploading && (
          <button
            type="button"
            onClick={remove}
            className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 text-white grid place-items-center shadow-md"
            title="Xóa ảnh"
          >
            <X size={12} />
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={pick}
        disabled={disabled || uploading}
        className="text-xs font-medium text-[#0A68FF] hover:underline disabled:opacity-50"
      >
        {uploading ? 'Đang tải...' : url ? 'Đổi ảnh' : 'Chọn ảnh'}
      </button>
      {error && (
        <p className="text-xs text-red-500 font-medium" role="alert">{error}</p>
      )}
    </div>
  );
}