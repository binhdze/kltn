import { createSlice } from '@reduxjs/toolkit';

// Key lưu favorites cho guest (chưa đăng nhập) ở localStorage
const GUEST_FAV_KEY = 'vintravel_guest_favorites';

// Đọc danh sách favorite của guest từ localStorage
function loadGuestFavorites() {
  try {
    const raw = localStorage.getItem(GUEST_FAV_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

// Persist danh sách favorites của guest vào localStorage
function saveGuestFavorites(list) {
  try {
    localStorage.setItem(GUEST_FAV_KEY, JSON.stringify(list));
  } catch {
    /* ignore quota errors */
  }
}

const initialState = {
  favorites: loadGuestFavorites(),
  notifications: [],
  settings: {
    language: 'vi',
    currency: 'VND',
  },
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    addFavorite: (state, action) => {
      if (!state.favorites.includes(action.payload)) {
        state.favorites.push(action.payload);
        saveGuestFavorites(state.favorites);
      }
    },
    removeFavorite: (state, action) => {
      state.favorites = state.favorites.filter((id) => id !== action.payload);
      saveGuestFavorites(state.favorites);
    },
    /**
     * Replace toàn bộ favorites (dùng sau khi sync với backend).
     * payload: string[] (publicIds)
     */
    setFavorites: (state, action) => {
      const list = Array.isArray(action.payload) ? action.payload.filter((x) => typeof x === 'string') : [];
      state.favorites = list;
      saveGuestFavorites(state.favorites);
    },
    /**
     * Merge thêm các publicId chưa có vào state (dùng sau khi guest đăng nhập).
     */
    mergeFavorites: (state, action) => {
      const list = Array.isArray(action.payload) ? action.payload : [];
      for (const id of list) {
        if (typeof id === 'string' && !state.favorites.includes(id)) {
          state.favorites.push(id);
        }
      }
      saveGuestFavorites(state.favorites);
    },
    addNotification: (state, action) => {
      state.notifications.unshift(action.payload);
    },
    markNotificationRead: (state, action) => {
      const notification = state.notifications.find((n) => n.id === action.payload);
      if (notification) {
        notification.isRead = true;
      }
    },
    clearNotifications: (state) => {
      state.notifications = [];
    },
    setSettings: (state, action) => {
      state.settings = { ...state.settings, ...action.payload };
    },
  },
});

export const {
  addFavorite,
  removeFavorite,
  setFavorites,
  mergeFavorites,
  addNotification,
  markNotificationRead,
  clearNotifications,
  setSettings,
} = userSlice.actions;

export default userSlice.reducer;
