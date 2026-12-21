import { createSlice } from '@reduxjs/toolkit';

// Load auth state from localStorage
const loadAuthState = () => {
  try {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    if (token && user) {
      return {
        user: JSON.parse(user),
        token,
        role: JSON.parse(user).role,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };
    }
  } catch (e) {
    console.error('Error loading auth state:', e);
  }
  return null;
};

const initialState = loadAuthState() || {
  user: null,
  token: null,
  role: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.isLoading = false;
      state.isAuthenticated = true;
      // Chấp nhận cả { user, token } lẫn { user, accessToken } (response từ apiClient.normalizeAuth)
      const incomingToken = action.payload?.token ?? action.payload?.accessToken ?? null;
      state.user = action.payload?.user ?? null;
      state.token = incomingToken;
      state.role = state.user?.role ?? null;
      state.error = null;

      // Save to localStorage for persistence (chỉ lưu nếu có token để tránh lưu 'undefined')
      if (incomingToken) localStorage.setItem('token', incomingToken);
      if (state.user) localStorage.setItem('user', JSON.stringify(state.user));
    },
    loginFailure: (state, action) => {
      state.isLoading = false;
      state.error = action.payload;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.role = null;
      state.isAuthenticated = false;
      state.error = null;
      
      // Clear localStorage
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
      localStorage.setItem('user', JSON.stringify(state.user));
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const { 
  loginStart, 
  loginSuccess, 
  loginFailure, 
  logout, 
  updateUser, 
  clearError 
} = authSlice.actions;

export default authSlice.reducer;
