import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  cart: [],
  bookingInfo: null,
  paymentMethod: null,
  paymentStatus: 'pending', // pending, processing, success, failed, expired
  paymentExpiry: null,
  isLoading: false,
  error: null,
};

const bookingSlice = createSlice({
  name: 'booking',
  initialState,
  reducers: {
    addToCart: (state, action) => {
      state.cart.push(action.payload);
    },
    removeFromCart: (state, action) => {
      state.cart = state.cart.filter(item => item.id !== action.payload);
    },
    updateCartItem: (state, action) => {
      const index = state.cart.findIndex(item => item.id === action.payload.id);
      if (index !== -1) {
        state.cart[index] = { ...state.cart[index], ...action.payload };
      }
    },
    clearCart: (state) => {
      state.cart = [];
    },
    setBookingInfo: (state, action) => {
      state.bookingInfo = action.payload;
    },
    setPaymentMethod: (state, action) => {
      state.paymentMethod = action.payload;
    },
    setPaymentStatus: (state, action) => {
      state.paymentStatus = action.payload;
    },
    setPaymentExpiry: (state, action) => {
      state.paymentExpiry = action.payload;
    },
    setBookingLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setBookingError: (state, action) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    resetBooking: (state) => {
      state.cart = [];
      state.bookingInfo = null;
      state.paymentMethod = null;
      state.paymentStatus = 'pending';
      state.paymentExpiry = null;
      state.isLoading = false;
      state.error = null;
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  updateCartItem,
  clearCart,
  setBookingInfo,
  setPaymentMethod,
  setPaymentStatus,
  setPaymentExpiry,
  setBookingLoading,
  setBookingError,
  resetBooking,
} = bookingSlice.actions;

export default bookingSlice.reducer;
