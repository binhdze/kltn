// API Service Layer - VinTravel
// All API calls go through this layer for easy backend integration

import axios from 'axios';
import httpClientChat, { apiMediaUrl, getData as getDataChat, refreshSession } from './httpClient.js';
import { 
  mockHotels, 
  mockTours, 
  mockActivities,
  mockCombos, 
  mockDestinations, 
  mockBanners,
  mockUsers,
  mockOrders,
  mockVouchers,
  mockStats,
  mockPartners,
  mockFlights,
  mockTrains,
  mockBuses,
} from './mockData';
import { CLOUDINARY_PLACEHOLDER_URL } from '../constants/cloudinaryPlaceholder';
import {
  TRAVEL_GUIDES as SEED_TRAVEL_GUIDES,
  GUIDE_CATEGORIES as SEED_GUIDE_CATEGORIES,
  FEATURED_GUIDES as SEED_FEATURED_GUIDES,
  POPULAR_TAGS as SEED_POPULAR_TAGS,
} from './travelGuideData';

// ============ LOCAL STORAGE HELPERS (Mock DB) ============
// Khi gắn BE thật, các hàm này sẽ được thay bằng HTTP call.
// Schema key đặt theo prefix "vintravel:" để dễ migrate.

const STORAGE_KEYS = {
  guides: 'vintravel:guides',
  guideCategories: 'vintravel:guide_categories',
  popularTags: 'vintravel:popular_tags',
  settings: 'vintravel:site_settings',
  reviews: 'vintravel:reviews',
  refunds: 'vintravel:refunds',
  auditLog: 'vintravel:audit_log',
  emailTemplates: 'vintravel:email_templates',
  serviceApprovals: 'vintravel:service_approvals',
  notifications: 'vintravel:partner_notifications',
  supportTickets: 'vintravel:support_tickets',
  withdrawals: 'vintravel:withdrawals',
};

// Seed data cho các collection cần demo
const SEED_SERVICE_APPROVALS = [
  {
    id: 'svc-app-1',
    name: 'Vinpearl Resort & Spa Nha Trang',
    type: 'hotel',
    location: 'Nha Trang, Khánh Hòa',
    price: 2450000,
    originalPrice: 3200000,
    discount: 23,
    images: [CLOUDINARY_PLACEHOLDER_URL],
    description: 'Khu nghỉ dưỡng 5 sao với tầm view biển tuyệt đẹp, hồ bơi vô cực và dịch vụ spa cao cấp.',
    amenities: ['wifi', 'pool', 'spa', 'restaurant', 'gym', 'parking'],
    partnerId: 'partner-1',
    partnerName: 'Công ty TNHH Du lịch VinTravel',
    submittedAt: '2026-08-25T08:00:00',
    status: 'pending',
  },
  {
    id: 'svc-app-2',
    name: 'Tour Nha Trang 4N3Đ - Khám phá đảo',
    type: 'tour',
    location: 'Nha Trang, Khánh Hòa',
    price: 3299000,
    originalPrice: 3999000,
    discount: 17,
    images: [CLOUDINARY_PLACEHOLDER_URL],
    description: 'Tour trọn gói 4 ngày 3 đêm khám phá vịnh Nha Trang, đảo Tràm Trá, VinWonders.',
    amenities: ['xe đưa đón', 'khách sạn 4 sao', 'ăn uống', 'hướng dẫn viên'],
    partnerId: 'partner-2',
    partnerName: 'Vinpearl Tourism',
    submittedAt: '2026-08-26T14:30:00',
    status: 'pending',
  },
  {
    id: 'svc-app-3',
    name: 'Vé VinWonders Nha Trang Premium',
    type: 'activity',
    location: 'Nha Trang, Khánh Hòa',
    price: 1200000,
    originalPrice: 1500000,
    discount: 20,
    images: [CLOUDINARY_PLACEHOLDER_URL],
    description: 'Trải nghiệm đầy đủ các trò chơi tại VinWonders Nha Trang với cáp treo vượt biển.',
    amenities: ['vé vào cổng', 'cáp treo'],
    partnerId: 'partner-3',
    partnerName: 'Đà Nẵng Travel',
    submittedAt: '2026-08-27T09:15:00',
    status: 'pending',
  },
  {
    id: 'svc-app-4',
    name: 'Combo Sapa 3N2Đ - Khách sạn + Tour',
    type: 'combo',
    location: 'Sapa, Lào Cai',
    price: 4599000,
    originalPrice: 5999000,
    discount: 23,
    images: [CLOUDINARY_PLACEHOLDER_URL],
    description: 'Combo trọn gói Sapa 3N2Đ bao gồm khách sạn 4 sao và tour ruộng bậc thang.',
    amenities: ['khách sạn', 'tour', 'xe đưa đón'],
    partnerId: 'partner-1',
    partnerName: 'Công ty TNHH Du lịch VinTravel',
    submittedAt: '2026-08-20T10:00:00',
    status: 'approved',
    processedAt: '2026-08-22T15:00:00',
  },
  {
    id: 'svc-app-5',
    name: 'Tour Phú Quốc Luxury 5N4Đ',
    type: 'tour',
    location: 'Phú Quốc, Kiên Giang',
    price: 8599000,
    originalPrice: 9999000,
    discount: 14,
    images: [CLOUDINARY_PLACEHOLDER_URL],
    description: 'Tour cao cấp Phú Quốc 5N4Đ với resort 5 sao và trải nghiệm riêng.',
    amenities: ['resort 5 sao', 'xe riêng', 'HDV riêng'],
    partnerId: 'partner-4',
    partnerName: 'Saigon Tour Services',
    submittedAt: '2026-08-15T11:00:00',
    status: 'rejected',
    rejectReason: 'Giá dịch vụ chưa phù hợp với phân khúc thị trường, đề nghị điều chỉnh giảm 10-15%.',
    processedAt: '2026-08-17T16:30:00',
  },
];

const SEED_REFUNDS = [
  {
    id: 'refund-1',
    orderId: 'order-3',
    orderCode: 'ORD-20260802-001',
    userId: 'user-3',
    userName: 'Lê Văn C',
    userEmail: 'levan.c@example.com',
    serviceName: 'Vinpearl Resort & Spa Phú Quốc',
    serviceType: 'hotel',
    amount: 5250000,
    reason: 'Khách hàng yêu cầu hủy do thay đổi lịch trình công việc. Đã trừ phí hủy 50%.',
    status: 'pending',
    requestedAt: '2026-08-26T10:30:00',
  },
  {
    id: 'refund-2',
    orderId: 'order-5',
    orderCode: 'ORD-20260801-003',
    userId: 'user-5',
    userName: 'Hoàng Văn E',
    userEmail: 'hoang.e@example.com',
    serviceName: 'Vinpearl Landmark 21',
    serviceType: 'hotel',
    amount: 3780000,
    reason: 'Phòng không đúng với mô tả, yêu cầu hoàn 100%.',
    status: 'approved',
    requestedAt: '2026-08-24T14:20:00',
    processedAt: '2026-08-25T09:00:00',
    adminNote: 'Đã xác nhận hoàn 100% qua VNPay.',
  },
  {
    id: 'refund-3',
    orderId: 'order-2',
    orderCode: 'ORD-20260801-002',
    userId: 'user-2',
    userName: 'Trần Thị B',
    serviceName: 'Tour Phú Quốc 4N3Đ',
    serviceType: 'tour',
    amount: 8598000,
    reason: 'Tour bị hủy do thời tiết xấu.',
    status: 'completed',
    requestedAt: '2026-08-15T11:00:00',
    processedAt: '2026-08-16T08:00:00',
    adminNote: 'Đã hoàn 100% qua chuyển khoản ngân hàng.',
  },
];

const SEED_WITHDRAWALS = [
  {
    id: 'payout-1',
    partnerId: 'partner-1',
    amount: 50000000,
    method: 'bank_transfer',
    bankName: 'Vietcombank',
    accountNumber: '0123456789',
    accountHolder: 'CONG TY TNHH DU LICH VINTRAVEL',
    note: 'Rút tiền doanh thu tháng 8',
    status: 'pending',
    createdAt: '2026-08-28T10:00:00',
  },
  {
    id: 'payout-2',
    partnerId: 'partner-2',
    amount: 30000000,
    method: 'bank_transfer',
    bankName: 'Techcombank',
    accountNumber: '9876543210',
    accountHolder: 'VINPEARL TOURISM CO.',
    note: 'Rút tiền đợt 1 tháng 8',
    status: 'pending',
    createdAt: '2026-08-27T15:30:00',
  },
  {
    id: 'payout-3',
    partnerId: 'partner-3',
    amount: 15000000,
    method: 'bank_transfer',
    bankName: 'BIDV',
    accountNumber: '1122334455',
    accountHolder: 'CONG TY CP DU LICH DA NANG',
    note: 'Rút tiền doanh thu',
    status: 'approved',
    createdAt: '2026-08-20T09:00:00',
    processedAt: '2026-08-21T14:00:00',
    transactionId: 'TXN-20260821-001',
  },
  {
    id: 'payout-4',
    partnerId: 'partner-4',
    amount: 25000000,
    method: 'bank_transfer',
    bankName: 'ACB',
    accountNumber: '5566778899',
    accountHolder: 'SAIGON TOUR SERVICES',
    note: 'Rút tiền doanh thu Q3',
    status: 'completed',
    createdAt: '2026-08-10T11:00:00',
    processedAt: '2026-08-12T16:00:00',
    transactionId: 'TXN-20260812-002',
    adminNote: 'Đã chuyển khoản thành công.',
  },
];

const DEFAULT_SITE_SETTINGS = {
  general: {
    siteName: 'VinTravel',
    logoText: 'V',
    supportEmail: 'support@vintravel.com',
    hotline: '1900 1234',
    address: 'Hà Nội, Việt Nam',
    timezone: 'GMT+7',
    currency: 'VND',
    language: 'vi',
    description: 'Nền tảng đặt tour, khách sạn, vé vui chơi hàng đầu Việt Nam',
    facebook: 'https://facebook.com/vintravel',
    youtube: 'https://youtube.com/@vintravel',
    tiktok: 'https://tiktok.com/@vintravel',
    zalo: 'https://zalo.me/vintravel',
  },
  hero: {
    // Banner slide trang chủ - thay cho BANNER_IMAGES hardcode
    slides: [
      {
        id: 1,
        image: CLOUDINARY_PLACEHOLDER_URL,
        title: 'Khám phá Vịnh Hạ Long',
        subtitle: 'Du lịch biển đảo tuyệt vời',
        link: '/search?type=tour&location=Hạ Long',
        active: true,
      },
      {
        id: 2,
        image: CLOUDINARY_PLACEHOLDER_URL,
        title: 'Mùa hè rực rỡ',
        subtitle: 'Ưu đãi lên đến 50%',
        link: '/search?type=tour',
        active: true,
      },
      {
        id: 3,
        image: CLOUDINARY_PLACEHOLDER_URL,
        title: 'Tour Nha Trang 2026',
        subtitle: 'Đặt ngay hôm nay',
        link: '/search?type=tour&location=Nha Trang',
        active: true,
      },
      {
        id: 4,
        image: CLOUDINARY_PLACEHOLDER_URL,
        title: 'Biển đảo Việt Nam',
        subtitle: 'Kỳ nghỉ hoàn hảo',
        link: '/search?type=tour&location=Phú Quốc',
        active: true,
      },
    ],
  },
  notifications: {
    newOrder: true,
    newPartner: true,
    newUser: false,
    systemAlerts: true,
    weeklyReport: true,
    emailChannel: true,
    pushChannel: false,
  },
  security: {
    twoFactor: false,
    sessionTimeout: 60,
    passwordMinLength: 8,
    requireStrongPassword: true,
  },
  payment: {
    bankName: 'Vietcombank',
    bankAccount: '0123456789',
    bankHolder: 'CÔNG TY TNHH VINTRAVEL',
    enableQr: true,
    enableCard: true,
    enableBanking: true,
    enableEWallet: true,
  },
  updatedAt: null,
};

function loadCollection(key, seedData) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  // First time: seed từ mock data
  try {
    localStorage.setItem(key, JSON.stringify(seedData));
  } catch {
    // ignore
  }
  return seedData;
}

function saveCollection(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('saveCollection error:', e);
    return false;
  }
}

function loadObject(key, defaultValue) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Merge với default để tránh thiếu key khi schema update
      return { ...defaultValue, ...parsed };
    }
  } catch {
    // ignore
  }
  return defaultValue;
}

function saveObject(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...data, updatedAt: new Date().toISOString() }));
    return true;
  } catch (e) {
    console.error('saveObject error:', e);
    return false;
  }
}

// Helper: generate slug từ title
export const slugify = (text) => {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

// Simulate network delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Create axios instance with base configuration
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ============ TOKEN STORAGE ============
// Backend trả về accessToken + refreshToken.
// FE code cũ dùng 'token' nên ta alias:
//   'token'         -> accessToken (Bearer gửi kèm mỗi request)
//   'refreshToken'  -> refreshToken (dùng để refresh khi access hết hạn)

const TOKEN_KEYS = {
  access: 'token',
  refresh: 'refreshToken',
  user: 'user',
};

function getAccessToken() {
  return localStorage.getItem(TOKEN_KEYS.access);
}
function getRefreshToken() {
  return localStorage.getItem(TOKEN_KEYS.refresh);
}
function setTokens({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(TOKEN_KEYS.access, accessToken);
  if (refreshToken) localStorage.setItem(TOKEN_KEYS.refresh, refreshToken);
}
function clearTokens() {
  localStorage.removeItem(TOKEN_KEYS.access);
  localStorage.removeItem(TOKEN_KEYS.refresh);
  localStorage.removeItem(TOKEN_KEYS.user);
}

// Request interceptor - tự gắn Bearer + convert camelCase → snake_case cho JSON body
const toSnakeKey = (str) => str.replace(/([A-Z])/g, (_, c) => '_' + c.toLowerCase());
const keysToSnake = (obj) => {
  if (Array.isArray(obj)) return obj.map(keysToSnake);
  if (obj && typeof obj === 'object' && obj.constructor === Object) {
    return Object.keys(obj).reduce((acc, k) => {
      acc[toSnakeKey(k)] = keysToSnake(obj[k]);
      return acc;
    }, {});
  }
  return obj;
};
apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Convert camelCase JSON keys → snake_case để BE Jackson SNAKE_CASE deserialize đúng.
    // Bỏ qua FormData (multipart) và Blob.
    if (config.data && typeof config.data === 'object' && !(config.data instanceof FormData) && !(config.data instanceof Blob) && !(config.data instanceof URLSearchParams)) {
      config.data = keysToSnake(config.data);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response transform: snake_case → camelCase (giống httpClient.js)
// BE Spring Jackson SNAKE_CASE; FE code dùng camelCase → transform ở đây.
const toCamelKey = (str) => str.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
const keysToCamelDeep = (obj) => {
  if (Array.isArray(obj)) return obj.map(keysToCamelDeep);
  if (obj && typeof obj === 'object' && obj.constructor === Object) {
    return Object.keys(obj).reduce((acc, k) => {
      acc[toCamelKey(k)] = keysToCamelDeep(obj[k]);
      return acc;
    }, {});
  }
  return obj;
};

apiClient.interceptors.response.use(
  (response) => {
    if (response.data && typeof response.data === 'object') {
      response.data = keysToCamelDeep(response.data);
    }
    return response;
  },
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && original && !original._retry && !original.url?.startsWith('/auth/')) {
      original._retry = true;
      const access = await refreshSession(original.headers.Authorization);
      if (access) {
        original.headers.Authorization = `Bearer ${access}`;
        return apiClient(original);
      }
    }
    return Promise.reject(error);
  }
);

// ============ RESPONSE NORMALIZER ============
// Chuẩn hóa response từ backend (Spring) về format { success, data, error, message }.
// Backend Spring chuẩn trả body thuần (object/array) hoặc { code, message } cho lỗi.

function normalize(raw, fallbackOk = null) {
  if (raw == null) return { success: !!fallbackOk, data: fallbackOk };
  // Backend trả object thuần cho success
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    if ('code' in raw && 'message' in raw && !('accessToken' in raw)) {
      return { success: false, error: raw.message || raw.code, code: raw.code };
    }
    return { success: true, data: raw };
  }
  // Backend trả mảng trực tiếp (vd: GET /destinations)
  if (Array.isArray(raw)) {
    return { success: true, data: raw };
  }
  return { success: true, data: raw };
}

function normalizeAuth(backendRes) {
  // Backend trả: { access_token, refresh_token, expires_in, refresh_expires_in, user }
  // (Spring Jackson SNAKE_CASE). FE code dùng camelCase, map sang camelCase ở đây.
  if (!backendRes || backendRes.code) {
    return { success: false, error: backendRes?.message || 'Đăng nhập thất bại' };
  }
  const user = backendRes.user || {};
  const accessToken = backendRes.accessToken ?? backendRes.access_token;
  const refreshToken = backendRes.refreshToken ?? backendRes.refresh_token;
  return {
    success: true,
    data: {
      user: {
        id: user.publicId ?? user.public_id,
        publicId: user.publicId ?? user.public_id,
        name: user.fullName ?? user.full_name,
        fullName: user.fullName ?? user.full_name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatarUrl ?? user.avatar_url,
        avatarUrl: user.avatarUrl ?? user.avatar_url,
        role: user.role,
        profileCompleted: user.profileCompleted !== false, // mặc định true nếu BE không trả
        dateOfBirth: user.dateOfBirth ?? user.date_of_birth ?? null,
        address: user.address ?? '',
        gender: user.gender ?? '',
        emailVerified: !!(user.emailVerified ?? user.email_verified),
        phoneVerified: !!(user.phoneVerified ?? user.phone_verified),
      },
      token: accessToken,
      accessToken: accessToken,
      refreshToken: refreshToken,
      expiresIn: backendRes.expiresIn ?? backendRes.expires_in,
    },
  };
}

function normalizeError(err) {
  // Axios error shape
  const status = err?.response?.status;
  const body = err?.response?.data;
  if (body?.message) return { success: false, error: body.message, code: body.code, status };
  if (status === 401) return { success: false, error: 'Phiên đăng nhập đã hết hạn', status };
  if (status === 403) return { success: false, error: 'Bạn không có quyền thực hiện hành động này', status };
  if (status === 404) return { success: false, error: 'Không tìm thấy dữ liệu', status };
  if (!err?.response || [502, 503, 504].includes(status)) {
    return { success: false, error: 'Không kết nối được máy chủ VinTravel. Vui lòng thử lại.', status };
  }
  if (status >= 500) return { success: false, error: 'Lỗi máy chủ VinTravel. Vui lòng thử lại sau.', status };
  return { success: false, error: err?.message || 'Có lỗi xảy ra' };
}

// Wrapper gọi API + chuẩn hóa lỗi
async function call(fn) {
  try {
    const res = await fn();
    return normalize(res.data);
  } catch (err) {
    return normalizeError(err);
  }
}

// Use mock data when no backend (đọc từ .env, mặc định false để gọi BE thật)
const USE_MOCK = String(import.meta.env.VITE_USE_MOCK).toLowerCase() === 'true';

// ============ AUTH SERVICES ============
export const authService = {
  async loginWithPhone(phone, otp) {
    if (USE_MOCK) {
      await delay(1000);
      
      // Check test accounts (phone format: +84901234567)
      const testAccounts = [
        { phone: '+84901234567', password: '123456', role: 'user', name: 'Người dùng Test' },
        { phone: '+84900000001', password: '123456', role: 'admin', name: 'Quản trị viên' },
        { phone: '+84900000002', password: '123456', role: 'partner', name: 'Đối tác Test' },
      ];
      
      const account = testAccounts.find(acc => acc.phone === phone);
      if (account) {
        return {
          success: true,
          data: {
            user: {
              id: account.role + '-1',
              name: account.name,
              phone: phone,
              role: account.role,
            },
            token: 'mock-jwt-token-' + Date.now(),
          },
        };
      }
      
      // Mock login
      return {
        success: true,
        data: {
          user: mockUsers[0],
          token: 'mock-jwt-token-' + Date.now(),
        },
      };
    }
    // Backend: POST /auth/otp/login { phone, otp }
    const res = await call(() => apiClient.post('/auth/otp/login', { phone, otp }));
    if (res.success && res.data) {
      setTokens({ accessToken: res.data.accessToken, refreshToken: res.data.refreshToken });
    }
    return res;
  },

  async sendOtp(phone) {
    if (USE_MOCK) {
      await delay(500);
      return { success: true, message: 'OTP sent successfully' };
    }
    // Backend: POST /auth/otp/request { phone }
    
  },

  async verifyOtp(phone, otp) {
    if (USE_MOCK) {
      await delay(800);
      // Mock mode: accept any 6-digit OTP
      if (!otp || !/^\d{6}$/.test(otp)) {
        return { success: false, error: 'Invalid OTP' };
      }
      return {
        success: true,
        data: {
          user: mockUsers[0],
          token: 'mock-jwt-token-' + Date.now(),
        },
      };
    }
    // Reuse loginWithPhone flow
    return this.loginWithPhone(phone, otp);
  },

  async loginWithEmail(email, password) {
    if (USE_MOCK) {
      await delay(1000);
      
      // Check test accounts
      const testAccounts = [
        { email: 'user@test.com', password: '123456', role: 'user', name: 'Người dùng Test' },
        { email: 'admin@test.com', password: '123456', role: 'admin', name: 'Quản trị viên' },
        { email: 'partner@test.com', password: '123456', role: 'partner', name: 'Đối tác Test' },
      ];
      
      const account = testAccounts.find(acc => acc.email === email && acc.password === password);
      if (account) {
        return {
          success: true,
          data: {
            user: {
              id: account.role + '-1',
              name: account.name,
              email: account.email,
              phone: '0901234567',
              role: account.role,
            },
            token: 'mock-jwt-token-' + Date.now(),
          },
        };
      }
      
      // Check mock users
      const user = mockUsers.find(u => u.email === email);
      if (user) {
        return {
          success: true,
          data: {
            user: { ...user, password: undefined },
            token: 'mock-jwt-token-' + Date.now(),
          },
        };
      }
      
      return { success: false, error: 'Email hoặc mật khẩu không đúng' };
    }
    // Backend: POST /auth/login { identifier, password }  (identifier = email hoặc phone)
    try {
      const res = await apiClient.post('/auth/login', { identifier: email, password });
      const auth = normalizeAuth(res.data);
      if (auth.success) {
        setTokens({ accessToken: auth.data.accessToken, refreshToken: auth.data.refreshToken });
      }
      return auth;
    } catch (err) {
      return normalizeError(err);
    }
  },

  async register(userData) {
    if (USE_MOCK) {
      await delay(1000);
      return {
        success: true,
        data: {
          user: { ...mockUsers[0], ...userData },
          token: 'mock-jwt-token-' + Date.now(),
        },
      };
    }
    // Backend: POST /auth/register
    try {
      const res = await apiClient.post('/auth/register', {
        fullName: userData.fullName,
        email: userData.email || null,
        phone: userData.phone || null,
        password: userData.password,
        dateOfBirth: userData.dateOfBirth || null,
        gender: userData.gender || null,
        address: userData.address || null,
      });
      const auth = normalizeAuth(res.data);
      if (auth.success) {
        setTokens({ accessToken: auth.data.accessToken, refreshToken: auth.data.refreshToken });
        // Lưu user info vào localStorage
        localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(auth.data.user));
      }
      return auth;
    } catch (err) {
      return normalizeError(err);
    }
  },

  async loginWithGoogle(googleIdToken) {
    if (USE_MOCK) {
      await delay(1000);
      return {
        success: true,
        data: {
          user: {
            id: 'google-user-1',
            name: 'Người dùng Google',
            email: 'google.user@gmail.com',
            role: 'user',
            avatarUrl: 'https://lh3.googleusercontent.com/a/default',
            profileCompleted: false,
          },
          token: 'mock-google-token-' + Date.now(),
        },
      };
    }
    try {
      const res = await apiClient.post('/auth/oauth2/google', { idToken: googleIdToken });
      const auth = normalizeAuth(res.data);
      if (auth.success) {
        setTokens({ accessToken: auth.data.accessToken, refreshToken: auth.data.refreshToken });
      }
      return auth;
    } catch (err) {
      return normalizeError(err);
    }
  },

  /**
   * Bước 1 — Gửi yêu cầu quên mật khẩu: backend gửi OTP đến email.
   * Backend: POST /auth/password/forgot { email }
   */
  async sendForgotPasswordOtp(email) {
    if (USE_MOCK) {
      await delay(600);
      return { success: true, message: 'Đã gửi mã xác nhận đến email của bạn' };
    }
    try {
      const res = await apiClient.post('/auth/password/forgot', { email });
      if (res.data?.code) {
        return { success: false, error: res.data.message };
      }
      return { success: true, message: res.data?.message || 'Đã gửi mã xác nhận' };
    } catch (err) {
      return normalizeError(err);
    }
  },

  /**
   * Đăng ký flow 2 bước - Bước 1: gửi OTP xác minh email.
   *
   * Client chỉ cần gửi email + password ở bước 1.
   * BE tạo user status=pending, sinh OTP, gửi email.
   * Trả về message (không trả token).
   *
   * Backend: POST /auth/register/otp/request { email, password }
   * Rate-limit: tối đa 3 lần/10 phút cho mỗi email.
   */
  async sendRegistrationOtp(email, password) {
    if (USE_MOCK) {
      await delay(600);
      return { success: true, message: 'Mã xác nhận đã gửi đến email của bạn' };
    }
    try {
      const res = await apiClient.post('/auth/register/otp/request', {
        email: email.trim().toLowerCase(),
        password,
      });
      if (res.data?.code) {
        return { success: false, error: res.data.message };
      }
      return { success: true, message: res.data?.message || 'Đã gửi mã xác nhận' };
    } catch (err) {
      return normalizeError(err);
    }
  },

  /**
   * Đăng ký flow 2 bước - Bước 2: xác minh OTP → kích hoạt tài khoản.
   * Backend: POST /auth/register/otp/verify { email, otp }
   * Trả về auth response (access + refresh token + user info).
   */
  /**
   * Đăng ký flow 2 bước - Bước 2: verify OTP + lưu profile trong 1 call.
   * Backend: POST /auth/register/otp/verify
   *   Body: { email, otp, fullName?, phone?, dateOfBirth?, gender?, address? }
   */
  async verifyRegistrationOtp(email, otp, profile = {}) {
    if (USE_MOCK) {
      await delay(800);
      // Mock mode: accept any 6-digit OTP
      if (!otp || !/^\d{6}$/.test(otp)) {
        return { success: false, error: 'Mã xác nhận không đúng hoặc đã hết hạn' };
      }
      return {
        success: true,
        data: {
          user: {
            publicId: 'mock-pending-user',
            name: profile.fullName || email.split('@')[0],
            fullName: profile.fullName || email.split('@')[0],
            email,
            phone: profile.phone || '',
            gender: profile.gender || '',
            dateOfBirth: profile.dateOfBirth || null,
            address: profile.address || '',
            role: 'user',
            profileCompleted: true,
            emailVerified: true,
            phoneVerified: false,
          },
          token: 'mock-reg-token-' + Date.now(),
          accessToken: 'mock-reg-token-' + Date.now(),
          refreshToken: 'mock-reg-refresh-' + Date.now(),
        },
      };
    }
    try {
      const res = await apiClient.post('/auth/register/otp/verify', {
        email: email.trim().toLowerCase(),
        otp,
        fullName: profile.fullName || null,
        phone: profile.phone || null,
        dateOfBirth: profile.dateOfBirth || null,
        gender: profile.gender || null,
        address: profile.address || null,
      });
      const auth = normalizeAuth(res.data);
      if (auth.success) {
        setTokens({ accessToken: auth.data.accessToken, refreshToken: auth.data.refreshToken });
        // Lưu user info để Redux loadAuthState đọc đúng user
        localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(auth.data.user));
      }
      return auth;
    } catch (err) {
      return normalizeError(err);
    }
  },

  /**
   * Đăng ký flow 2 bước - Bước 3: bổ sung profile (fullName, phone, dob, gender, address).
   * Optional: nếu đăng ký chỉ cần email, không cần gọi bước này.
   * Backend: POST /auth/register/otp/complete { email, fullName, phone?, dateOfBirth?, address?, gender? }
   */
  async completeRegistrationProfile(email, profile) {
    if (USE_MOCK) {
      await delay(600);
      const raw = localStorage.getItem(TOKEN_KEYS.user);
      const user = raw ? JSON.parse(raw) : {};
      const updated = {
        ...user,
        name: profile.fullName,
        fullName: profile.fullName,
        phone: profile.phone || user.phone,
        profileCompleted: true,
        dateOfBirth: profile.dateOfBirth || null,
        address: profile.address || '',
        gender: profile.gender || '',
      };
      localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(updated));
      return { success: true, data: updated };
    }
    try {
      const res = await apiClient.post('/auth/register/otp/complete', {
        email: email.trim().toLowerCase(),
        fullName: profile.fullName,
        phone: profile.phone || null,
        dateOfBirth: profile.dateOfBirth || null,
        address: profile.address || null,
        gender: profile.gender || null,
      });
      const auth = normalizeAuth(res.data);
      if (auth.success) {
        setTokens({ accessToken: auth.data.accessToken, refreshToken: auth.data.refreshToken });
        localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(auth.data.user));
      }
      return auth;
    } catch (err) {
      return normalizeError(err);
    }
  },

  /**
   * Bước 2 — Xác thực OTP + đặt mật khẩu mới.
   * Backend: POST /auth/password/reset { email, otp, newPassword }
   * Trả về auth response với access/refresh token nếu thành công.
   */
  async resetPassword(email, otp, newPassword) {
    if (USE_MOCK) {
      await delay(800);
      // Mock mode: accept any 6-digit OTP
      if (!otp || !/^\d{6}$/.test(otp)) {
        return { success: false, error: 'Mã xác nhận không đúng' };
      }
      return {
        success: true,
        data: {
          user: { id: 'mock-user-1', name: 'Người dùng', email, role: 'user' },
          token: 'mock-reset-token-' + Date.now(),
          accessToken: 'mock-reset-token-' + Date.now(),
          refreshToken: 'mock-refresh-token-' + Date.now(),
        },
      };
    }
    try {
      const res = await apiClient.post('/auth/password/reset', { email, otp, newPassword });
      const auth = normalizeAuth(res.data);
      if (auth.success) {
        setTokens({ accessToken: auth.data.accessToken, refreshToken: auth.data.refreshToken });
        // Lưu user info vào localStorage để Redux loadAuthState đọc đúng user (tránh bị trống)
        localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(auth.data.user));
      }
      return auth;
    } catch (err) {
      return normalizeError(err);
    }
  },

  async logout() {
    const refreshToken = getRefreshToken();
    if (!USE_MOCK && refreshToken) {
      try {
        // BE logout API expect snake_case `refresh_token` (Jackson SNAKE_CASE).
        await apiClient.post('/auth/logout', { refresh_token: refreshToken });
      } catch {
        // ignore — vẫn clear local token
      }
    }
    clearTokens();
    return { success: true };
  },

  async getCurrentUser() {
    if (USE_MOCK) {
      await delay(300);
      const raw = localStorage.getItem(TOKEN_KEYS.user);
      return { success: !!raw, data: raw ? JSON.parse(raw) : null };
    }
    // Backend: GET /auth/me

  },

  /**
   * Hoàn tất profile sau OAuth2 lần đầu.
   * Backend: POST /users/me/complete-profile  { fullName, phone?, dateOfBirth?, address?, gender?, password? }
   */
  async completeProfile(data) {
    if (USE_MOCK) {
      await delay(600);
      const raw = localStorage.getItem(TOKEN_KEYS.user);
      const user = raw ? JSON.parse(raw) : {};
      const updated = {
        ...user,
        name: data.fullName,
        fullName: data.fullName,
        phone: data.phone || user.phone,
        profileCompleted: true,
        dateOfBirth: data.dateOfBirth || null,
        address: data.address || '',
        gender: data.gender || '',
        hasPassword: !!data.password,
      };
      localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(updated));
      return { success: true, data: updated };
    }
    try {
      const res = await apiClient.post('/users/me/complete-profile', {
        fullName: data.fullName,
        phone: data.phone || null,
        dateOfBirth: data.dateOfBirth || null,
        address: data.address || null,
        gender: data.gender || null,
        password: data.password || null,
      });
      // res.data là UserMe record từ BE
      const user = res.data || {};
      // Cập nhật user local trong Redux + localStorage
      const localRaw = localStorage.getItem(TOKEN_KEYS.user);
      const existing = localRaw ? JSON.parse(localRaw) : {};
      const merged = {
        ...existing,
        publicId: user.publicId,
        name: user.fullName,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        avatar: user.avatarUrl,
        role: user.role,
        profileCompleted: user.profileCompleted !== false,
        dateOfBirth: user.dateOfBirth || null,
        address: user.address || '',
        gender: user.gender || '',
      };
      localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(merged));
      return { success: true, data: merged };
    } catch (err) {
      return normalizeError(err);
    }
  },
};

// ============ SEARCH SERVICES ============
// Helper: chuyển filter từ FE (location, minPrice, maxPrice, minRating) → query BE (?q=…&type=hotel&minPrice=…)
function buildServiceQuery(params = {}, type) {
  const q = {};
  if (type) q.type = type;
  // Ưu tiên: nếu có destination riêng (flight/train/bus) → ghép vào q keyword.
  // Giữ params.location làm fallback cho hotel/tour/combo.
  const segments = [];
  if (params.origin) segments.push(params.origin);
  if (params.destination) segments.push(params.destination);
  if (params.location) segments.push(params.location);
  if (params.q) segments.push(params.q);
  if (segments.length > 0) q.q = segments.filter(Boolean).join(' ');
  if (params.destinationId) q.destinationId = params.destinationId;
  if (params.minPrice != null) q.minPrice = params.minPrice;
  if (params.maxPrice != null) q.maxPrice = params.maxPrice;
  if (params.minRating != null) q.minRating = params.minRating;
  if (params.page != null) q.page = params.page;
  if (params.size != null) q.size = params.size;
  return q;
}

// Helper: chuẩn hóa response phân trang của Spring (Page<T>)
// Backend trả { content, totalElements, totalPages, ... } hoặc { items, total, ... } hoặc mảng thuần.
function unwrapPaged(payload) {
  if (Array.isArray(payload)) return { items: payload, total: payload.length };
  if (payload && Array.isArray(payload.content)) {
    return {
      items: payload.content,
      total: payload.totalElements ?? payload.content.length,
      page: payload.number ?? 0,
      size: payload.size ?? payload.content.length,
    };
  }
  if (payload && Array.isArray(payload.items)) {
    return {
      items: payload.items,
      total: payload.total ?? payload.items.length,
      page: payload.page ?? 0,
      size: payload.size ?? payload.items.length,
    };
  }
  return { items: [], total: 0 };
}

// Helper: chuẩn hóa 1 Service object từ backend
// - Backend Spring mặc định serialize bằng snake_case (public_id, original_price, ...)
// - FE dùng camelCase (publicId, originalPrice, ...)
// - Alias publicId → id để các trang FE không phải đổi code
const SNAKE_TO_CAMEL = {
  public_id: 'publicId',
  partner_id: 'partnerId',
  partner_name: 'partnerName',
  partner_public_id: 'partnerPublicId',
  destination_id: 'destinationId',
  destination_name: 'destinationName',
  short_description: 'shortDescription',
  original_price: 'originalPrice',
  discount_percent: 'discountPercent',
  review_count: 'reviewCount',
  view_count: 'viewCount',
  max_guests: 'maxGuests',
  pickup_info: 'pickupInfo',
  cancellation_policy: 'cancellationPolicy',
  category_extra: 'categoryExtra',
  origin_city: 'originCity',
  destination_city: 'destinationCity',
  departure_time: 'departureTime',
  arrival_time: 'arrivalTime',
  reject_reason: 'rejectReason',
  submitted_at: 'submittedAt',
  approved_at: 'approvedAt',
  approved_by: 'approvedBy',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
};

function snakeToCamelKeys(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(snakeToCamelKeys);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const camelKey = SNAKE_TO_CAMEL[k] || k;
    out[camelKey] = snakeToCamelKeys(v);
  }
  return out;
}

function normalizeService(s) {
  const normalized = snakeToCamelKeys(s);
  // FE luôn dùng `id` là publicId (UUID) - dùng cho route, cart, payment
  // Backend trả cả `id` (numeric internal) và `public_id` - ta ưu tiên publicId
  if (normalized && normalized.publicId) {
    normalized.id = normalized.publicId;
  }
  return normalized;
}

function normalizeServices(arr) {
  if (!Array.isArray(arr)) return arr;
  return arr.map(normalizeService);
}

export const searchService = {
  async searchHotels(params = {}) {
    if (USE_MOCK) {
      await delay(800);
      let results = [...mockHotels];
      if (params.location) results = results.filter((h) => h.location.toLowerCase().includes(params.location.toLowerCase()));
      if (params.minPrice) results = results.filter((h) => h.price >= params.minPrice);
      if (params.maxPrice) results = results.filter((h) => h.price <= params.maxPrice);
      if (params.minRating) results = results.filter((h) => h.rating >= params.minRating);
      return { success: true, data: results };
    }
    // Backend: GET /services?type=hotel&q=…
    const res = await call(() => apiClient.get('/services', { params: buildServiceQuery(params, 'hotel') }));
    if (res.success) {
      const { items } = unwrapPaged(res.data);
      return { success: true, data: normalizeServices(items) };
    }
    return res;
  },

  async searchTours(params = {}) {
    if (USE_MOCK) {
      await delay(800);
      let results = [...mockTours];
      if (params.location) results = results.filter((t) => t.location.toLowerCase().includes(params.location.toLowerCase()));
      return { success: true, data: results };
    }
    const res = await call(() => apiClient.get('/services', { params: buildServiceQuery(params, 'tour') }));
    if (res.success) {
      const { items } = unwrapPaged(res.data);
      return { success: true, data: normalizeServices(items) };
    }
    return res;
  },

  async searchCombos(params = {}) {
    if (USE_MOCK) {
      await delay(800);
      return { success: true, data: mockCombos };
    }
    const res = await call(() => apiClient.get('/services', { params: buildServiceQuery(params, 'combo') }));
    if (res.success) {
      const { items } = unwrapPaged(res.data);
      return { success: true, data: normalizeServices(items) };
    }
    return res;
  },

  async getDestinations() {
    if (USE_MOCK) {
      await delay(500);
      return { success: true, data: mockDestinations };
    }
    // Backend: GET /destinations → mảng
    const res = await call(() => apiClient.get('/destinations'));
    if (res.success) {
      return {
        success: true,
        data: Array.isArray(res.data) ? res.data.map(snakeToCamelKeys) : [],
      };
    }
    return res;
  },

  async getBanners() {
    if (USE_MOCK) {
      await delay(500);
      return { success: true, data: mockBanners };
    }
    const res = await call(() => apiClient.get('/banners'));
    if (res.success) {
      return {
        success: true,
        data: Array.isArray(res.data) ? res.data.map(snakeToCamelKeys) : [],
      };
    }
    return res;
  },

  async getFeaturedServices() {
    if (USE_MOCK) {
      await delay(600);
      return {
        success: true,
        data: {
          hotels: mockHotels.filter((h) => h.featured),
          tours: mockTours.filter((t) => t.featured),
          combos: mockCombos.filter((c) => c.featured),
        },
      };
    }
    // Backend: GET /services/featured → mảng 10 service nổi bật
    const res = await call(() => apiClient.get('/services/featured'));
    if (res.success) {
      const list = normalizeServices(Array.isArray(res.data) ? res.data : []);
      return {
        success: true,
        data: {
          hotels: list.filter((s) => s.type === 'hotel'),
          tours: list.filter((s) => s.type === 'tour'),
          combos: list.filter((s) => s.type === 'combo'),
          all: list,
        },
      };
    }
    return res;
  },
};

// ============ TOUR SERVICES ============
export const tourService = {
  async getTourById(id) {
    if (USE_MOCK) {
      await delay(600);
      const tour = mockTours.find((t) => t.id === id);
      if (tour) return { success: true, data: tour };
      return { success: false, error: 'Tour not found' };
    }
    const res = await call(() => apiClient.get(`/services/${id}`));
    if (res.success) res.data = normalizeService(res.data);
    return res;
  },
};

// ============ TRANSPORT SERVICES (Máy bay, Tàu, Xe) ============
function filterTransport(list, params = {}) {
  let result = [...list];
  if (params.origin) {
    result = result.filter(
      (t) => t.originCity?.toLowerCase().includes(params.origin.toLowerCase()) ||
             t.origin?.toLowerCase() === params.origin.toLowerCase()
    );
  }
  if (params.destination) {
    result = result.filter(
      (t) => t.destinationCity?.toLowerCase().includes(params.destination.toLowerCase()) ||
             t.destination?.toLowerCase() === params.destination.toLowerCase()
    );
  }
  if (params.search) {
    const q = params.search.toLowerCase();
    result = result.filter(
      (t) =>
        t.airline?.toLowerCase().includes(q) ||
        t.operator?.toLowerCase().includes(q) ||
        t.trainName?.toLowerCase().includes(q) ||
        t.busName?.toLowerCase().includes(q) ||
        t.originCity?.toLowerCase().includes(q) ||
        t.destinationCity?.toLowerCase().includes(q)
    );
  }
  return result;
}

export const flightService = {
  async searchFlights(params = {}) {
    if (USE_MOCK) {
      await delay(700);
      return { success: true, data: filterTransport(mockFlights, params) };
    }
    // Backend: GET /services?type=flight&q=…
    const res = await call(() => apiClient.get('/services', { params: buildServiceQuery(params, 'flight') }));
    if (res.success) {
      const { items } = unwrapPaged(res.data);
      return { success: true, data: normalizeServices(items) };
    }
    return res;
  },

  async getFlightById(id) {
    if (USE_MOCK) {
      await delay(400);
      const flight = mockFlights.find((f) => f.id === id);
      if (!flight) return { success: false, error: 'Flight not found' };
      return { success: true, data: flight };
    }
    const res = await call(() => apiClient.get(`/services/${id}`));
    if (res.success) res.data = normalizeService(res.data);
    return res;
  },

  async getFeaturedFlights() {
    if (USE_MOCK) {
      await delay(400);
      return { success: true, data: mockFlights.filter((f) => f.featured) };
    }
    const res = await call(() => apiClient.get('/services/featured', { params: { type: 'flight' } }));
    if (res.success) return { success: true, data: normalizeServices(Array.isArray(res.data) ? res.data.filter((s) => s.type === 'flight') : []) };
    return res;
  },
};

export const trainService = {
  async searchTrains(params = {}) {
    if (USE_MOCK) {
      await delay(700);
      return { success: true, data: filterTransport(mockTrains, params) };
    }
    const res = await call(() => apiClient.get('/services', { params: buildServiceQuery(params, 'train') }));
    if (res.success) {
      const { items } = unwrapPaged(res.data);
      return { success: true, data: normalizeServices(items) };
    }
    return res;
  },

  async getTrainById(id) {
    if (USE_MOCK) {
      await delay(400);
      const train = mockTrains.find((t) => t.id === id);
      if (!train) return { success: false, error: 'Train not found' };
      return { success: true, data: train };
    }
    const res = await call(() => apiClient.get(`/services/${id}`));
    if (res.success) res.data = normalizeService(res.data);
    return res;
  },

  async getFeaturedTrains() {
    if (USE_MOCK) {
      await delay(400);
      return { success: true, data: mockTrains.filter((t) => t.featured) };
    }
    const res = await call(() => apiClient.get('/services/featured', { params: { type: 'train' } }));
    if (res.success) return { success: true, data: normalizeServices(Array.isArray(res.data) ? res.data.filter((s) => s.type === 'train') : []) };
    return res;
  },
};

export const busService = {
  async searchBuses(params = {}) {
    if (USE_MOCK) {
      await delay(700);
      return { success: true, data: filterTransport(mockBuses, params) };
    }
    const res = await call(() => apiClient.get('/services', { params: buildServiceQuery(params, 'bus') }));
    if (res.success) {
      const { items } = unwrapPaged(res.data);
      return { success: true, data: normalizeServices(items) };
    }
    return res;
  },

  async getBusById(id) {
    if (USE_MOCK) {
      await delay(400);
      const bus = mockBuses.find((b) => b.id === id);
      if (!bus) return { success: false, error: 'Bus not found' };
      return { success: true, data: bus };
    }
    const res = await call(() => apiClient.get(`/services/${id}`));
    if (res.success) res.data = normalizeService(res.data);
    return res;
  },

  async getFeaturedBuses() {
    if (USE_MOCK) {
      await delay(400);
      return { success: true, data: mockBuses.filter((b) => b.featured) };
    }
    const res = await call(() => apiClient.get('/services/featured', { params: { type: 'bus' } }));
    if (res.success) return { success: true, data: normalizeServices(Array.isArray(res.data) ? res.data.filter((s) => s.type === 'bus') : []) };
    return res;
  },
};

// ============ ACTIVITY SERVICES ============
export const activityService = {
  async getActivityById(id) {
    if (USE_MOCK) {
      await delay(600);
      const activity = mockActivities.find((a) => a.id === id);
      if (activity) return { success: true, data: activity };
      return { success: false, error: 'Activity not found' };
    }
    const res = await call(() => apiClient.get(`/services/${id}`));
    if (res.success) res.data = normalizeService(res.data);
    return res;
  },
};

// ============ HOTEL SERVICES ============
export const hotelService = {
  async getHotelById(id) {
    if (USE_MOCK) {
      await delay(600);
      const hotel = mockHotels.find((h) => h.id === id);
      if (hotel) return { success: true, data: hotel };
      return { success: false, error: 'Hotel not found' };
    }
    const res = await call(() => apiClient.get(`/services/${id}`));
    if (res.success) res.data = normalizeService(res.data);
    return res;
  },

  async getHotelRooms(hotelId, _checkIn, _checkOut) {
    if (USE_MOCK) {
      await delay(600);
      return {
        success: true,
        data: [
          {
            id: 'room-1',
            type: 'Standard',
            price: 1200000,
            maxGuests: 2,
            beds: 1,
            bedType: 'Giường đôi',
            amenities: ['TV', 'AC', 'Wifi'],
            available: 5,
          },
          {
            id: 'room-2',
            type: 'Deluxe',
            price: 1800000,
            maxGuests: 2,
            beds: 1,
            bedType: 'Giường King',
            amenities: ['TV', 'AC', 'Wifi', 'Minibar', 'Balcony'],
            available: 3,
          },
          {
            id: 'room-3',
            type: 'Suite',
            price: 2800000,
            maxGuests: 4,
            beds: 2,
            bedType: '2 Giường King',
            amenities: ['TV', 'AC', 'Wifi', 'Minibar', 'Balcony', 'Jacuzzi'],
            available: 2,
          },
        ],
      };
    }
    // Backend: GET /services/{publicId}/rooms (công khai, dùng publicId UUID)
    return call(() => apiClient.get(`/services/${hotelId}/rooms`));
  },

  async getRoomAvailability(hotelId, roomId, from, to) {
    return call(() => apiClient.get(
      `/services/${hotelId}/rooms/${roomId}/availability`,
      { params: { from, to } },
    ));
  },

  async getHotelReviews(hotelId, page = 1, limit = 10) {
    if (USE_MOCK) {
      await delay(500);
      const reviews = [];
      return {
        success: true,
        data: {
          reviews,
          total: reviews.length,
          page,
          limit,
        },
      };
    }
    // Backend: gọi tới reviews endpoint (nếu có)
    return call(() => apiClient.get(`/services/${hotelId}/reviews`, { params: { page, limit } }))
      .then((res) => {
        if (res.success) {
          const data = Array.isArray(res.data) ? { reviews: res.data, total: res.data.length } : res.data;
          return { success: true, data };
        }
        return { success: true, data: { reviews: [], total: 0 } };
      })
      .catch(() => ({ success: true, data: { reviews: [], total: 0 } }));
  },
};

// ============ BOOKING SERVICES (real — gọi thẳng BE /orders) ============
// Re-export từ bookingService.js (đã chuẩn hoá: id, publicId, paymentStatus, ...).
// Pages import từ '../../services/api' hoặc '../../services/bookingService' đều dùng được.
export { bookingService } from './bookingService.js';

// ============ PAYMENT SERVICES (real — gọi thẳng BE /payments) ============
export { paymentService } from './paymentService.js';

// ============ REVIEW SERVICES ============
export const reviewService = {
  async createReview(reviewData) {
    if (USE_MOCK) {
      await delay(800);
      return {
        success: true,
        data: {
          id: 'review-' + Date.now(),
          ...reviewData,
          createdAt: new Date().toISOString(),
        },
      };
    }
    return call(() => apiClient.post('/reviews', reviewData));
  },

  async getServiceReviews(serviceId, page = 1, limit = 10) {
    if (USE_MOCK) {
      await delay(500);
      const reviews = [];
      return {
        success: true,
        data: {
          reviews,
          total: reviews.length,
          average: 0,
        },
      };
    }
    return call(() => apiClient.get(`/services/${serviceId}/reviews`, { params: { page, limit } }));
  },

  /** Lấy danh sách review của user hiện tại (cho /my-reviews page) */
  async getMyReviews() {
    return call(() => apiClient.get('/reviews/me'));
  },

  /** Xoá review của chính user (theo publicId) */
  async deleteMyReview(publicId) {
    return call(() => apiClient.delete(`/reviews/${publicId}`));
  },

  // ========== ADMIN: Quản lý đánh giá ==========
  async getAllReviews(params = {}) {
    if (USE_MOCK) {
      await delay(400);
      const list = loadCollection(STORAGE_KEYS.reviews, []);
      // enrich thêm serviceName + serviceType
      const services = [
        ...mockHotels.map((h) => ({ ...h, serviceType: 'hotel' })),
        ...mockTours.map((t) => ({ ...t, serviceType: 'tour' })),
        ...mockActivities.map((a) => ({ ...a, serviceType: 'activity' })),
        ...mockCombos.map((c) => ({ ...c, serviceType: 'combo' })),
      ];
      const svcMap = Object.fromEntries(services.map((s) => [s.id, s]));
      let enriched = list.map((r) => ({
        ...r,
        serviceName: svcMap[r.serviceId]?.name || 'Dịch vụ',
        serviceType: svcMap[r.serviceId]?.serviceType || '',
        status: r.status || 'approved', // approved | hidden | spam
      }));
      if (params.status && params.status !== 'all') {
        enriched = enriched.filter((r) => r.status === params.status);
      }
      if (params.rating) {
        enriched = enriched.filter((r) => r.rating === Number(params.rating));
      }
      if (params.search) {
        const q = params.search.toLowerCase();
        enriched = enriched.filter(
          (r) =>
            r.userName?.toLowerCase().includes(q) ||
            r.comment?.toLowerCase().includes(q) ||
            r.serviceName?.toLowerCase().includes(q)
        );
      }
      enriched.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
      const stats = {
        total: list.length,
        approved: list.filter((r) => (r.status || 'approved') === 'approved').length,
        hidden: list.filter((r) => r.status === 'hidden').length,
        spam: list.filter((r) => r.status === 'spam').length,
        avgRating: list.length
          ? Number((list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1))
          : 0,
      };
      return { success: true, data: { reviews: enriched, stats } };
    }
    return call(() => apiClient.get('/admin/reviews', { params }));
  },

  async updateReviewStatus(reviewId, status) {
    if (USE_MOCK) {
      await delay(400);
      const list = loadCollection(STORAGE_KEYS.reviews, []);
      const idx = list.findIndex((r) => r.id === reviewId);
      if (idx === -1) return { success: false, error: 'Review not found' };
      list[idx] = { ...list[idx], status, updatedAt: new Date().toISOString() };
      saveCollection(STORAGE_KEYS.reviews, list);
      return { success: true, data: list[idx] };
    }
    return call(() => apiClient.put(`/admin/reviews/${reviewId}/status`, { status }));
  },

  async deleteReview(reviewId) {
    if (USE_MOCK) {
      await delay(400);
      const list = loadCollection(STORAGE_KEYS.reviews, []);
      const updated = list.filter((r) => r.id !== reviewId);
      saveCollection(STORAGE_KEYS.reviews, updated);
      return { success: true };
    }
    return call(() => apiClient.delete(`/admin/reviews/${reviewId}`));
  },

  // ========== PARTNER: Phản hồi đánh giá cho dịch vụ của mình ==========
  async getPartnerReviews(partnerId, params = {}) {
    if (USE_MOCK) {
      await delay(400);
      const services = [
        ...mockHotels.filter((h) => h.partnerId === partnerId).map((h) => ({ ...h, serviceType: 'hotel' })),
        ...mockTours.filter((t) => t.partnerId === partnerId).map((t) => ({ ...t, serviceType: 'tour' })),
        ...mockActivities.filter((a) => a.partnerId === partnerId).map((a) => ({ ...a, serviceType: 'activity' })),
        ...mockCombos.filter((c) => c.partnerId === partnerId).map((c) => ({ ...c, serviceType: 'combo' })),
      ];
      const serviceIds = new Set(services.map((s) => s.id));
      const svcMap = Object.fromEntries(services.map((s) => [s.id, s]));
      const list = loadCollection(STORAGE_KEYS.reviews, []);
      let reviews = list
        .filter((r) => serviceIds.has(r.serviceId))
        .map((r) => ({
          ...r,
          serviceName: svcMap[r.serviceId]?.name || 'Dịch vụ',
          serviceType: svcMap[r.serviceId]?.serviceType || '',
        }));
      if (params.status === 'replied') {
        reviews = reviews.filter((r) => r.partnerReply);
      } else if (params.status === 'pending') {
        reviews = reviews.filter((r) => !r.partnerReply);
      } else if (params.rating) {
        reviews = reviews.filter((r) => r.rating === Number(params.rating));
      }
      if (params.search) {
        const q = params.search.toLowerCase();
        reviews = reviews.filter(
          (r) =>
            r.userName?.toLowerCase().includes(q) ||
            r.comment?.toLowerCase().includes(q) ||
            r.serviceName?.toLowerCase().includes(q)
        );
      }
      reviews.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
      const stats = {
        total: reviews.length,
        replied: reviews.filter((r) => r.partnerReply).length,
        pending: reviews.filter((r) => !r.partnerReply).length,
        avgRating: reviews.length
          ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
          : 0,
      };
      return { success: true, data: { reviews, stats } };
    }
    return call(() => apiClient.get(`/partner/reviews`, { params }));
  },

  async replyToReview(reviewId, replyText) {
    if (USE_MOCK) {
      await delay(500);
      const list = loadCollection(STORAGE_KEYS.reviews, []);
      const idx = list.findIndex((r) => r.id === reviewId);
      if (idx === -1) return { success: false, error: 'Review not found' };
      const now = new Date().toISOString();
      list[idx] = {
        ...list[idx],
        partnerReply: {
          text: replyText,
          repliedAt: now,
        },
      };
      saveCollection(STORAGE_KEYS.reviews, list);
      return { success: true, data: list[idx] };
    }
    return call(() => apiClient.post(`/partner/reviews/${reviewId}/reply`, { reply: replyText }));
  },

  async deletePartnerReply(reviewId) {
    if (USE_MOCK) {
      await delay(400);
      const list = loadCollection(STORAGE_KEYS.reviews, []);
      const idx = list.findIndex((r) => r.id === reviewId);
      if (idx === -1) return { success: false, error: 'Review not found' };
      const updated = { ...list[idx] };
      delete updated.partnerReply;
      list[idx] = updated;
      saveCollection(STORAGE_KEYS.reviews, list);
      return { success: true };
    }
    return call(() => apiClient.delete(`/partner/reviews/${reviewId}/reply`));
  },
};

// ============ PUBLIC SERVICES (Dịch vụ công khai - không cần auth) ============
export const publicService = {
  // Banners - lấy banners cho trang chủ
  async getBanners() {
    const res = await call(() => apiClient.get('/banners'));
    if (res.success) res.data = Array.isArray(res.data) ? res.data.map(snakeToCamelKeys) : [];
    return res;
  },

  // Promotions - lấy khuyến mãi cho trang chủ
  async getPromotions() {
    const res = await call(() => apiClient.get('/promotions'));
    if (res.success) res.data = Array.isArray(res.data) ? res.data.map(snakeToCamelKeys) : [];
    return res;
  },

  // Destinations - lấy điểm đến
  async getDestinations() {
    const res = await call(() => apiClient.get('/destinations'));
    if (res.success) res.data = Array.isArray(res.data) ? res.data.map(snakeToCamelKeys) : [];
    return res;
  },

  // Services - tìm kiếm dịch vụ
  async getServices(params = {}) {
    const res = await call(() => apiClient.get('/services', { params }));
    if (res.success) {
      const { items } = unwrapPaged(res.data);
      res.data = normalizeServices(items);
    }
    return res;
  },

  // Featured services - dịch vụ nổi bật
  async getFeaturedServices() {
    const res = await call(() => apiClient.get('/services/featured'));
    if (res.success) res.data = normalizeServices(Array.isArray(res.data) ? res.data : []);
    return res;
  },

  // Service detail
  async getServiceDetail(publicId) {
    const res = await call(() => apiClient.get(`/services/${publicId}`));
    if (res.success) res.data = normalizeService(res.data);
    return res;
  },

  // Travel Guides
  async getGuides(params = {}) {
    const res = await call(() => apiClient.get('/guides', { params }));
    if (!res.success) return res;
    const raw = res.data;
    const items = raw?.content || raw?.items || (Array.isArray(raw) ? raw : []);
    return { success: true, data: items.map(normalizeGuideFromBE) };
  },

  async getGuideDetail(publicIdOrSlug) {
    const res = await call(() => apiClient.get(`/guides/${encodeURIComponent(publicIdOrSlug)}`));
    if (!res.success) return res;
    return { success: true, data: normalizeGuideFromBE(res.data) };
  },

  async getGuideList(params = {}) {
    // Public endpoint — chỉ trả published guides, không cần auth
    const beParams = {
      page: params.page || 0,
      size: params.size || 50,
    };
    if (params.categoryId != null) beParams.categoryId = params.categoryId;
    const res = await call(() => apiClient.get('/guides', { params: beParams }));
    if (!res.success) return res;
    const raw = res.data;
    const items = raw?.content || raw?.items || (Array.isArray(raw) ? raw : []);
    return { success: true, data: items.map(normalizeGuideFromBE) };
  },

  async getGuideCategories() {
    const res = await call(() => apiClient.get('/guide-categories'));
    if (!res.success) return res;
    // Map sang FE shape { id, code, label, icon, color } để UI sidebar dùng
    const raw = Array.isArray(res.data) ? res.data : [];
    return {
      success: true,
      data: raw.map((c) => ({
        id: c.id,
        code: c.code,
        label: c.label,
        icon: c.icon || '📝',
        color: c.color || 'bg-gray-100 text-gray-700',
      })),
    };
  },

  async getPopularTags() {
    const res = await call(() => apiClient.get('/popular-tags'));
    if (!res.success) return res;
    // BE trả về PopularTag[] (object {code, label}) — FE dùng string tag name
    const list = Array.isArray(res.data) ? res.data : [];
    return { success: true, data: list.map((t) => (typeof t === 'string' ? t : (t.label || t.code))) };
  },
};

// ============ AI TRAVEL ASSISTANT ============
// Khóa nhà cung cấp AI chỉ tồn tại ở backend; frontend chỉ gửi hội thoại.
export const aiService = {
  async chat(message, history = []) {
    return call(() => apiClient.post('/ai/chat', { message, history }));
  },
};

// ============ ADDON SERVICES (catalog dịch vụ cộng thêm) ============
/** Backend trả List trực tiếp — call() bọc thành { success, data: [...] }. */
export const addonService = {
  /** Public: list active (hỗ trợ ?category=transport | guide | ...). */
  async list(params = {}) {
    return call(() => apiClient.get('/addon-services', { params }));
  },
  /** Public: top 8 nổi bật. */
  async featured() {
    return call(() => apiClient.get('/addon-services/featured'));
  },
  /** Public: chi tiết theo publicId. */
  async get(publicId) {
    return call(() => apiClient.get(`/addon-services/${publicId}`));
  },

  // ============ Admin ============
  /** Admin: list toàn bộ (kể cả inactive). */
  async adminList() {
    return call(() => apiClient.get('/admin/addon-services'));
  },
  /** Admin: tạo mới. */
  async adminCreate(body) {
    return call(() => apiClient.post('/admin/addon-services', body));
  },
  /** Admin: cập nhật. */
  async adminUpdate(publicId, body) {
    return call(() => apiClient.put(`/admin/addon-services/${publicId}`, body));
  },
  /** Admin: xoá. */
  async adminDelete(publicId) {
    return call(() => apiClient.delete(`/admin/addon-services/${publicId}`));
  },
};

// ============ USER SERVICES ============
export const userService = {
  async uploadAvatar(file) {
    const form = new FormData();
    form.append('file', file);
    return call(() => apiClient.put('/users/me/avatar', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }));
  },
  /**
   * Lấy profile hiện tại từ backend.
   * Backend: GET /users/me → UserMe record { publicId, fullName, email, phone,
   *         avatarUrl, role, status, emailVerified, phoneVerified, lastLoginAt,
   *         profileCompleted, dateOfBirth, address, gender }
   */
  async getProfile() {
    if (USE_MOCK) {
      await delay(500);
      return { success: true, data: mockUsers[0] };
    }
    try {
      const res = await apiClient.get('/users/me');
      const raw = normalize(res.data);
      if (raw.success) {
        const u = raw.data || {};
        return {
          success: true,
          data: {
            publicId: u.publicId,
            fullName: u.fullName,
            name: u.fullName,
            email: u.email,
            phone: u.phone,
            avatarUrl: u.avatarUrl,
            avatar: u.avatarUrl,
            role: u.role,
            status: u.status,
            profileCompleted: u.profileCompleted !== false,
            dateOfBirth: u.dateOfBirth || null,
            address: u.address || '',
            gender: u.gender || '',
          },
        };
      }
      return raw;
    } catch (err) {
      return normalizeError(err);
    }
  },

  /**
   * Cập nhật profile (PUT /users/me).
   * Backend: PUT /users/me { fullName?, phone?, dateOfBirth?, address?, gender? }
   */
  async updateProfile(data) {
    if (USE_MOCK) {
      await delay(800);
      return { success: true, data: { ...mockUsers[0], ...data } };
    }
    try {
      const res = await apiClient.put('/users/me', {
        fullName: data.fullName || data.name || null,
        phone: data.phone || null,
        dateOfBirth: data.dateOfBirth || null,
        address: data.address || null,
        gender: data.gender || null,
      });
      const raw = normalize(res.data);
      if (raw.success) {
        const u = raw.data || {};
        return {
          success: true,
          data: {
            publicId: u.publicId,
            fullName: u.fullName,
            name: u.fullName,
            email: u.email,
            phone: u.phone,
            avatarUrl: u.avatarUrl,
            avatar: u.avatarUrl,
            role: u.role,
            status: u.status,
            profileCompleted: u.profileCompleted !== false,
            dateOfBirth: u.dateOfBirth || null,
            address: u.address || '',
            gender: u.gender || '',
          },
        };
      }
      return raw;
    } catch (err) {
      return normalizeError(err);
    }
  },

  async changePassword(oldPassword, newPassword) {
    if (USE_MOCK) {
      await delay(800);
      return { success: true, message: 'Password changed successfully' };
    }
    return call(() => apiClient.post('/auth/password/change', { oldPassword, newPassword }));
  },

  async getFavorites() {
    if (USE_MOCK) {
      await delay(500);
      return {
        success: true,
        data: mockHotels.filter(h => h.featured),
      };
    }
    // Backend FavoriteController: GET /favorites/me → List<ServiceEntity>
    const res = await call(() => apiClient.get('/favorites/me'));
    if (res?.success && Array.isArray(res.data)) {
      // Map ServiceEntity (snake_case) → camelCase cho FE dùng
      const mapped = res.data.map((s) => ({
        ...s,
        // ServiceEntity có 'publicId' và 'type' (lowercase enum)
        id: s.publicId || s.id,
        publicId: s.publicId,
        serviceType: (s.type || s.service_type || 'hotel').toLowerCase(),
        originalPrice: s.originalPrice || s.original_price,
        discount: s.discountPercent || s.discount_percent || 0,
        reviewCount: s.reviewCount || s.review_count || 0,
        rating: Number(s.rating || 0),
      }));
      return { ...res, data: mapped };
    }
    return res;
  },

  async addFavorite(serviceId) {
    if (USE_MOCK) {
      await delay(300);
      return { success: true };
    }
    // Backend: POST /favorites/{servicePublicId}
    return call(() => apiClient.post(`/favorites/${encodeURIComponent(serviceId)}`));
  },

  async removeFavorite(serviceId) {
    if (USE_MOCK) {
      await delay(300);
      return { success: true };
    }
    // Backend: DELETE /favorites/{servicePublicId}
    return call(() => apiClient.delete(`/favorites/${encodeURIComponent(serviceId)}`));
  },
};

// ============ PARTNER SERVICES ============
export const partnerService = {
  async register(data) {
    return this.submitRegistration(data);
  },

  /** Đăng ký đối tác mới — POST /partners/register */
  async submitRegistration(data) {
    if (USE_MOCK) {
      await delay(1000);
      return {
        success: true,
        data: {
          id: 'partner-' + Date.now(),
          ...data,
          status: 'pending',
          createdAt: new Date().toISOString(),
        },
      };
    }
    const res = await call(() => apiClient.post('/partners/register', data));
    return res;
  },

  /** Lấy thông tin partner của tài khoản đang đăng nhập (numeric id, publicId, ...) */
  async getCurrentPartner() {
    return call(() => apiClient.get('/partner/me'));
  },

  async updateCurrentPartner(profile) {
    return call(() => apiClient.put('/partner/me', profile));
  },

  async getAnalytics(days) {
    return call(() => apiClient.get('/partner/analytics', { params: { days } }));
  },

  async getDashboard() {
    if (USE_MOCK) {
      await delay(600);
      return {
        success: true,
        data: {
          totalRevenue: 156000000,
          totalOrders: 45,
          pendingOrders: 3,
          averageRating: 4.6,
          revenueGrowth: 12.5,
          recentOrders: mockOrders.slice(0, 5),
        },
      };
    }
    return call(() => apiClient.get('/partner/dashboard'));
  },

  async getServices(partnerId) {
    if (USE_MOCK) {
      await delay(600);
      return {
        success: true,
        data: mockHotels.filter(h => h.partnerId === partnerId),
      };
    }
    // Backend: GET /partner/services returns services của partner đang đăng nhập
    // (partnerId được lấy từ auth principal nên không cần truyền)
    const url = partnerId ? `/partner/${partnerId}/services` : `/partner/services`;
    const res = await call(() => apiClient.get(url));
    if (res.success) res.data = normalizeServices(Array.isArray(res.data) ? res.data : []);
    return res;
  },

  async createService(serviceData) {
    if (USE_MOCK) {
      await delay(1000);
      return {
        success: true,
        data: {
          id: 'service-' + Date.now(),
          ...serviceData,
          status: 'pending',
          createdAt: new Date().toISOString(),
        },
      };
    }
    return call(() => apiClient.post('/partner/services', serviceData));
  },

  async updateService(serviceId, data) {
    if (USE_MOCK) {
      await delay(800);
      return { success: true, data: { id: serviceId, ...data } };
    }
    return call(() => apiClient.put(`/partner/services/${serviceId}`, data));
  },

  async deleteService(serviceId) {
    if (USE_MOCK) {
      await delay(500);
      return { success: true };
    }
    return call(() => apiClient.delete(`/partner/services/${serviceId}`));
  },

  async getRevenueReport(params) {
    if (USE_MOCK) {
      await delay(800);
      return {
        success: true,
        data: mockStats.revenue,
      };
    }
    return call(() => apiClient.get('/partner/revenue', { params }));
  },

  // ============ PAYOUT REQUESTS (Yêu cầu rút tiền) ============
  async getPayouts(partnerId) {
    if (USE_MOCK) {
      await delay(300);
      const key = `vintravel:payouts_${partnerId}`;
      const list = loadCollection(key, []);
      return {
        success: true,
        data: list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      };
    }
    return call(() => apiClient.get('/partner/payouts'));
  },

  async createPayoutRequest(partnerId, data) {
    if (USE_MOCK) {
      await delay(500);
      const key = `vintravel:payouts_${partnerId}`;
      const list = loadCollection(key, []);
      const newReq = {
        id: `payout-${Date.now()}`,
        partnerId,
        amount: data.amount,
        method: data.method || 'bank_transfer',
        bankName: data.bankName,
        accountNumber: data.accountNumber,
        accountHolder: data.accountHolder,
        note: data.note || '',
        status: 'pending',
        createdAt: new Date().toISOString(),
        processedAt: null,
        adminNote: '',
        transactionId: null,
      };
      const updated = [newReq, ...list];
      saveCollection(key, updated);
      return { success: true, data: newReq };
    }
    return call(() => apiClient.post('/partner/payouts', data));
  },

  async getPayoutBalance(partnerId) {
    if (USE_MOCK) {
      await delay(200);
      const key = `vintravel:payouts_${partnerId}`;
      const list = loadCollection(key, []);
      const totalWithdrawn = list.filter(r => r.status === 'completed').reduce((s, r) => s + r.amount, 0);
      const pending = list.filter(r => r.status === 'pending').reduce((s, r) => s + r.amount, 0);
      const processing = list.filter(r => ['approved', 'processing'].includes(r.status)).reduce((s, r) => s + r.amount, 0);
      const mockRevenue = 156000000;
      return {
        success: true,
        data: {
          availableBalance: mockRevenue - totalWithdrawn - pending - processing,
          totalWithdrawn,
          pending,
          processing,
          totalRevenue: mockRevenue,
        },
      };
    }
    return call(() => apiClient.get('/partner/payouts/balance'));
  },

  // Notification endpoints are shared for every authenticated role.
  async getNotifications(params = {}) {
    return call(() => apiClient.get('/notifications/me', { params }));
  },

  async markNotificationRead(id) {
    return call(() => apiClient.post(`/notifications/${id}/read`));
  },

  async markAllNotificationsRead() {
    return call(() => apiClient.post('/notifications/read-all'));
  },
};

// ============ ADMIN SERVICES ============

// ===== Travel Guide BE helpers =====
// BE TravelGuide entity có: tagsJson, galleryJson, sectionsJson (TEXT JSON),
// categoryId (Long FK), authorId/Name/Avatar. FE form dùng flat fields.
// Helpers để chuyển đổi 2 chiều.
//
// QUAN TRỌNG: BE Jackson config dùng SNAKE_CASE (JacksonConfig), nên khi gửi
// request body phải dùng snake_case: tags_json, gallery_json, sections_json,
// hero_image, category_id, author_id, author_name, author_avatar, read_time, published_at.
function guideToBEBody(data) {
  if (!data) return data;
  const body = {};
  // Array → JSON string (BE lưu TEXT JSON)
  if (Array.isArray(data.tags)) body.tags_json = JSON.stringify(data.tags);
  if (Array.isArray(data.gallery)) body.gallery_json = JSON.stringify(data.gallery);
  if (Array.isArray(data.sections)) body.sections_json = JSON.stringify(data.sections);
  // categoryId: nếu FE đang giữ `category` (string code) thì map qua id lookup từ cache.
  if (data.categoryId != null) {
    body.category_id = Number(data.categoryId) || null;
  } else if (data.category) {
    const cached = _guideCategoryCache.find(
      (c) => c.code === data.category || c.id === data.category || String(c.id) === String(data.category)
    );
    if (cached) body.category_id = Number(cached.id) || null;
  }
  // Author: nếu có object author thì set thành author_name/author_avatar
  if (data.author && typeof data.author === 'object') {
    if (data.author.name) body.author_name = data.author.name;
    if (data.author.avatar) body.author_avatar = data.author.avatar;
  }
  // Các field phẳng còn lại
  if (data.title != null) body.title = data.title;
  if (data.slug != null) body.slug = data.slug;
  if (data.excerpt != null) body.excerpt = data.excerpt;
  if (data.heroImage != null) body.hero_image = data.heroImage;
  if (data.status != null) body.status = data.status;
  if (data.featured != null) body.featured = !!data.featured;
  if (data.readTime != null) body.read_time = Number(data.readTime) || 5;
  // BE LocalDateTime cần ISO format đầy đủ. FE có thể gửi "2026-10-01" (date input)
  // — convert sang LocalDateTime bằng cách thêm "T00:00:00".
  if (data.publishedAt != null) {
    const pa = String(data.publishedAt);
    body.published_at = /^\d{4}-\d{2}-\d{2}$/.test(pa) ? `${pa}T00:00:00` : pa;
  }

  return body;
}

// BE GuideDTO → FE shape
// BE trả về raw TravelGuide entity (admin endpoints) HOẶC GuideDTO (admin/{id} nếu có).
// Entity có: id(Long), publicId, slug, title, excerpt, categoryId, categoryCode, categoryLabel,
// tagsJson/galleryJson/sectionsJson (TEXT), authorId/Name/Avatar, featured, status, publishedAt.
// DTO có: cùng + tags[]/gallery[]/sections[]/author{name,avatar} đã parse.
// Function này handle cả 2: nếu là entity raw, parse JSON; nếu đã là DTO thì pass-through.
function normalizeGuideFromBE(g) {
  if (!g) return g;
  const safeParse = (val, fallback) => {
    if (val == null) return fallback;
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') {
      try { const parsed = JSON.parse(val); return Array.isArray(parsed) ? parsed : fallback; }
      catch { return fallback; }
    }
    return fallback;
  };
  const tags = safeParse(g.tags, []);
  const gallery = safeParse(g.gallery, []);
  const sections = safeParse(g.sections, []);

  // Hỗ trợ cả camelCase (DTO) và snake_case (Jackson mặc định)
  const get = (k1, k2) => g[k1] ?? g[k2];
  return {
    ...g,
    // FE dùng internal id (Long từ BE) cho table React key
    id: g.id,
    publicId: get('publicId', 'public_id'),
    slug: g.slug,
    title: g.title,
    excerpt: g.excerpt,
    // Map categoryId → cả categoryCode (cho filter) và categoryLabel (cho hiển thị)
    categoryId: get('categoryId', 'category_id'),
    categoryCode: get('categoryCode', 'category_code'),
    categoryLabel: get('categoryLabel', 'category_label'),
    category: get('categoryCode', 'category_code'), // backward compat — FE filter cũ dùng `g.category`
    tags,
    readTime: get('readTime', 'read_time') || 5,
    heroImage: apiMediaUrl(get('heroImage', 'hero_image')) || '',
    gallery: gallery.filter(source => typeof source === 'string' && source.trim()).map(apiMediaUrl),
    sections,
    author: g.author || { name: get('authorName', 'author_name') || 'Admin', avatar: get('authorAvatar', 'author_avatar') || '' },
    featured: !!g.featured,
    status: g.status || 'published',
    // publishedAt BE trả LocalDateTime "2026-10-01T10:00:00" — FE dùng Date string
    publishedAt: g.publishedAt || g.published_at || g.createdAt,
    createdAt: g.createdAt || g.created_at,
    updatedAt: g.updatedAt || g.updated_at,
  };
}

// Cache để map category string → id khi tạo/update
let _guideCategoryCache = [];
function _setGuideCategoryCache(list) {
  _guideCategoryCache = Array.isArray(list) ? list : [];
}

export const adminService = {
  async getDashboard(params = {}) {
    if (USE_MOCK) {
      await delay(600);
      const period = params.period || 'month';
      const stats = mockStats;

      // Trả về dữ liệu khác nhau theo period
      let revenueData = stats.revenue.daily;
      if (period === 'week') {
        revenueData = stats.revenue.daily.slice(-7);
      } else if (period === 'month') {
        revenueData = stats.revenue.daily.slice(-30);
      } else if (period === 'quarter') {
        revenueData = stats.revenue.weekly;
      } else if (period === 'year') {
        revenueData = stats.revenue.monthly;
      }

      return {
        success: true,
        data: {
          ...stats,
          revenue: { ...stats.revenue, chartData: revenueData },
          period,
        },
      };
    }
    return call(() => apiClient.get('/admin/dashboard', { params }));
  },

  async getUsers(params) {
    if (USE_MOCK) {
      await delay(600);
      // Bao gồm cả user và partner (giúp trang quản lý người dùng hiển thị cả đối tác)
      const role = params?.role;
      let list = mockUsers;
      if (role && role !== 'all') {
        list = list.filter((u) => u.role === role);
      } else if (!role) {
        // Mặc định trả về cả user + partner để admin dễ quản lý
        list = list.filter((u) => u.role === 'user' || u.role === 'partner');
      }
      return { success: true, data: list };
    }
    return call(() => apiClient.get('/admin/users', { params }));
  },

  async getUserById(userId) {
    if (USE_MOCK) {
      await delay(300);
      const user = mockUsers.find((u) => u.id === userId);
      if (!user) return { success: false, error: 'User not found' };
      return { success: true, data: user };
    }
    return call(() => apiClient.get(`/admin/users/${userId}`));
  },

  async updateUser(userId, data) {
    if (USE_MOCK) {
      await delay(500);
      const idx = mockUsers.findIndex((u) => u.id === userId);
      if (idx === -1) return { success: false, error: 'User not found' };
      const updated = { ...mockUsers[idx], ...data, id: mockUsers[idx].id };
      mockUsers[idx] = updated;
      return { success: true, data: updated };
    }
    return call(() => apiClient.put(`/admin/users/${userId}`, data));
  },

  async deleteUser(userId) {
    if (USE_MOCK) {
      await delay(400);
      const idx = mockUsers.findIndex((u) => u.id === userId);
      if (idx === -1) return { success: false, error: 'User not found' };
      mockUsers.splice(idx, 1);
      return { success: true };
    }
    return call(() => apiClient.delete(`/admin/users/${userId}`));
  },

  async getPartners(params) {
    if (USE_MOCK) {
      await delay(600);
      return {
        success: true,
        data: mockPartners,
      };
    }
    return call(() => apiClient.get('/admin/partners', { params }));
  },

  async updatePartner(partnerId, data) {
    if (USE_MOCK) {
      await delay(500);
      const idx = mockPartners.findIndex((p) => p.id === partnerId);
      if (idx === -1) return { success: false, error: 'Partner not found' };
      const updated = { ...mockPartners[idx], ...data, id: mockPartners[idx].id };
      mockPartners[idx] = updated;
      return { success: true, data: updated };
    }
    return call(() => apiClient.put(`/admin/partners/${partnerId}`, data));
  },

  async deletePartner(partnerId) {
    if (USE_MOCK) {
      await delay(400);
      const idx = mockPartners.findIndex((p) => p.id === partnerId);
      if (idx === -1) return { success: false, error: 'Partner not found' };
      mockPartners.splice(idx, 1);
      return { success: true };
    }
    return call(() => apiClient.delete(`/admin/partners/${partnerId}`));
  },

  async updateUserStatus(userId, status) {
    if (USE_MOCK) {
      await delay(500);
      return { success: true };
    }
    return call(() => apiClient.put(`/admin/users/${userId}/status`, { status }));
  },

  async updatePartnerStatus(partnerId, status) {
    if (USE_MOCK) {
      await delay(500);
      return { success: true };
    }
    return call(() => apiClient.put(`/admin/partners/${partnerId}/status`, { status }));
  },

  /**
   * Duyệt đối tác (POST /admin/partners/{publicId}/approve).
   * Backend sẽ set status=approved và tự động gửi mail thông báo cho partner.
   * @param {string} publicId publicId (UUID) của partner, không phải numeric id.
   */
  async approvePartner(publicId) {
    if (USE_MOCK) {
      await delay(500);
      return { success: true };
    }
    return call(() => apiClient.post(`/admin/partners/${publicId}/approve`));
  },

  /**
   * Từ chối đối tác kèm lý do (POST /admin/partners/{publicId}/reject).
   * Backend sẽ set status=rejected và tự động gửi mail kèm lý do cho partner.
   * @param {string} publicId  publicId (UUID) của partner.
   * @param {string} reason    Lý do từ chối (bắt buộc, hiển thị trong mail).
   */
  async rejectPartner(publicId, reason) {
    if (USE_MOCK) {
      await delay(500);
      return { success: true };
    }
    return call(() => apiClient.post(`/admin/partners/${publicId}/reject`, { reason }));
  },

  /**
   * Tạm khóa đối tác (POST /admin/partners/{publicId}/suspend).
   * @param {string} publicId publicId (UUID) của partner.
   */
  async suspendPartner(publicId) {
    if (USE_MOCK) {
      await delay(500);
      return { success: true };
    }
    return call(() => apiClient.post(`/admin/partners/${publicId}/suspend`));
  },

  async getOrders(params) {
    if (USE_MOCK) {
      await delay(600);
      return { success: true, data: mockOrders };
    }
    return call(() => apiClient.get('/admin/orders', { params }));
  },

  async getBanners() {
    if (USE_MOCK) {
      await delay(500);
      return { success: true, data: mockBanners };
    }
    return call(() => apiClient.get('/admin/banners'));
  },

  async updateBanner(bannerId, data) {
    if (USE_MOCK) {
      await delay(500);
      return { success: true, data: { id: bannerId, ...data } };
    }
    return call(() => apiClient.put(`/admin/banners/${bannerId}`, data));
  },

  async createBanner(data) {
    if (USE_MOCK) {
      await delay(500);
      return {
        success: true,
        data: { id: `banner-${Date.now()}`, ...data },
      };
    }
    return call(() => apiClient.post('/admin/banners', data));
  },

  async deleteBanner(bannerId) {
    if (USE_MOCK) {
      await delay(400);
      return { success: true };
    }
    return call(() => apiClient.delete(`/admin/banners/${bannerId}`));
  },

  // ============ TRAVEL GUIDES (Cẩm nang du lịch) ============
  // Schema bài viết:
  // { id, slug, title, excerpt, category, tags[], readTime, publishedAt,
  //   author: { name, avatar },
  //   heroImage, gallery[],
  //   sections: [ { heading, body } ],
  //   featured: bool, status: 'published'|'draft' }

  async getTravelGuides(params = {}) {
    if (USE_MOCK) {
      await delay(400);
      let list = loadCollection(STORAGE_KEYS.guides, SEED_TRAVEL_GUIDES);
      if (params.category && params.category !== 'all') {
        list = list.filter((g) => g.category === params.category);
      }
      if (params.status) {
        list = list.filter((g) => (g.status || 'published') === params.status);
      }
      if (params.search) {
        const q = params.search.toLowerCase();
        list = list.filter(
          (g) =>
            g.title?.toLowerCase().includes(q) ||
            g.excerpt?.toLowerCase().includes(q) ||
            (g.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      }
      // Sort mới nhất trước
      list.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
      return { success: true, data: list };
    }
    // BE params: categoryId(Long), q(string), status(enum), page, size
    const beParams = {
      page: params.page || 0,
      size: params.size || 50,
    };
    if (params.search) beParams.q = params.search;
    if (params.status) beParams.status = params.status;
    if (params.categoryId != null) beParams.categoryId = params.categoryId;
    const res = await call(() => apiClient.get('/admin/guides', { params: beParams }));
    if (!res.success) return res;
    const raw = res.data;
    const items = raw?.content || raw?.items || (Array.isArray(raw) ? raw : []);
    return { success: true, data: items.map(normalizeGuideFromBE) };
  },

  async getTravelGuideById(id) {
    if (USE_MOCK) {
      await delay(300);
      const list = loadCollection(STORAGE_KEYS.guides, SEED_TRAVEL_GUIDES);
      const guide = list.find((g) => g.id === id || g.slug === id);
      return guide ? { success: true, data: guide } : { success: false, error: 'Guide not found' };
    }
    const res = await call(() => apiClient.get(`/admin/guides/${encodeURIComponent(id)}`));
    if (!res.success) return res;
    return { success: true, data: normalizeGuideFromBE(res.data) };
  },

  async createTravelGuide(data) {
    if (USE_MOCK) {
      await delay(600);
      const list = loadCollection(STORAGE_KEYS.guides, SEED_TRAVEL_GUIDES);
      const now = new Date().toISOString();
      const newGuide = {
        id: `guide-${Date.now()}`,
        slug: data.slug || slugify(data.title) || `guide-${Date.now()}`,
        title: data.title || 'Bài viết mới',
        excerpt: data.excerpt || '',
        category: data.category || 'kinh-nghiem',
        tags: data.tags || [],
        readTime: Number(data.readTime) || 5,
        publishedAt: data.publishedAt || now.split('T')[0],
        author: data.author || { name: 'Admin', avatar: 'https://i.pravatar.cc/150?img=1' },
        heroImage:
          data.heroImage ||
          CLOUDINARY_PLACEHOLDER_URL,
        gallery: data.gallery || [],
        sections: data.sections || [],
        featured: data.featured || false,
        status: data.status || 'published',
        createdAt: now,
        updatedAt: now,
      };
      const updated = [newGuide, ...list];
      saveCollection(STORAGE_KEYS.guides, updated);
      return { success: true, data: newGuide };
    }
    // Map FE fields → BE TravelGuide entity
    const beBody = guideToBEBody(data);
    const res = await call(() => apiClient.post('/admin/guides', beBody));
    if (!res.success) return res;
    return { success: true, data: normalizeGuideFromBE(res.data) };
  },

  async updateTravelGuide(id, data) {
    if (USE_MOCK) {
      await delay(600);
      const list = loadCollection(STORAGE_KEYS.guides, SEED_TRAVEL_GUIDES);
      const idx = list.findIndex((g) => g.id === id);
      if (idx === -1) return { success: false, error: 'Guide not found' };
      const updated = {
        ...list[idx],
        ...data,
        id: list[idx].id,
        slug: data.slug || list[idx].slug || slugify(data.title || list[idx].title),
        updatedAt: new Date().toISOString(),
      };
      list[idx] = updated;
      saveCollection(STORAGE_KEYS.guides, list);
      return { success: true, data: updated };
    }
    // BE path dùng publicId — nếu id là publicId thì ok, nếu là internal id thì fail.
    // Trong UI ta đã lưu publicId nên thường ok.
    const beBody = guideToBEBody(data);
    const res = await call(() => apiClient.put(`/admin/guides/${encodeURIComponent(id)}`, beBody));
    if (!res.success) return res;
    return { success: true, data: normalizeGuideFromBE(res.data) };
  },

  async deleteTravelGuide(id) {
    if (USE_MOCK) {
      await delay(400);
      const list = loadCollection(STORAGE_KEYS.guides, SEED_TRAVEL_GUIDES);
      const updated = list.filter((g) => g.id !== id);
      saveCollection(STORAGE_KEYS.guides, updated);
      return { success: true };
    }
    return call(() => apiClient.delete(`/admin/guides/${encodeURIComponent(id)}`));
  },

  async getGuideCategories() {
    if (USE_MOCK) {
      await delay(200);
      // Lấy từ storage, nếu chưa có thì seed
      const stored = loadCollection(STORAGE_KEYS.guideCategories, SEED_GUIDE_CATEGORIES);
      // Luôn đảm bảo có 'all' ở đầu
      const hasAll = stored.some((c) => c.id === 'all');
      const list = hasAll ? stored : [{ id: 'all', label: 'Tất cả', icon: '🧭', color: 'bg-gray-100 text-gray-700' }, ...stored];
      _setGuideCategoryCache(list);
      return { success: true, data: list };
    }
    // BE trả về GuideCategory[] (không có 'all'). Map sang shape FE đang dùng:
    // { id (Long), code, label, icon, color } + prepend 'all' cho UI filter.
    const res = await call(() => apiClient.get('/admin/guide-categories'));
    if (!res.success) return res;
    const raw = Array.isArray(res.data) ? res.data : [];
    const mapped = raw.map((c) => ({
      id: c.id,           // Long id (dùng để gọi BE)
      code: c.code,
      label: c.label,
      icon: c.icon || '📝',
      color: c.color || 'bg-gray-100 text-gray-700',
    }));
    _setGuideCategoryCache(mapped);
    const withAll = [
      { id: 'all', code: 'all', label: 'Tất cả', icon: '🧭', color: 'bg-gray-100 text-gray-700' },
      ...mapped,
    ];
    return { success: true, data: withAll };
  },

  async saveGuideCategory(category) {
    if (USE_MOCK) {
      await delay(300);
      const list = loadCollection(STORAGE_KEYS.guideCategories, SEED_GUIDE_CATEGORIES);
      const idx = list.findIndex((c) => c.id === category.id);
      if (idx === -1) {
        list.push({ id: category.id || slugify(category.label), ...category });
      } else {
        list[idx] = { ...list[idx], ...category };
      }
      saveCollection(STORAGE_KEYS.guideCategories, list);
      return { success: true, data: category };
    }
    return call(() => apiClient.post('/admin/guide-categories', category));
  },

  async deleteGuideCategory(id) {
    if (USE_MOCK) {
      await delay(300);
      if (id === 'all') return { success: false, error: 'Không thể xóa danh mục "Tất cả"' };
      const list = loadCollection(STORAGE_KEYS.guideCategories, SEED_GUIDE_CATEGORIES);
      saveCollection(
        STORAGE_KEYS.guideCategories,
        list.filter((c) => c.id !== id)
      );
      return { success: true };
    }
    return call(() => apiClient.delete(`/admin/guide-categories/${id}`));
  },

  async getPopularTags() {
    if (USE_MOCK) {
      await delay(200);
      const list = loadCollection(STORAGE_KEYS.popularTags, SEED_POPULAR_TAGS);
      return { success: true, data: list };
    }
    // BE chỉ có public GET /popular-tags (không có admin endpoint GET)
    return call(() => apiClient.get('/popular-tags'));
  },

  async updatePopularTags(tags) {
    if (USE_MOCK) {
      await delay(300);
      saveCollection(STORAGE_KEYS.popularTags, tags);
      return { success: true, data: tags };
    }
    return call(() => apiClient.put('/admin/popular-tags', { tags }));
  },

  // ============ SITE SETTINGS (Cài đặt hệ thống) ============

  async getSettings() {
    if (USE_MOCK) {
      await delay(300);
      const data = loadObject(STORAGE_KEYS.settings, DEFAULT_SITE_SETTINGS);
      return { success: true, data };
    }
    return call(() => apiClient.get('/admin/settings'));
  },

  async updateSettings(data) {
    if (USE_MOCK) {
      await delay(500);
      const current = loadObject(STORAGE_KEYS.settings, DEFAULT_SITE_SETTINGS);
      // Merge theo từng section (general, hero, notifications, security, payment)
      const merged = { ...current };
      for (const key of Object.keys(data)) {
        merged[key] = { ...(current[key] || {}), ...(data[key] || {}) };
      }
      saveObject(STORAGE_KEYS.settings, merged);
      return { success: true, data: merged };
    }
    return call(() => apiClient.put('/admin/settings', data));
  },

  // Public API dùng cho frontend user - không cần auth admin
  getPublicSettings: async () => {
    if (USE_MOCK) {
      await delay(150);
      const data = loadObject(STORAGE_KEYS.settings, DEFAULT_SITE_SETTINGS);
      return { success: true, data };
    }
    return call(() => apiClient.get('/settings'));
  },

  getPublicHeroSlides: async () => {
    if (USE_MOCK) {
      await delay(100);
      const data = loadObject(STORAGE_KEYS.settings, DEFAULT_SITE_SETTINGS);
      const slides = (data.hero?.slides || []).filter((s) => s.active !== false);
      return { success: true, data: slides };
    }
    return call(() => apiClient.get('/hero-slides'));
  },

  // ============ REFUNDS (Quản lý hoàn tiền) ============
  async getRefunds(params = {}) {
    if (USE_MOCK) {
      await delay(400);
      const list = loadCollection(STORAGE_KEYS.refunds, SEED_REFUNDS);
      const filtered = list.filter((r) => {
        if (params.status && params.status !== 'all' && r.status !== params.status) return false;
        if (params.search) {
          const q = params.search.toLowerCase();
          return (
            r.orderCode?.toLowerCase().includes(q) ||
            r.userName?.toLowerCase().includes(q) ||
            r.serviceName?.toLowerCase().includes(q)
          );
        }
        return true;
      });
      const stats = {
        total: list.length,
        pending: list.filter((r) => r.status === 'pending').length,
        approved: list.filter((r) => r.status === 'approved').length,
        rejected: list.filter((r) => r.status === 'rejected').length,
        completed: list.filter((r) => r.status === 'completed').length,
        totalAmount: list.reduce((s, r) => s + (r.amount || 0), 0),
        pendingAmount: list.filter((r) => r.status === 'pending').reduce((s, r) => s + (r.amount || 0), 0),
      };
      return { success: true, data: { refunds: filtered, stats } };
    }
    return call(() => apiClient.get('/admin/refunds', { params }));
  },

  async updateRefundStatus(refundId, status, adminNote = '') {
    if (USE_MOCK) {
      await delay(500);
      const list = loadCollection(STORAGE_KEYS.refunds, []);
      const idx = list.findIndex((r) => r.id === refundId);
      if (idx === -1) return { success: false, error: 'Refund not found' };
      list[idx] = {
        ...list[idx],
        status,
        adminNote,
        processedAt: new Date().toISOString(),
      };
      saveCollection(STORAGE_KEYS.refunds, list);
      // Ghi audit log
      writeAuditLog({
        action: 'refund',
        targetId: refundId,
        detail: `Cập nhật refund ${refundId} → ${status}`,
        meta: { status, adminNote },
      });
      return { success: true, data: list[idx] };
    }
    return call(() => apiClient.put(`/admin/refunds/${refundId}`, { status, adminNote }));
  },

  // ============ WITHDRAWAL APPROVALS (Duyệt rút tiền cho Partner) ============
  async getWithdrawals(params = {}) {
    if (USE_MOCK) {
      await delay(500);
      // Lấy tất cả key vintravel:payouts_* trong localStorage
      const prefix = 'vintravel:payouts_';
      let all = [];
      let hasPartnerKey = false;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix)) {
          hasPartnerKey = true;
          try {
            const list = JSON.parse(localStorage.getItem(k)) || [];
            all.push(...list);
          } catch {
            // ignore parse errors
          }
        }
      }
      // Nếu chưa có data của partner nào → dùng seed
      if (!hasPartnerKey || all.length === 0) {
        all = loadCollection(STORAGE_KEYS.withdrawals, SEED_WITHDRAWALS);
      }
      // Join với mockUsers + mockPartners để lấy tên partner
      const partners = (typeof mockUsers !== 'undefined' ? mockUsers : []).filter(
        (u) => u.role === 'partner'
      );
      const partnerList = typeof mockPartners !== 'undefined' ? mockPartners : [];
      const enriched = all.map((r) => {
        const fromUsers = partners.find((p) => p.id === r.partnerId);
        const fromList = partnerList.find((p) => p.id === r.partnerId);
        const partner = fromList || fromUsers;
        return {
          ...r,
          partnerName: partner?.companyName || partner?.name || r.partnerId,
          partnerEmail: partner?.email || fromUsers?.email || '',
        };
      });

      const filtered = enriched.filter((r) => {
        if (params.status && params.status !== 'all' && r.status !== params.status) return false;
        if (params.search) {
          const q = params.search.toLowerCase();
          return (
            r.partnerName?.toLowerCase().includes(q) ||
            r.id?.toLowerCase().includes(q) ||
            r.bankName?.toLowerCase().includes(q) ||
            r.accountHolder?.toLowerCase().includes(q)
          );
        }
        return true;
      });

      const stats = {
        total: enriched.length,
        pending: enriched.filter((r) => r.status === 'pending').length,
        approved: enriched.filter((r) => r.status === 'approved').length,
        processing: enriched.filter((r) => r.status === 'processing').length,
        completed: enriched.filter((r) => r.status === 'completed').length,
        rejected: enriched.filter((r) => r.status === 'rejected').length,
        pendingAmount: enriched
          .filter((r) => r.status === 'pending')
          .reduce((s, r) => s + (r.amount || 0), 0),
        totalAmount: enriched.reduce((s, r) => s + (r.amount || 0), 0),
      };

      return {
        success: true,
        data: {
          withdrawals: filtered.sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
          ),
          stats,
        },
      };
    }
    // WithdrawalAliasController trả wrapper {success, data:{withdrawals, stats}},
    // `call()` ở FE lại wrap thêm 1 lớp → unwrap 2 cấp trước khi trả.
    // NOTE: phải `await call(...)` rồi mới unwrap — `call()` trả Promise, truyền
    // Promise vào unwrapList đồng nghĩa truyền 1 object rỗng (JSON.stringify(Promise) === "{}"),
    // làm `r.success`/`r.data` đều undefined → trả Promise nguyên xi lên page → page
    // đọc `res.data.withdrawals` (res.data = Promise) luôn undefined → bảng trống.
    const unwrapList = (r) => {
      if (r && r.success && r.data && r.data.success && r.data.data && 'withdrawals' in r.data.data) {
        return { success: true, data: r.data.data };
      }
      if (r && r.success && r.data && 'withdrawals' in r.data) {
        return { success: true, data: r.data };
      }
      return r;
    };
    return unwrapList(await call(() => apiClient.get('/admin/withdrawals', { params })));
  },

  async updateWithdrawalStatus(id, status, adminNote = '', transactionId = '') {
    if (USE_MOCK) {
      await delay(500);
      // Tìm trong tất cả key payouts
      const prefix = 'vintravel:payouts_';
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix)) {
          try {
            const list = JSON.parse(localStorage.getItem(k)) || [];
            const idx = list.findIndex((r) => r.id === id);
            if (idx !== -1) {
              list[idx] = {
                ...list[idx],
                status,
                adminNote,
                transactionId: transactionId || list[idx].transactionId || null,
                processedAt: new Date().toISOString(),
              };
              localStorage.setItem(k, JSON.stringify(list));
              writeAuditLog({
                action: 'withdrawal',
                targetId: id,
                detail: `Cập nhật withdrawal ${id} → ${status}`,
                meta: { status, adminNote, transactionId },
              });
              return { success: true, data: list[idx] };
            }
          } catch {
            // ignore
          }
        }
      }
      return { success: false, error: 'Withdrawal not found' };
    }
    // WithdrawalAliasController trả {success, data: entity}; `call()` wrap thêm
    // 1 lớp → unwrap 2 cấp.
    const unwrapUpdate = (r) => {
      if (r && r.success && r.data && r.data.success && r.data.data) {
        return { success: true, data: r.data.data };
      }
      return r;
    };
    return unwrapUpdate(await call(() => apiClient.put(`/admin/withdrawals/${id}/status`, {
      status,
      adminNote,
      transactionId,
    })));
  },

  // ============ SERVICE APPROVALS (Duyệt dịch vụ từ Partner) ============
  // Backend endpoints: /admin/services + /admin/services/pending + /admin/services/{publicId}/{approve|reject|hide|unhide|featured}
  async getServiceApprovals(params = {}) {
    if (USE_MOCK) {
      await delay(400);
      const list = loadCollection(STORAGE_KEYS.serviceApprovals, SEED_SERVICE_APPROVALS);
      const filtered = list.filter((s) => {
        if (params.status && params.status !== 'all' && s.status !== params.status) return false;
        if (params.type && params.type !== 'all' && s.type !== params.type) return false;
        if (params.search) {
          const q = params.search.toLowerCase();
          return (
            s.name?.toLowerCase().includes(q) ||
            s.partnerName?.toLowerCase().includes(q)
          );
        }
        return true;
      });
      const stats = {
        total: list.length,
        pending: list.filter((s) => s.status === 'pending').length,
        active: list.filter((s) => s.status === 'active').length,
        rejected: list.filter((s) => s.status === 'rejected').length,
        inactive: list.filter((s) => s.status === 'inactive').length,
      };
      return { success: true, data: { services: filtered, stats } };
    }
    // Backend status enum: draft | pending | active | inactive | rejected
    // BE trả về Spring Data Page<ServiceDTO> → { content: [...], totalElements, totalPages, ... }
    // Sau response interceptor (camelCase) → { content, totalElements, ... }
    const { status, type, search, page = 0, size = 50 } = params || {};
    const queryParams = { page, size };
    if (type && type !== 'all') queryParams.type = type;
    if (status && status !== 'all') queryParams.status = status;
    if (search) queryParams.q = search;
    const res = await call(() => apiClient.get('/admin/services', { params: queryParams }));
    if (!res.success) return res;

    const data = res.data || {};
    // BE trả Spring Data Page với key `content`. Hỗ trợ cả `items`/`services` cho tương thích ngược.
    const items = Array.isArray(data) ? data : (data.content || data.items || data.services || []);
    const total = data.totalElements ?? data.total ?? data.total_elements ?? items.length;

    // Nếu BE trả counts sẵn → dùng. Ngược lại đếm từ page hiện tại (không chính xác 100%
    // vì pagination, nhưng là best-effort). Khi status === 'all' thì đếm từ page hiện tại.
    const counts = (data.counts && typeof data.counts === 'object') ? data.counts : {};
    const stats = {
      total,
      pending:   Number(counts.pending   ?? items.filter((s) => s.status === 'pending').length),
      active:    Number(counts.active    ?? items.filter((s) => s.status === 'active').length),
      rejected:  Number(counts.rejected  ?? items.filter((s) => s.status === 'rejected').length),
      inactive:  Number(counts.inactive  ?? items.filter((s) => s.status === 'inactive').length),
    };
    return { success: true, data: { services: items, stats } };
  },

  async updateServiceApproval(publicId, status, reason = '') {
    if (USE_MOCK) {
      await delay(500);
      const list = loadCollection(STORAGE_KEYS.serviceApprovals, []);
      const idx = list.findIndex((s) => s.id === publicId);
      if (idx === -1) return { success: false, error: 'Service not found' };
      list[idx] = {
        ...list[idx],
        status,
        rejectReason: status === 'rejected' ? reason : '',
        processedAt: new Date().toISOString(),
      };
      saveCollection(STORAGE_KEYS.serviceApprovals, list);
      writeAuditLog({
        action: 'service_approval',
        targetId: publicId,
        detail: `Duyệt dịch vụ ${list[idx].name} → ${status}`,
        meta: { status, reason },
      });
      return { success: true, data: list[idx] };
    }
    // Map legacy FE status names → BE endpoints
    // BE has separate endpoints per action
    let endpoint;
    let body;
    switch (status) {
      case 'approved':
      case 'active':
        endpoint = `/admin/services/${publicId}/approve`;
        body = undefined;
        break;
      case 'rejected':
        endpoint = `/admin/services/${publicId}/reject`;
        body = { reason: reason || 'Không đạt yêu cầu' };
        break;
      case 'inactive':
      case 'hidden':
        endpoint = `/admin/services/${publicId}/hide`;
        body = undefined;
        break;
      case 'active_unhide':
      case 'unhide':
        endpoint = `/admin/services/${publicId}/unhide`;
        body = undefined;
        break;
      default:
        return { success: false, error: `Unsupported status: ${status}` };
    }
    const res = await call(() => apiClient.post(endpoint, body));
    if (res.success) {
      writeAuditLog({
        action: 'service_approval',
        targetId: publicId,
        detail: `Admin ${status} service ${publicId}`,
        meta: { reason },
      });
    }
    return res;
  },

  // Toggle featured flag (admin) — required for service to appear in homepage featured carousel
  async toggleFeaturedService(publicId, featured) {
    return call(() => apiClient.post(`/admin/services/${publicId}/featured`, { featured: Boolean(featured) }));
  },

  /**
   * Lấy count theo status cho admin dashboard. Gọi 4 lần song song tới
   * /admin/services?status=X với size=1 để lấy totalElements (BE trả Page).
   * Khi fail → trả zeros (graceful).
   */
  async getServiceCounts(type = null) {
    const STATUSES = ['pending', 'active', 'rejected', 'inactive'];
    const counts = { pending: 0, active: 0, rejected: 0, inactive: 0, total: 0 };
    try {
      const tasks = STATUSES.map((s) => {
        const params = { status: s, page: 0, size: 1 };
        if (type && type !== 'all') params.type = type;
        return call(() => apiClient.get('/admin/services', { params }))
          .then((r) => {
            if (!r.success) return 0;
            const d = r.data || {};
            // Spring Data Page: { content, totalElements, ... }
            return Number(
              d.totalElements ?? d.total ?? d.total_elements
              ?? (Array.isArray(d) ? d.length : (d.content?.length || 0))
            );
          })
          .catch(() => 0);
      });
      const results = await Promise.all(tasks);
      STATUSES.forEach((s, i) => { counts[s] = results[i]; });
      counts.total = counts.pending + counts.active + counts.rejected + counts.inactive;
      return { success: true, data: counts };
    } catch (e) {
      return { success: false, data: counts };
    }
  },

  // Lấy lịch sử thay đổi trạng thái (audit trail)
  async getServiceHistory(publicId) {
    return call(() => apiClient.get(`/admin/services/${publicId}/history`));
  },

  // Lấy danh sách phòng của khách sạn (admin xem khi duyệt)
  // Dùng public endpoint /services/{publicId}/rooms — admin đã được authenticated.
  async listServiceRooms(publicId) {
    if (USE_MOCK) return { success: true, data: [] };
    return call(() => apiClient.get(`/services/${publicId}/rooms`));
  },

  // Admin xóa dịch vụ (hard delete)
  async adminDeleteService(publicId) {
    if (USE_MOCK) {
      await delay(500);
      const list = loadCollection(STORAGE_KEYS.serviceApprovals, []);
      const idx = list.findIndex((s) => (s.publicId || s.id) === publicId);
      if (idx !== -1) list.splice(idx, 1);
      saveCollection(STORAGE_KEYS.serviceApprovals, list);
      return { success: true };
    }
    return call(() => apiClient.delete(`/admin/services/${publicId}`));
  },

  // ============ AUDIT LOG (Nhật ký hoạt động) ============
  async getAuditLog(params = {}) {
    if (USE_MOCK) {
      await delay(300);
      const list = loadCollection(STORAGE_KEYS.auditLog, []);
      const filtered = list.filter((log) => {
        if (params.action && params.action !== 'all' && log.action !== params.action) return false;
        if (params.search) {
          const q = params.search.toLowerCase();
          return (
            log.detail?.toLowerCase().includes(q) ||
            log.actor?.toLowerCase().includes(q)
          );
        }
        return true;
      });
      return { success: true, data: filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)) };
    }
    const query = {
      ...params,
      action: params.action && params.action !== 'all' ? params.action : undefined,
      search: undefined,
    };
    const response = await call(() => apiClient.get('/admin/audit-logs', { params: query }));
    if (!response.success) return response;

    const page = response.data;
    let items = Array.isArray(page) ? page : (page?.content || []);
    if (params.search?.trim()) {
      const keyword = params.search.trim().toLowerCase();
      items = items.filter((item) => [item.detail, item.actorName, item.action, item.targetId]
        .some((value) => String(value || '').toLowerCase().includes(keyword)));
    }
    return {
      success: true,
      data: items.map((item) => ({
        ...item,
        actor: item.actorName || (item.actorId ? `User #${item.actorId}` : 'Hệ thống'),
        timestamp: item.createdAt,
        meta: (() => {
          if (!item.metaJson) return {};
          try { return JSON.parse(item.metaJson); } catch { return {}; }
        })(),
      })),
    };
  },

  // ============ SUPPORT TICKETS (Hỗ trợ từ partners/users) ============
  async getSupportTickets(params = {}) {
    if (USE_MOCK) {
      await delay(300);
      const list = loadCollection(STORAGE_KEYS.supportTickets, []);
      const filtered = list.filter((t) => {
        if (params.status && params.status !== 'all' && t.status !== params.status) return false;
        if (params.category && params.category !== 'all' && t.category !== params.category) return false;
        if (params.search) {
          const q = params.search.toLowerCase();
          return (
            t.subject?.toLowerCase().includes(q) ||
            t.senderName?.toLowerCase().includes(q) ||
            t.senderEmail?.toLowerCase().includes(q) ||
            t.id?.toLowerCase().includes(q)
          );
        }
        return true;
      });
      return { success: true, data: filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)) };
    }
    return call(() => apiClient.get('/admin/support-tickets', { params }));
  },

  async getSupportTicketById(id) {
    if (USE_MOCK) {
      await delay(200);
      const list = loadCollection(STORAGE_KEYS.supportTickets, []);
      const ticket = list.find(t => t.id === id);
      return ticket ? { success: true, data: ticket } : { success: false, error: 'Ticket not found' };
    }
    return call(() => apiClient.get(`/admin/support-tickets/${id}`));
  },

  async updateSupportTicket(id, data) {
    if (USE_MOCK) {
      await delay(400);
      const list = loadCollection(STORAGE_KEYS.supportTickets, []);
      const idx = list.findIndex((t) => t.id === id);
      if (idx === -1) return { success: false, error: 'Ticket not found' };
      list[idx] = {
        ...list[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      saveCollection(STORAGE_KEYS.supportTickets, list);
      writeAuditLog({
        action: 'support_ticket',
        targetId: id,
        detail: `Cập nhật ticket ${id} → ${data.status || 'updated'}`,
        meta: data,
      });
      return { success: true, data: list[idx] };
    }
    return call(() => apiClient.put(`/admin/support-tickets/${id}`, data));
  },

  async replySupportTicket(id, message) {
    if (USE_MOCK) {
      await delay(400);
      const list = loadCollection(STORAGE_KEYS.supportTickets, []);
      const idx = list.findIndex((t) => t.id === id);
      if (idx === -1) return { success: false, error: 'Ticket not found' };
      const newMsg = {
        id: `msg-${Date.now()}`,
        from: 'admin',
        text: message,
        time: new Date().toISOString(),
        adminName: 'Admin VinTravel',
      };
      list[idx] = {
        ...list[idx],
        messages: [...list[idx].messages, newMsg],
        status: list[idx].status === 'open' ? 'in_progress' : list[idx].status,
        updatedAt: new Date().toISOString(),
      };
      saveCollection(STORAGE_KEYS.supportTickets, list);
      return { success: true, data: list[idx] };
    }
    return call(() => apiClient.post(`/admin/support-tickets/${id}/reply`, { message }));
  },

  // ============ PAYOUT REQUESTS (Quản lý yêu cầu rút tiền của partner) ============
  async getPayoutRequests(params = {}) {
    if (USE_MOCK) {
      await delay(300);
      const requests = [];
      // Aggregate payouts từ localStorage của từng partner
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('vintravel:payouts_')) {
          try {
            const items = JSON.parse(localStorage.getItem(key) || '[]');
            requests.push(...items);
          } catch (e) {
            continue;
          }
        }
      }
      const filtered = requests.filter((r) => {
        if (params.status && params.status !== 'all' && r.status !== params.status) return false;
        if (params.partnerId && r.partnerId !== params.partnerId) return false;
        return true;
      });
      return { success: true, data: filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) };
    }
    return call(() => apiClient.get('/admin/payouts', { params }));
  },

  async updatePayoutStatus(id, status, adminNote = '') {
    if (USE_MOCK) {
      await delay(500);
      // Tìm payout trong localStorage của partner
      let foundKey = null;
      let foundIdx = -1;
      let foundList = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('vintravel:payouts_')) {
          try {
            const items = JSON.parse(localStorage.getItem(key) || '[]');
            const idx = items.findIndex((p) => p.id === id);
            if (idx !== -1) {
              foundKey = key;
              foundIdx = idx;
              foundList = items;
              break;
            }
          } catch (e) {
            continue;
          }
        }
      }
      if (foundIdx === -1) return { success: false, error: 'Payout not found' };
      foundList[foundIdx] = {
        ...foundList[foundIdx],
        status,
        adminNote,
        processedAt: new Date().toISOString(),
        transactionId: status === 'completed' ? `TXN-${Date.now()}` : foundList[foundIdx].transactionId,
      };
      saveCollection(foundKey, foundList);
      writeAuditLog({
        action: 'payout',
        targetId: id,
        detail: `Cập nhật payout ${id} → ${status}`,
        meta: { status, adminNote },
      });
      return { success: true, data: foundList[foundIdx] };
    }
    return call(() => apiClient.put(`/admin/payouts/${id}`, { status, adminNote }));
  },

  // ============ ANALYTICS (Thống kê cho partner) ============
  async getPartnerAnalytics(partnerId, params = {}) {
    if (USE_MOCK) {
      await delay(400);
      // Mock data từ orders + services của partner
      const totalRevenue = 156000000;
      const totalOrders = 45;
      const totalViews = 14610;
      return {
        success: true,
        data: {
          totalRevenue,
          totalOrders,
          totalViews,
          avgRating: 4.6,
          conversionRate: 0.66,
          revenueGrowth: 12.5,
          ordersGrowth: 8.2,
          viewsGrowth: 12.3,
          dailyStats: [
            { date: '2026-08-24', views: 420, bookings: 3, revenue: 16200000 },
            { date: '2026-08-25', views: 580, bookings: 5, revenue: 28400000 },
            { date: '2026-08-26', views: 510, bookings: 4, revenue: 21800000 },
            { date: '2026-08-27', views: 620, bookings: 6, revenue: 34600000 },
            { date: '2026-08-28', views: 750, bookings: 8, revenue: 45200000 },
            { date: '2026-08-29', views: 680, bookings: 7, revenue: 38900000 },
            { date: '2026-08-30', views: 540, bookings: 5, revenue: 27600000 },
          ],
          funnel: {
            views: totalViews,
            details: Math.round(totalViews * 0.62),
            cart: Math.round(totalViews * 0.38),
            checkout: totalOrders,
          },
        },
      };
    }
    return call(() => apiClient.get('/partner/dashboard', { params }));
  },

  // ============ DESTINATIONS (Quản lý điểm đến) ============
  async getDestinations() {
    // Dùng chung public endpoint - admin xem tất cả (kể cả inactive) nếu cần sẽ lọc ở FE.
    return call(() => apiClient.get('/admin/destinations'));
  },

  async createDestination(data) {
    return call(() => apiClient.post('/admin/destinations', data));
  },

  async updateDestination(publicId, data) {
    return call(() => apiClient.put(`/admin/destinations/${publicId}`, data));
  },

  async deleteDestination(publicId) {
    return call(() => apiClient.delete(`/admin/destinations/${publicId}`));
  },

  // ============ PROMOTIONS (Quản lý khuyến mãi trang chủ) ============
  async getPromotions() {
    return call(() => apiClient.get('/admin/promotions'));
  },

  async createPromotion(data) {
    return call(() => apiClient.post('/admin/promotions', data));
  },

  async updatePromotion(publicId, data) {
    return call(() => apiClient.put(`/admin/promotions/${publicId}`, data));
  },

  async deletePromotion(publicId) {
    return call(() => apiClient.delete(`/admin/promotions/${publicId}`));
  },

  // ============ SERVICES (Admin CRUD dịch vụ) ============
  async createService(data) {
    // Admin tạo dịch vụ (VinTravel tự vận hành)
    return call(() => apiClient.post('/admin/services', data));
  },
};

// Helper ghi audit log - lưu localStorage
function writeAuditLog({ action, targetId, detail, actor = 'admin', meta = {} }) {
  try {
    const list = loadCollection(STORAGE_KEYS.auditLog, []);
    list.unshift({
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      action,
      targetId,
      detail,
      actor,
      meta,
      timestamp: new Date().toISOString(),
    });
    // Giữ tối đa 500 entry
    if (list.length > 500) list.length = 500;
    saveCollection(STORAGE_KEYS.auditLog, list);
  } catch (e) {
    console.error('writeAuditLog error:', e);
  }
}

// ============ PROVIDER SERVICES (Nhà cung cấp) ============
// Quản lý thông tin nhà cung cấp/dịch vụ, danh sách dịch vụ thuộc NCC,
// đánh giá của NCC và nhắn tin giữa user ↔ NCC.

const CONVERSATIONS_KEY = 'vintravel:conversations';

// Helper: lấy tất cả service thuộc về 1 partner
function getServicesByPartner(partnerId) {
  const result = [];
  mockHotels.forEach((h) => {
    if (h.partnerId === partnerId) {
      result.push({ ...h, serviceType: 'hotel' });
    }
  });
  mockTours.forEach((t) => {
    if (t.partnerId === partnerId) {
      result.push({ ...t, serviceType: 'tour' });
    }
  });
  mockActivities.forEach((a) => {
    if (a.partnerId === partnerId) {
      result.push({ ...a, serviceType: 'activity' });
    }
  });
  return result;
}

// Helper: lấy reviews của tất cả service thuộc partner
function getReviewsByPartner(partnerId) {
  const serviceIds = new Set(
    getServicesByPartner(partnerId).map((s) => s.id)
  );
  return [].filter((r) => serviceIds.has(r.serviceId));
}

export const providerService = {
  // Lấy thông tin nhà cung cấp
  async getProviderById(id) {
    if (USE_MOCK) {
      await delay(300);
      const p = mockPartners.find((x) => x.id === id);
      if (!p) return { success: false, error: 'Provider not found' };
      const services = getServicesByPartner(id);
      // Tính toán rating trung bình thực tế từ reviews
      const reviews = getReviewsByPartner(id);
      const avgRating = reviews.length
        ? Number(
            (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
          )
        : p.rating;
      const enriched = {
        ...p,
        rating: avgRating || p.rating,
        servicesCount: services.length,
        reviewCount: reviews.length || p.reviewCount,
        totalServices: services.length,
      };
      return { success: true, data: enriched };
    }
    const res = await call(() => apiClient.get(`/providers/${id}`));
    if (res.success && res.data) {
      // Chuẩn hoá: snake_case → camelCase, và gán id = publicId để link tới provider page
      const norm = snakeToCamelKeys(res.data);
      if (norm.publicId && !norm.id) norm.id = norm.publicId;
      res.data = norm;
    }
    return res;
  },

  // Lấy tất cả dịch vụ của nhà cung cấp
  async getProviderServices(partnerId) {
    if (USE_MOCK) {
      await delay(300);
      const services = getServicesByPartner(partnerId);
      return { success: true, data: services };
    }
    const res = await call(() => apiClient.get(`/providers/${partnerId}/services`));
    if (res.success) res.data = normalizeServices(Array.isArray(res.data) ? res.data : []);
    return res;
  },

  // Lấy tất cả review của các dịch vụ thuộc nhà cung cấp
  async getProviderReviews(partnerId, page = 1, limit = 20) {
    if (USE_MOCK) {
      await delay(300);
      const reviews = getReviewsByPartner(partnerId);
      const services = getServicesByPartner(partnerId);
      const svcMap = Object.fromEntries(services.map((s) => [s.id, s]));
      const enriched = reviews.map((r) => ({
        ...r,
        serviceName: svcMap[r.serviceId]?.name || 'Dịch vụ',
        serviceType: svcMap[r.serviceId]?.serviceType || '',
      }));
      enriched.sort((a, b) => new Date(b.date) - new Date(a.date));
      return {
        success: true,
        data: {
          reviews: enriched,
          total: enriched.length,
          page,
          limit,
          average: enriched.length
            ? Number(
                (enriched.reduce((s, r) => s + r.rating, 0) / enriched.length).toFixed(1)
              )
            : 0,
        },
      };
    }
    const res = await call(() => apiClient.get(`/providers/${partnerId}/reviews`, { params: { page, limit } }));
    if (res.success) {
      // Backend có thể trả về mảng raw [] hoặc object { reviews, total, average }.
      // Đảm bảo luôn có cấu trúc chuẩn để ProviderDetailPage render an toàn.
      const d = res.data;
      if (Array.isArray(d)) {
        res.data = { reviews: d, total: d.length, average: 0 };
      } else if (!d || typeof d !== 'object') {
        res.data = { reviews: [], total: 0, average: 0 };
      } else if (!Array.isArray(d.reviews)) {
        res.data = { reviews: [], total: d.total || 0, average: d.average || 0 };
      }
    }
    return res;
  },

  // Lấy conversation của user hiện tại với provider
  async getConversation(partnerId) {
    if (USE_MOCK) {
      await delay(150);
      const conversations = loadCollection(CONVERSATIONS_KEY, []);
      const conv = conversations.find(
        (c) => c.partnerId === partnerId && c.userId === 'current-user'
      );
      return { success: true, data: conv || null };
    }
    return call(() => apiClient.get(`/providers/${partnerId}/conversation`));
  },

  // Lấy tất cả conversations của user
  async getMyConversations() {
    if (USE_MOCK) {
      await delay(200);
      const conversations = loadCollection(CONVERSATIONS_KEY, []);
      return { success: true, data: conversations };
    }
    return call(() => apiClient.get('/conversations'));
  },

  // Gửi tin nhắn tới provider
  async sendMessage(partnerId, message) {
    if (USE_MOCK) {
      await delay(300);
      const conversations = loadCollection(CONVERSATIONS_KEY, []);
      const provider = mockPartners.find((p) => p.id === partnerId);
      const now = new Date().toISOString();
      const idx = conversations.findIndex(
        (c) => c.partnerId === partnerId && c.userId === 'current-user'
      );
      const newMsg = {
        id: `msg-${Date.now()}`,
        from: 'user',
        text: message,
        time: now,
      };
      if (idx === -1) {
        // Tạo mới
        const newConv = {
          id: `conv-${Date.now()}`,
          userId: 'current-user',
          partnerId,
          partnerName: provider?.name || 'Nhà cung cấp',
          partnerAvatar: provider?.avatar || null,
          messages: [newMsg],
          lastMessage: message,
          lastTime: now,
          unread: 1,
        };
        conversations.unshift(newConv);
        saveCollection(CONVERSATIONS_KEY, conversations);
        return { success: true, data: newConv };
      } else {
        conversations[idx].messages.push(newMsg);
        conversations[idx].lastMessage = message;
        conversations[idx].lastTime = now;
        conversations[idx].unread = (conversations[idx].unread || 0) + 1;
        saveCollection(CONVERSATIONS_KEY, conversations);
        return { success: true, data: conversations[idx] };
      }
    }
    return call(() => apiClient.post(`/providers/${partnerId}/messages`, { message }));
  },

  // ============ PARTNER NOTIFICATIONS (Thông báo t� admin) ============
  async getNotifications(params = {}) {
    if (USE_MOCK) {
      await delay(200);
      const list = loadCollection(STORAGE_KEYS.notifications, []);
      const filtered = list.filter((n) => {
        if (params.status === 'unread' && n.read) return false;
        if (params.type && params.type !== 'all' && n.type !== params.type) return false;
        return true;
      });
      return {
        success: true,
        data: filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      };
    }
    return call(() => apiClient.get('/notifications/me', { params }));
  },

  async markNotificationRead(id) {
    if (USE_MOCK) {
      await delay(200);
      const list = loadCollection(STORAGE_KEYS.notifications, []);
      const idx = list.findIndex((n) => n.id === id);
      if (idx === -1) return { success: false };
      list[idx] = { ...list[idx], read: true, readAt: new Date().toISOString() };
      saveCollection(STORAGE_KEYS.notifications, list);
      return { success: true };
    }
    return call(() => apiClient.post(`/notifications/${id}/read`));
  },

  async markAllNotificationsRead() {
    if (USE_MOCK) {
      await delay(200);
      const list = loadCollection(STORAGE_KEYS.notifications, []);
      const updated = list.map((n) => ({ ...n, read: true, readAt: new Date().toISOString() }));
      saveCollection(STORAGE_KEYS.notifications, updated);
      return { success: true };
    }
    return call(() => apiClient.post('/notifications/read-all'));
  },
};

// ============ SEED DATA cho Reviews/Refunds/ServiceApprovals/Notifications ============
// (chỉ seed nếu localStorage rỗng)
function seedMockCollections() {
  if (typeof window === 'undefined') return;

  // Seed refund requests
  const refundsKey = STORAGE_KEYS.refunds;
  if (!localStorage.getItem(refundsKey)) {
    const seeded = [
      {
        id: 'refund-1',
        orderCode: 'VT-2026-001',
        orderId: 'order-1',
        serviceId: 'hotel-1',
        serviceName: 'Vinpearl Resort & Spa Nha Trang',
        serviceType: 'hotel',
        userId: 'user-1',
        userName: 'Nguyễn Văn An',
        userEmail: 'an.nguyen@example.com',
        partnerId: 'partner-1',
        partnerName: 'VinTravel',
        amount: 2450000,
        originalAmount: 4900000,
        reason: 'Thay đổi lịch trình công tác đột xuất, cần hoàn 50% giá trị đơn',
        status: 'pending',
        requestedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
        processedAt: null,
        adminNote: '',
      },
      {
        id: 'refund-2',
        orderCode: 'VT-2026-002',
        orderId: 'order-2',
        serviceId: 'tour-1',
        serviceName: 'Tour Nha Trang 3N2Đ',
        serviceType: 'tour',
        userId: 'user-2',
        userName: 'Trần Thị Bình',
        userEmail: 'binh.tran@example.com',
        partnerId: 'partner-1',
        partnerName: 'VinTravel',
        amount: 1299000,
        originalAmount: 2599000,
        reason: 'Dịch vụ không đúng mô tả, phòng nhỏ hơn so với ảnh',
        status: 'approved',
        requestedAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
        processedAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
        adminNote: 'Đã duyệt hoàn 50% theo chính sách',
      },
      {
        id: 'refund-3',
        orderCode: 'VT-2026-003',
        orderId: 'order-3',
        serviceId: 'activity-1',
        serviceName: 'VinWonders Nha Trang',
        serviceType: 'activity',
        userId: 'user-3',
        userName: 'Lê Văn Cường',
        userEmail: 'cuong.le@example.com',
        partnerId: 'partner-1',
        partnerName: 'VinTravel',
        amount: 850000,
        originalAmount: 850000,
        reason: 'Trùng lịch với chuyến công tác khác',
        status: 'rejected',
        requestedAt: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString(),
        processedAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
        adminNote: 'Đã quá thời hạn hủy miễn phí (48h), không đủ điều kiện hoàn',
      },
      {
        id: 'refund-4',
        orderCode: 'VT-2026-004',
        orderId: 'order-4',
        serviceId: 'hotel-2',
        serviceName: 'Vinpearl Landmark 81',
        serviceType: 'hotel',
        userId: 'user-4',
        userName: 'Phạm Thị Dung',
        userEmail: 'dung.pham@example.com',
        partnerId: 'partner-1',
        partnerName: 'VinTravel',
        amount: 1890000,
        originalAmount: 1890000,
        reason: 'Khách sạn báo hết phòng dù đã thanh toán thành công',
        status: 'completed',
        requestedAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
        processedAt: new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString(),
        adminNote: 'Đã hoàn 100% qua VNPay',
      },
      {
        id: 'refund-5',
        orderCode: 'VT-2026-005',
        orderId: 'order-5',
        serviceId: 'tour-3',
        serviceName: 'Tour Đà Nẵng - Hội An 2N1Đ',
        serviceType: 'tour',
        userId: 'user-5',
        userName: 'Hoàng Văn Em',
        userEmail: 'em.hoang@example.com',
        partnerId: 'partner-3',
        partnerName: 'Đà Nẵng Travel',
        amount: 950000,
        originalAmount: 1899000,
        reason: 'Thời tiết xấu, tour bị hủy từ phía nhà cung cấp',
        status: 'pending',
        requestedAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
        processedAt: null,
        adminNote: '',
      },
    ];
    saveCollection(refundsKey, seeded);
  }

  // Seed service approvals
  const approvalsKey = STORAGE_KEYS.serviceApprovals;
  if (!localStorage.getItem(approvalsKey)) {
    const seeded = [
      {
        id: 'sa-1',
        type: 'hotel',
        name: 'Mường Thanh Luxury Nha Trang',
        partnerId: 'partner-2',
        partnerName: 'Vinpearl Tourism',
        location: 'Nha Trang, Khánh Hòa',
        price: 1650000,
        originalPrice: 2100000,
        images: [CLOUDINARY_PLACEHOLDER_URL],
        description: 'Khách sạn 5 sao mới khai trương, view biển tuyệt đẹp, hồ bơi vô cực',
        amenities: ['Wifi miễn phí', 'Hồ bơi', 'Bãi biển riêng', 'Spa'],
        status: 'pending',
        submittedAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
        processedAt: null,
        rejectReason: '',
      },
      {
        id: 'sa-2',
        type: 'tour',
        name: 'Tour Phú Quốc 5N4Đ - Khám phá hoàn toàn',
        partnerId: 'partner-2',
        partnerName: 'Vinpearl Tourism',
        location: 'Phú Quốc, Kiên Giang',
        price: 6299000,
        originalPrice: 7999000,
        images: [CLOUDINARY_PLACEHOLDER_URL],
        description: 'Tour 5N4Đ khám phá trọn vẹn Phú Quốc - VinWonders, Safari, Grand World',
        amenities: ['HDV chuyên nghiệp', 'Khách sạn 4*', 'Ăn 3 bữa/ngày'],
        status: 'pending',
        submittedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
        processedAt: null,
        rejectReason: '',
      },
      {
        id: 'sa-3',
        type: 'activity',
        name: 'Lặn biển Nha Trang - Professional',
        partnerId: 'partner-2',
        partnerName: 'Vinpearl Tourism',
        location: 'Nha Trang, Khánh Hòa',
        price: 1250000,
        originalPrice: 1500000,
        images: [CLOUDINARY_PLACEHOLDER_URL],
        description: 'Trải nghiệm lặn biển chuyên nghiệp cùng thợ lặn PADI certified',
        amenities: ['Thiết bị cao cấp', 'Thợ lặn PADI', 'Bảo hiểm'],
        status: 'pending',
        submittedAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
        processedAt: null,
        rejectReason: '',
      },
      {
        id: 'sa-4',
        type: 'hotel',
        name: 'InterContinental Phú Quốc',
        partnerId: 'partner-3',
        partnerName: 'Đà Nẵng Travel',
        location: 'Phú Quốc, Kiên Giang',
        price: 4500000,
        originalPrice: 5500000,
        images: [CLOUDINARY_PLACEHOLDER_URL],
        description: 'Resort cao cấp bậc nhất Phú Quốc',
        amenities: ['Bãi biển riêng', '6 nhà hàng', 'Spa đẳng cấp'],
        status: 'approved',
        submittedAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
        processedAt: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(),
        rejectReason: '',
      },
      {
        id: 'sa-5',
        type: 'tour',
        name: 'Tour team-building Côn Đảo 3N2Đ',
        partnerId: 'partner-4',
        partnerName: 'Saigon Tour Services',
        location: 'Côn Đảo, Bà Rịa-Vũng Tàu',
        price: 3599000,
        originalPrice: 4299000,
        images: [CLOUDINARY_PLACEHOLDER_URL],
        description: 'Tour team-building kết hợp tham quan di tích lịch sử Côn Đảo',
        amenities: ['HDV chuyên nghiệp', 'Hoạt động nhóm', 'Ăn 3 bữa'],
        status: 'rejected',
        submittedAt: new Date(Date.now() - 6 * 24 * 3600 * 1000).toISOString(),
        processedAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
        rejectReason: 'Giá chưa bao gồm vé máy bay cần ghi rõ trong mô tả. Bổ sung thông tin rồi gửi lại.',
      },
    ];
    saveCollection(approvalsKey, seeded);
  }

  // Seed partner notifications
  const notifsKey = STORAGE_KEYS.notifications;
  if (!localStorage.getItem(notifsKey)) {
    const seeded = [
      {
        id: 'notif-1',
        partnerId: 'partner-1',
        type: 'service_approval',
        title: 'Dịch vụ mới cần bổ sung thông tin',
        message: 'Dịch vụ "Tour team-building Côn Đảo 3N2Đ" bị từ chối. Lý do: Giá chưa bao gồm vé máy bay cần ghi rõ trong mô tả.',
        link: '/partner/services',
        read: false,
        createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: 'notif-2',
        partnerId: 'partner-1',
        type: 'review',
        title: 'Đánh giá mới từ khách hàng',
        message: 'Nguyễn Văn An vừa đánh giá 5 sao cho dịch vụ "Vinpearl Resort & Spa Nha Trang"',
        link: '/partner/reviews',
        read: false,
        createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: 'notif-3',
        partnerId: 'partner-1',
        type: 'system',
        title: 'Cập nhật chính sách hoàn tiền',
        message: 'Từ 01/09/2026, chính sách hoàn tiền được điều chỉnh: miễn phí hủy trước 48h thay vì 24h.',
        link: '/partner/settings',
        read: true,
        createdAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
      },
      {
        id: 'notif-4',
        partnerId: 'partner-1',
        type: 'booking',
        title: 'Đơn đặt mới',
        message: 'Đơn VT-2026-001 từ Nguyễn Văn An cần xác nhận trước 18:00 hôm nay.',
        link: '/partner/bookings/order-1',
        read: false,
        createdAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
      },
      {
        id: 'notif-5',
        partnerId: 'partner-1',
        type: 'payout',
        title: 'Yêu cầu rút tiền đã được duyệt',
        message: 'Yêu cầu rút 15.600.000₫ đã được chuyển vào tài khoản VPBANK ****1234.',
        link: '/partner/revenue',
        read: true,
        createdAt: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString(),
      },
    ];
    saveCollection(notifsKey, seeded);
  }
}

// Gọi seed khi module load (chỉ chạy 1 lần khi trang load)
seedMockCollections();

export const uploadService = {
  /**
   * Upload 1 file qua backend Spring Boot (POST /api/files/upload/{subDir}).
   * BE sẽ tự chọn Cloudinary (khi credentials có sẵn trong application.yml) hoặc
   * fallback về local storage. Trả về { url, publicId, originalName, size }.
   *
   * @param {File}   file    File ảnh (JPEG/PNG/WEBP/GIF/PDF)
   * @param {string} subDir  Thư mục con trên Cloudinary: 'services', 'avatars', ...
   *                         (phải nằm trong whitelist ADMIN_PARTNER_DIRS hoặc COMMON_USER_DIRS của BE)
   * @param {object} [opts]
   * @param {AbortSignal} [opts.signal] Để cancel request khi component unmount
   * @returns {Promise<{success: boolean, data?: {url, publicId, originalName, size}, error?: string}>}
   */
  uploadServiceImage: async (file, subDir = 'services', opts = {}) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      if (opts.signal) config.signal = opts.signal;
      const res = await apiClient.post(
        `/files/upload/${encodeURIComponent(subDir)}`,
        formData,
        config
      );
      const body = res.data;
      // BE có thể trả 2 dạng:
      //   1) { success: true, data: { url, publicId|public_id, originalName|original_name, size } }
      //   2) Raw DTO { url, public_id, original_name, size } (không wrap success/data)
      if (body?.success && body.data?.url) {
        return { success: true, data: body.data };
      }
      if (body?.url) {
        return { success: true, data: body };
      }
      return { success: false, error: body?.message || 'Upload thất bại' };
    } catch (error) {
      const status = error?.response?.status;
      const msg = error?.normalized?.message
        || error?.response?.data?.message
        || error?.message
        || 'Upload thất bại';
      console.error('[uploadServiceImage]', status, msg);
      return { success: false, error: msg };
    }
  },
};

// =====================================================
// Voucher Service - VinTravel
// Re-export từ services/voucherService.js để các page có thể
// import từ '../../services/api' (giữ backward compat).
// =====================================================
export { voucherService } from './voucherService.js';

// =====================================================
// Chat Service - VinTravel
// Direct chat User ↔ Partner.
// Map đúng endpoint backend:
//   - user side: /chat/conversations
//   - partner side: /partner/chat/conversations
// =====================================================

export const chatService = {
  /** ===== USER side ===== */
  listConversations: (params = {}) =>
    httpClientChat.get('/chat/conversations', { params }).then((r) => getDataChat(r)),

  getConversation: (publicId) =>
    httpClientChat.get(`/chat/conversations/${publicId}`).then((r) => getDataChat(r)),

  listMessages: (publicId, params = {}) =>
    httpClientChat.get(`/chat/conversations/${publicId}/messages`, { params }).then((r) => getDataChat(r)),

  /**
   * Send message.
   * `body` là field chính (theo SendMessageRequestDTO), nhưng hỗ trợ
   * `content` làm alias cho client code đã viết trước đó.
   */
  sendMessage: (publicId, payload) => {
    const body = {
      body: payload.body ?? payload.content ?? '',
      messageType: payload.messageType ?? 'text',
      attachmentUrl: payload.attachmentUrl ?? null,
      attachmentName: payload.attachmentName ?? null,
    };
    return httpClientChat.post(`/chat/conversations/${publicId}/messages`, body).then((r) => getDataChat(r));
  },

  markRead: (publicId) =>
    httpClientChat.put(`/chat/conversations/${publicId}/read`).then((r) => getDataChat(r)),

  /** Mở hoặc lấy conversation với partner (idempotent — không tạo duplicate). */
  openConversation: ({ partnerPublicId, servicePublicId, bookingPublicId, subject }) =>
    httpClientChat.post('/chat/conversations', {
      partnerPublicId,
      servicePublicId,
      bookingPublicId,
      subject,
    }).then((r) => getDataChat(r)),

  /**
   * Tổng số tin nhắn CHƯA ĐỌC của user (tính từ mọi conversation).
   * Backend trả về `userUnread` trên mỗi ConversationDTO.
   */
  totalUserUnread: async () => {
    try {
      const r = await httpClientChat.get('/chat/conversations', {
        params: { page: 0, size: 200 },
      });
      const items = r?.data?.items || r?.data?.content || [];
      return items.reduce((sum, c) => sum + Number(c.userUnread || c.unread || 0), 0);
    } catch {
      return 0;
    }
  },

  /** ===== PARTNER side ===== */
  partnerUnreadCount: () =>
    httpClientChat.get('/partner/chat/unread-count').then(getDataChat),

  listPartnerConversations: (params = {}) =>
    httpClientChat.get('/partner/chat/conversations', { params }).then((r) => getDataChat(r)),

  getPartnerConversation: (publicId) =>
    httpClientChat.get(`/partner/chat/conversations/${publicId}`).then((r) => getDataChat(r)),

  listPartnerMessages: (publicId, params = {}) =>
    httpClientChat.get(`/partner/chat/conversations/${publicId}/messages`, { params }).then((r) => getDataChat(r)),

  sendPartnerMessage: (publicId, payload) => {
    const body = {
      body: payload.body ?? payload.content ?? '',
      messageType: payload.messageType ?? 'text',
      attachmentUrl: payload.attachmentUrl ?? null,
      attachmentName: payload.attachmentName ?? null,
    };
    return httpClientChat.post(`/partner/chat/conversations/${publicId}/messages`, body).then((r) => getDataChat(r));
  },

  markPartnerRead: (publicId) =>
    httpClientChat.put(`/partner/chat/conversations/${publicId}/read`).then((r) => getDataChat(r)),
};

// =====================================================
// Notification Service - VinTravel
// User endpoints (match backend NotificationController):
//   - GET /notifications/me              - danh sách thông báo của tôi
//   - GET /notifications/me/unread-count - số chưa đọc (Map{count})
//   - POST /notifications/{id}/read      - đánh dấu 1 cái đã đọc
// =====================================================
export const notificationService = {
  /** Lấy danh sách thông báo của user hiện tại. */
  listMine: () =>
    httpClientChat.get('/notifications/me').then(getDataChat),

  /** Số thông báo chưa đọc. */
  unreadCount: async () => {
    try {
      const raw = await httpClientChat.get('/notifications/me/unread-count').then(getDataChat);
      return Number(raw?.count ?? raw?.unreadCount ?? 0) || 0;
    } catch {
      return 0;
    }
  },

  /** Đánh dấu 1 notification đã đọc. */
  markRead: (id) =>
    httpClientChat.post(`/notifications/${id}/read`).then(getDataChat),

  /** Đánh dấu toàn bộ thông báo của tài khoản hiện tại là đã đọc. */
  markAllRead: () =>
    httpClientChat.post('/notifications/read-all').then(getDataChat),
};

export default apiClient;
