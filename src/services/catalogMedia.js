import photos from './catalogPhotos.json' with { type: 'json' };
import guideMedia from './guideMedia.json' with { type: 'json' };

export const catalogPhotos = Object.fromEntries(photos.map(photo => [photo.key, photo]));
export const photoPath = key => catalogPhotos[key]?.path;
export const photoForSource = src => photos.find(photo => photo.path === src);

export const guideImagesFor = slug => (guideMedia[slug]?.photos || []).map(photoPath);

export function guideSearchLink(slug) {
  const search = guideMedia[slug]?.search;
  if (!search) return null;
  const [type, location] = search;
  return '/search?' + new URLSearchParams({ type, location }).toString();
}

// Only explicit development catalog IDs belong here; partner uploads are not replaced.
// Mỗi dịch vụ mẫu có 3-4 ảnh để gallery/trang chi tiết hiển thị đầy đủ.
export const samplePhotoKeys = {
  'hotel-1': ['nha-trang-bay', 'nha-trang', 'coastal-checklist'], 'hotel-2': ['landmark81', 'nha-trang', 'coastal-checklist'],
  'hotel-3': ['beachfront', 'nha-trang', 'coastal-checklist'], 'hotel-4': ['phu-quoc-resort', 'phu-quoc', 'coastal-checklist'],
  'hotel-5': ['nam-hoi-an', 'hoi-an', 'coastal-checklist'],
  'tour-1': ['nha-trang', 'nha-trang-bay', 'vinwonders-nha-trang'], 'tour-2': ['phu-quoc', 'phu-quoc-resort', 'safari'],
  'tour-3': ['da-nang', 'hoi-an', 'hoi-an-old-town', 'golden-bridge'], 'tour-4': ['sapa', 'sapa-terraces', 'ha-giang-pass'],
  'act-1': ['vinwonders-phu-quoc', 'phu-quoc', 'safari'], 'act-2': ['golden-bridge', 'da-nang', 'hoi-an'],
  'act-3': ['safari', 'phu-quoc', 'vinwonders-phu-quoc'], 'act-4': ['vinwonders-nha-trang', 'nha-trang', 'coastal-checklist'],
  'act-5': ['nha-trang', 'coastal-checklist', 'nha-trang-bay'], 'act-6': ['suoi-tien', 'nha-trang', 'coastal-checklist'],
  'act-7': ['ha-long', 'ha-long-panorama', 'sapa-terraces'], 'act-8': ['hoi-an-memories', 'hoi-an-old-town', 'hoi-an'],
  'combo-1': ['nha-trang', 'vietjet', 'nha-trang-bay'],
  'flight-1': ['vietjet', 'tan-son-nhat', 'ha-noi'], 'flight-2': ['vietnam-airlines', 'bamboo', 'da-nang'],
  'flight-3': ['vietjet', 'phu-quoc', 'tan-son-nhat'], 'flight-4': ['bamboo', 'nha-trang', 'ha-noi'],
  'train-1': ['vietnam-railways', 'ha-noi', 'da-nang'], 'train-2': ['vietnam-railways', 'ha-noi', 'nha-trang'],
  'train-3': ['vietnam-railways', 'da-nang', 'ha-long'],
  'bus-1': ['futa', 'da-nang', 'ha-noi'], 'bus-2': ['thanh-buoi', 'nha-trang', 'sapa'], 'bus-3': ['hoang-long', 'ha-noi', 'ha-long'],
  // Nhà cung cấp xe sân bay chưa xác định → cố ý không gán ảnh catalog.
  'airport-transfer': [],
};

export const sampleIdentityCorrections = {
  'hotel-1': { name: 'Vinpearl Resort & Spa Nha Trang Bay' },
  'hotel-2': {
    name: 'Vinpearl Landmark 81, Autograph Collection',
    location: 'TP. Hồ Chí Minh',
    description: 'Khách sạn tại tòa Landmark 81, TP. Hồ Chí Minh. Giá và tình trạng phòng trong bản chạy thử là dữ liệu mẫu, chưa kết nối hệ thống đặt phòng của khách sạn.',
  },
  'hotel-3': { name: 'Vinpearl Beachfront Nha Trang' },
  'hotel-5': {
    name: 'Vinpearl Resort & Golf Nam Hội An', location: 'Nam Hội An',
    description: 'Khu nghỉ dưỡng biển Vinpearl Resort & Golf Nam Hội An. Giá và tình trạng phòng trong bản chạy thử là dữ liệu mẫu, chưa kết nối hệ thống đặt phòng của khách sạn.',
  },
};

export function sampleImages(id) {
  return samplePhotoKeys[id]?.map(photoPath);
}
