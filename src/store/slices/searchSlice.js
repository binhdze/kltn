import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  searchParams: {
    type: 'hotel', // hotel, flight, tour, combo, bus, entertainment
    location: '',
    checkIn: null,
    checkOut: null,
    guests: 1,
    rooms: 1,
  },
  filters: {
    priceRange: [0, 10000000],
    rating: [],
    amenities: [],
    sortBy: 'popularity',
  },
  results: [],
  isLoading: false,
  error: null,
};

const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    setSearchType: (state, action) => {
      state.searchParams.type = action.payload;
    },
    setSearchParams: (state, action) => {
      state.searchParams = { ...state.searchParams, ...action.payload };
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters: (state) => {
      state.filters = initialState.filters;
    },
    setResults: (state, action) => {
      state.results = action.payload;
      state.isLoading = false;
    },
    setSearchLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setSearchError: (state, action) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    clearSearch: (state) => {
      state.searchParams = initialState.searchParams;
      state.results = [];
      state.error = null;
    },
  },
});

export const {
  setSearchType,
  setSearchParams,
  setFilters,
  resetFilters,
  setResults,
  setSearchLoading,
  setSearchError,
  clearSearch,
} = searchSlice.actions;

export default searchSlice.reducer;
