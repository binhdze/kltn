// =====================================================
// VinTravel HTTP Client
// Axios instance + auto refresh token + response envelope
// =====================================================

import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export function apiMediaUrl(url) {
  return typeof url === 'string' && url.startsWith('/api/')
    ? BASE_URL.replace(/\/$/, '') + url.slice(4)
    : url;
}

// ----- Token storage helpers -----
// Sync với authSlice.js — đọc key 'token' (FE legacy) và 'user'.
const ACCESS_KEY = 'token';
const REFRESH_KEY = 'refreshToken';
const USER_KEY = 'user';

export const tokenStore = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  getUser: () => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },
  set: (access, refresh) => {
    if (access) localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  setUser: (user) => {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

// ----- Axios instance -----
export const httpClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// ----- Request interceptor: gắn access token + convert camelCase → snake_case -----
const toSnake = (str) => str.replace(/([A-Z])/g, (_, c) => '_' + c.toLowerCase());
const keysToSnake = (obj) => {
  if (Array.isArray(obj)) return obj.map(keysToSnake);
  if (obj && typeof obj === 'object' && obj.constructor === Object) {
    return Object.keys(obj).reduce((acc, k) => {
      acc[toSnake(k)] = keysToSnake(obj[k]);
      return acc;
    }, {});
  }
  return obj;
};

httpClient.interceptors.request.use(
  (config) => {
    const access = tokenStore.getAccess();
    if (access && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${access}`;
    }
    // Convert camelCase JSON keys → snake_case để BE Jackson SNAKE_CASE deserialize đúng.
    // Bỏ qua FormData (multipart), Blob, và URLSearchParams.
    if (config.data && typeof config.data === 'object' && !(config.data instanceof FormData) && !(config.data instanceof Blob) && !(config.data instanceof URLSearchParams)) {
      config.data = keysToSnake(config.data);
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ----- Response interceptor: unwrap envelope + auto refresh -----
let refreshInFlight = null;

// Recursively transform snake_case keys → camelCase.
// BE trả về snake_case (Jackson SNAKE_CASE), còn FE code dùng camelCase.
const toCamel = (str) => str.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
const keysToCamel = (obj) => {
  if (Array.isArray(obj)) return obj.map(keysToCamel);
  if (obj && typeof obj === 'object' && obj.constructor === Object) {
    return Object.keys(obj).reduce((acc, k) => {
      acc[toCamel(k)] = keysToCamel(obj[k]);
      return acc;
    }, {});
  }
  return obj;
};

const unwrap = (data) => {
  // BE trả về Page<> object (Spring Data) trực tiếp, không có envelope.
  // Các controller khác trả Map.of("success", true) hoặc DTO trực tiếp.
  // Chuẩn hoá về dạng: { success, data, message, code }.
  if (data && typeof data === 'object' && 'success' in data) {
    return data;
  }
  if (data && typeof data === 'object' && 'content' in data && Array.isArray(data.content)) {
    // Spring Data Page → transform snake_case → camelCase cho cả items
    const transformedItems = data.content.map(keysToCamel);
    return {
      success: true,
      data: {
        items: transformedItems,
        total: data.total_elements ?? data.totalElements,
        page: data.number ?? data.page ?? 0,
        size: data.size,
        totalPages: data.total_pages ?? data.totalPages ?? 1,
      },
      message: null,
      code: 200,
    };
  }
  // Single object/array → transform keys sang camelCase
  return { success: true, data: keysToCamel(data), message: null, code: 200 };
};

function expireSession() {
  if (!tokenStore.getAccess() && !tokenStore.getRefresh()) return;
  tokenStore.clear();
  window.dispatchEvent(new Event('vintravel:logout'));
}

export async function refreshSession(rejectedAuthorization) {
  const access = tokenStore.getAccess();
  if (access && rejectedAuthorization && rejectedAuthorization !== `Bearer ${access}`) return access;
  const refresh = tokenStore.getRefresh();
  if (!refresh) {
    expireSession();
    return null;
  }
  if (!refreshInFlight) {
    refreshInFlight = axios.post(`${BASE_URL}/auth/refresh`, { refresh_token: refresh }, { timeout: 30000 })
      .then(({ data }) => {
        if (tokenStore.getRefresh() !== refresh) return null;
        const payload = unwrap(data);
        const newAccess = payload?.data?.accessToken || payload?.data?.access_token || payload?.data?.token;
        if (newAccess) tokenStore.set(newAccess, payload?.data?.refreshToken || payload?.data?.refresh_token || refresh);
        return newAccess || null;
      })
      .catch((error) => {
        if ([400, 401, 403].includes(error.response?.status) && tokenStore.getRefresh() === refresh) {
          expireSession();
        }
        return null;
      })
      .finally(() => { refreshInFlight = null; });
  }
  return refreshInFlight;
}

httpClient.interceptors.response.use(
  (response) => {
    const unwrapped = unwrap(response.data);
    response.data = unwrapped;
    return response;
  },
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (status === 401 && original && !original._retry && !original.url?.startsWith('/auth/')) {
      original._retry = true;
      const access = await refreshSession(original.headers.Authorization);
      if (access) {
        original.headers.Authorization = `Bearer ${access}`;
        return httpClient(original);
      }
    }

    // Chuẩn hoá error trả về
    const errData = error.response?.data;
    const normalized = {
      success: false,
      data: null,
      message:
        errData?.message ||
        errData?.error ||
        (status === 401 ? 'Phiên đăng nhập cần được xác thực lại. Vui lòng thử lại hoặc đăng nhập.' : null) ||
        (status === 403 ? 'Bạn không có quyền thực hiện hành động này.' : null) ||
        error.message ||
        'Có lỗi xảy ra, vui lòng thử lại.',
      code: errData?.code || status || 500,
      fieldErrors: errData?.fieldErrors || null,
    };
    error.normalized = normalized;
    return Promise.reject(error);
  },
);

// ----- Helper: lấy data hoặc throw error message -----
export const getData = (response) => {
  const body = response?.data;
  if (!body || typeof body !== 'object') return null;
  if (body.success === false) {
    const err = new Error(body.message || body.code || 'Thao tác thất bại');
    err.normalized = {
      success: false,
      data: body.data ?? null,
      message: body.message || 'Thao tác thất bại',
      code: body.code || body.status || 400,
      fieldErrors: body.fieldErrors || null,
    };
    throw err;
  }
  // Một số endpoint backend trả raw DTO (không wrap {data, success}).
  // Nếu có .data thì unwrap, ngược lại trả raw body (hỗ trợ kiểm tra svcRes.success ở FE).
  if (Object.prototype.hasOwnProperty.call(body, 'data') && body.data !== undefined) {
    return body.data;
  }
  return body;
};

export const getErrorMessage = (error) => error.normalized?.message || error.message || 'Có lỗi xảy ra';

export default httpClient;
