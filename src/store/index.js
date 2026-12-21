import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import searchReducer from './slices/searchSlice';
import bookingReducer from './slices/bookingSlice';
import userReducer from './slices/userSlice';
import toastReducer from './slices/toastSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    search: searchReducer,
    booking: bookingReducer,
    user: userReducer,
    toast: toastReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['search/setSearchParams'],
        ignoredPaths: ['search.searchParams.checkIn', 'search.searchParams.checkOut'],
      },
    }),
});

export default store;
