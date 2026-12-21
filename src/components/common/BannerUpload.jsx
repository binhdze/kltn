import ImageUpload from './ImageUpload';

/**
 * <BannerUpload /> - dùng cho homepage banner / promotion banner.
 * Wrapper around <ImageUpload> với aspect ratio wide.
 */
export default function BannerUpload({
  value,
  onChange,
  subDir = 'banners',
  disabled = false,
  placeholder = 'Chưa có banner',
}) {
  return (
    <ImageUpload
      value={value}
      onChange={onChange}
      subDir={subDir}
      aspectRatio="wide"
      disabled={disabled}
      placeholder={placeholder}
    />
  );
}
