// Vietnam Address Service
// Sử dụng dữ liệu địa chỉ từ https://provinces.open-api.vn.com/
// Cache dữ liệu trong localStorage để giảm số lần gọi API

import axios from 'axios';

const CACHE_KEYS = {
  provinces: 'vintravel:address:provinces',
  districts: (code) => `vintravel:address:districts_${code}`,
  wards: (code) => `vintravel:address:wards_${code}`,
};

const CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 ngày

function isCacheValid(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    const { timestamp } = JSON.parse(raw);
    return Date.now() - timestamp < CACHE_TTL;
  } catch {
    return false;
  }
}

function getCached(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const { data, timestamp } = JSON.parse(raw);
    if (Date.now() - timestamp > CACHE_TTL) {
      localStorage.removeItem(key);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function setCached(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ data, timestamp: Date.now() }));
  } catch {
    // ignore
  }
}

// Tạo axios instance riêng để tránh interceptor
const addressApi = axios.create({
  baseURL: 'https://provinces.open-api.vn/api',
  timeout: 10000,
});

/**
 * Lấy danh sách tất cả tỉnh/thành phố
 * @returns {Promise<Array<{code: number, name: string, division_type: string}>}
 */
export async function getProvinces() {
  const cached = getCached(CACHE_KEYS.provinces);
  if (cached) return cached;

  try {
    const res = await addressApi.get('/?depth=1');
    const data = res.data;
    const provinces = Array.isArray(data) ? data : data.provinces || [];
    setCached(CACHE_KEYS.provinces, provinces);
    return provinces;
  } catch (err) {
    console.error('getProvinces error:', err);
    return [];
  }
}

/**
 * Lấy danh sách quận/huyện của một tỉnh
 * @param {number|string} provinceCode - Mã tỉnh
 * @returns {Promise<Array<{code: number, name: string, division_type: string, path: string}>}
 */
export async function getDistricts(provinceCode) {
  if (!provinceCode) return [];
  const key = CACHE_KEYS.districts(provinceCode);
  const cached = getCached(key);
  if (cached) return cached;

  try {
    const res = await addressApi.get(`/p/${provinceCode}?depth=2`);
    const data = res.data;
    const districts = data.districts || [];
    setCached(key, districts);
    return districts;
  } catch (err) {
    console.error('getDistricts error:', err);
    return [];
  }
}

/**
 * Lấy danh sách phường/xã của một quận
 * @param {number|string} districtCode - Mã quận
 * @returns {Promise<Array<{code: number, name: string, division_type: string, path: string}>}
 */
export async function getWards(districtCode) {
  if (!districtCode) return [];
  const key = CACHE_KEYS.wards(districtCode);
  const cached = getCached(key);
  if (cached) return cached;

  try {
    const res = await addressApi.get(`/d/${districtCode}?depth=2`);
    const data = res.data;
    const wards = data.wards || [];
    setCached(key, wards);
    return wards;
  } catch (err) {
    console.error('getWards error:', err);
    return [];
  }
}

/**
 * Parse chuỗi địa chỉ đầy đủ thành các thành phần
 * Ví dụ: "123 Nguyễn Trãi, Phường 1, Quận 1, TP. Hồ Chí Minh"
 * -> { street: "123 Nguyễn Trãi", ward: "...", district: "...", province: "..." }
 */
export function parseAddress(fullAddress) {
  if (!fullAddress) return { street: '', ward: '', district: '', province: '' };

  const parts = fullAddress.split(',').map((p) => p.trim());
  const result = { street: '', ward: '', district: '', province: '' };

  // Tìm tỉnh/thành phố (thường ở cuối, chứa "Tỉnh", "TP.", "Thành phố")
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    if (/^(Tỉnh|Thành phố|TP\.?)\s+/i.test(p)) {
      result.province = p.replace(/^(Tỉnh|Thành phố|TP\.?)\s+/i, '').trim();
      parts.splice(i, 1);
      break;
    }
  }

  // Tìm quận/huyện (thường chứa "Quận", "Huyện", "Thị xã", "Tx.")
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    if (/^(Quận|Huyện|Thị xã|Tx\.?)\s+/i.test(p)) {
      result.district = p.replace(/^(Quận|Huyện|Thị xã|Tx\.?)\s+/i, '').trim();
      parts.splice(i, 1);
      break;
    }
  }

  // Tìm phường/xã (thường chứa "Phường", "Xã")
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    if (/^(Phường|Xã)\s+/i.test(p)) {
      result.ward = p.replace(/^(Phường|Xã)\s+/i, '').trim();
      parts.splice(i, 1);
      break;
    }
  }

  // Phần còn lại là đường/số nhà
  result.street = parts.join(', ');
  return result;
}

/**
 * Build chuỗi địa chỉ đầy đủ từ các thành phần
 */
export function buildAddress({ street, ward, district, province, wardName, districtName, provinceName } = {}) {
  const parts = [];
  if (street) parts.push(street);
  if (ward || wardName) parts.push(ward || wardName);
  if (district || districtName) parts.push(district || districtName);
  if (province || provinceName) parts.push(province || provinceName);
  return parts.join(', ');
}

/**
 * Lấy label đầy đủ của một địa chỉ phân cấp
 * Ví dụ: { ward: "Phường 1", district: "Quận 1", province: "TP. Hồ Chí Minh" }
 * -> "Phường 1, Quận 1, TP. Hồ Chí Minh"
 */
export function getFullAddressLabel(ward = '', district = '', province = '') {
  return [ward, district, province].filter(Boolean).join(', ');
}
