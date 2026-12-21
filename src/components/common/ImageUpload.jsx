import { useState, useRef } from 'react';
import { Upload, X, ImageIcon, Loader2, Plus } from 'lucide-react';
import { useImageUpload } from '../../hooks/useImageUpload';

/**
 * ImageUpload - input chọn ảnh với preview.
 * Hỗ trợ: single/multiple, xem trước local, xóa, upload từ Cloudinary (khi truyền `subDir`).
 *
 * Props:
 *  - value: string | string[]   URL ảnh hiện tại (controlled)
 *  - onChange(urls): callback khi danh sách URL thay đổi
 *  - onUpload(file): async trả về URL - nếu không truyền subDir
 *  - subDir: thư mục Cloudinary (vd 'services', 'guides', 'avatars'). Khi có sẽ tự gọi useImageUpload.
 *  - multiple: cho phép chọn nhiều
 *  - maxCount: giới hạn số ảnh
 *  - accept: mime types, mặc định image/*
 *  - disabled: khóa input
 */
export default function ImageUpload({
  value = [],
  onChange,
  onUpload,
  subDir,
  multiple = true,
  maxCount = 10,
  accept = 'image/*',
  disabled = false,
  className = '',
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const { upload: doUpload } = useImageUpload();

  const list = Array.isArray(value) ? value : value ? [value] : [];

  const pickFiles = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    e.target.value = '';
    setError(null);

    const remaining = Math.max(0, maxCount - list.length);
    const accepted = files.slice(0, remaining);
    if (accepted.length === 0) {
      setError(`Tối đa ${maxCount} ảnh.`);
      return;
    }

    setUploading(true);
    try {
      const urls = [];
      for (const file of accepted) {
        if (subDir) {
          const url = await doUpload(file, subDir);
          if (url) urls.push(url);
        } else if (typeof onUpload === 'function') {
          const url = await onUpload(file);
          if (url) urls.push(url);
        } else {
          urls.push(URL.createObjectURL(file));
        }
      }
      const next = multiple ? [...list, ...urls] : urls.slice(0, 1);
      onChange?.(next);
    } catch (err) {
      setError(err?.message || 'Upload thất bại');
    } finally {
      setUploading(false);
    }
  };

  const removeAt = (idx) => {
    const next = list.filter((_, i) => i !== idx);
    onChange?.(next);
  };

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleFiles}
        disabled={disabled || uploading}
        className="hidden"
        aria-hidden
      />

      {list.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {list.map((url, idx) => (
            <div key={`${url}-${idx}`} className="relative group aspect-square rounded-lg overflow-hidden bg-[var(--color-neutral-100)] border border-[var(--color-border-subtle)]">
              <img src={url} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeAt(idx)}
                disabled={disabled}
                aria-label={`Xóa ảnh ${idx + 1}`}
                className="absolute top-1 right-1 w-7 h-7 rounded-full bg-black/60 hover:bg-[var(--color-danger)] text-white grid place-items-center transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
              >
                <X size={14} />
              </button>
              {idx === 0 && (
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[var(--color-brand)] text-white text-[10px] font-bold uppercase tracking-wider">
                  Ảnh chính
                </span>
              )}
            </div>
          ))}
          {list.length < maxCount && (
            <button
              type="button"
              onClick={pickFiles}
              disabled={disabled || uploading}
              className="aspect-square rounded-lg border-2 border-dashed border-[var(--color-border-default)] hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-50)] text-[var(--color-text-tertiary)] hover:text-[var(--color-brand)] flex flex-col items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {uploading ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
              <span className="text-xs font-semibold">{uploading ? 'Đang tải...' : 'Thêm ảnh'}</span>
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={pickFiles}
          disabled={disabled || uploading}
          className="w-full py-10 rounded-xl border-2 border-dashed border-[var(--color-border-default)] hover:border-[var(--color-brand)] hover:bg-[var(--color-brand-50)] text-[var(--color-text-tertiary)] hover:text-[var(--color-brand)] flex flex-col items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 size={32} className="animate-spin" />
              <span className="text-sm font-semibold">Đang tải lên...</span>
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-full bg-[var(--color-neutral-100)] grid place-items-center">
                <Upload size={22} />
              </div>
              <span className="text-sm font-semibold">Nhấn để chọn ảnh</span>
              <span className="text-xs">PNG, JPG, WEBP · tối đa {maxCount} ảnh</span>
            </>
          )}
        </button>
      )}

      {error && (
        <p className="mt-2 text-xs text-[var(--color-danger)] font-medium" role="alert">{error}</p>
      )}
    </div>
  );
}

/**
 * SafeImage - img có fallback khi URL lỗi (404, CORS, etc.)
 */
export function SafeImage({ src, alt = '', fallback, className = '', ...rest }) {
  const [errored, setErrored] = useState(false);
  const finalSrc = errored || !src ? null : src;

  if (!finalSrc) {
    return (
      <div className={`bg-[var(--color-neutral-100)] grid place-items-center text-[var(--color-text-tertiary)] ${className}`} {...rest}>
        {fallback || <ImageIcon size={24} />}
      </div>
    );
  }
  return <img src={finalSrc} alt={alt} className={className} onError={() => setErrored(true)} {...rest} />;
}
