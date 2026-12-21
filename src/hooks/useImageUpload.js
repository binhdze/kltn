import { useState, useRef, useCallback } from 'react';
import { uploadService } from '../services/api';

/**
 * Hook xử lý logic upload ảnh qua backend Spring Boot → Cloudinary (hoặc local).
 *
 * Flow:
 *   user chọn file → validate (type/size) → POST /files/upload/{subDir}
 *   → backend trả { url, publicId, originalName, size } → return URL cho caller lưu DB.
 *
 * Validation chạy phía client trước khi gọi API để tránh tốn request.
 */
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB (BE cũng giới hạn 10MB)

/**
 * Upload 1 file và trả về URL hoặc null. Mỗi lần gọi là 1 API call riêng.
 * @param {File}   file
 * @param {string} subDir   'services' | 'avatars' | ...
 * @returns {Promise<{url: string|null, publicId: string|null, error: string|null}>}
 */
async function uploadOnce(file, subDir) {
  if (!file) return { url: null, publicId: null, error: 'Chưa chọn file' };
  const type = (file.type || '').toLowerCase();
  if (!ALLOWED_TYPES.includes(type)) {
    return { url: null, publicId: null, error: 'Ảnh phải có định dạng JPG, PNG hoặc WEBP.' };
  }
  if (file.size > MAX_SIZE) {
    return { url: null, publicId: null, error: 'Dung lượng ảnh không được vượt quá 10MB.' };
  }
  const res = await uploadService.uploadServiceImage(file, subDir);
  if (res?.success && res.data?.url) {
    return { url: res.data.url, publicId: res.data.publicId || res.data.public_id || null, error: null };
  }
  if (res?.url) {
    return { url: res.url, publicId: res.publicId || res.public_id || null, error: null };
  }
  return {
    url: null,
    publicId: null,
    error: res?.error || res?.message || 'Upload thất bại — vui lòng thử lại.',
  };
}

export function useImageUpload() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const lastRequestRef = useRef(0);

  /**
   * Upload 1 file. Trả về URL Cloudinary/local (hoặc null nếu fail).
   * Set state `error` cho UI badge — dùng cho 1 file duy nhất.
   */
  const upload = useCallback(async (file, subDir = 'services') => {
    setError(null);
    if (!file) {
      setError('Chưa chọn file');
      return null;
    }
    // Debounce — chặn duplicate upload trong 500ms
    const now = Date.now();
    if (now - lastRequestRef.current < 500) return null;
    lastRequestRef.current = now;

    setUploading(true);
    try {
      const { url, error: err } = await uploadOnce(file, subDir);
      if (err) setError(err);
      return url;
    } catch (e) {
      const msg = 'Không thể tải ảnh lên. Vui lòng kiểm tra kết nối mạng và thử lại.';
      setError(msg);
      return null;
    } finally {
      setUploading(false);
    }
  }, []);

  /**
   * Upload nhiều file tuần tự. Trả về mảng URL (cùng thứ tự input).
   * KHÔNG set state `error` ở hook — caller tự quản lý per-file error qua callback.
   */
  const uploadMany = useCallback(async (files, subDir = 'services') => {
    if (!files || files.length === 0) return [];
    setUploading(true);
    setError(null);
    const urls = [];
    try {
      for (const f of files) {
        const { url, error: err } = await uploadOnce(f, subDir);
        if (url) urls.push(url);
        // last-error để UI có thể show tổng hợp nếu muốn
        if (err) setError(err);
      }
      return urls;
    } finally {
      setUploading(false);
    }
  }, []);

  /**
   * Validate file KHÔNG upload — chỉ kiểm tra trước khi user chọn.
   * Trả về { ok: boolean, error?: string }.
   */
  const validate = useCallback((file) => {
    if (!file) return { ok: false, error: 'Chưa chọn file' };
    const type = (file.type || '').toLowerCase();
    if (!ALLOWED_TYPES.includes(type)) {
      return { ok: false, error: 'Ảnh phải có định dạng JPG, PNG hoặc WEBP.' };
    }
    if (file.size > MAX_SIZE) {
      return { ok: false, error: 'Dung lượng ảnh không được vượt quá 10MB.' };
    }
    return { ok: true };
  }, []);

  /**
   * Tạo preview URL từ File (URL.createObjectURL).
   * Caller PHẢI revoke khi component unmount để tránh memory leak.
   */
  const createPreviewUrl = useCallback((file) => {
    if (!file) return null;
    return URL.createObjectURL(file);
  }, []);

  return {
    upload,
    uploadMany,
    validate,
    createPreviewUrl,
    uploading,
    error,
    clearError: () => setError(null),
  };
}

export const IMAGE_RULES = {
  allowedTypes: ALLOWED_TYPES,
  allowedTypesLabel: 'JPG, PNG, WEBP',
  maxSize: MAX_SIZE,
  maxSizeLabel: '10MB',
  message: 'Ảnh phải có định dạng JPG, PNG hoặc WEBP và dung lượng không vượt quá 10MB.',
};

export default useImageUpload;