// =====================================================
// Catalog Service - VinTravel
// Public search, services, destinations, banners, promotions
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const catalogService = {
  // ----- Services -----
  searchServices: (params = {}) =>
    httpClient.get('/services', { params }).then((r) => getData(r)),

  getFeaturedServices: () =>
    httpClient.get('/services/featured').then((r) => getData(r)),

  getServiceById: (publicId) =>
    httpClient.get(`/services/${publicId}`).then((r) => getData(r)),

  // ----- Transport (BE không có /transport/* riêng; transport là type con của services) -----
  searchFlights: (params = {}) =>
    httpClient.get('/services', { params: { ...params, type: 'flight' } }).then((r) => getData(r)),

  getFlightById: (id) =>
    httpClient.get(`/services/${id}`).then((r) => getData(r)),

  searchTrains: (params = {}) =>
    httpClient.get('/services', { params: { ...params, type: 'train' } }).then((r) => getData(r)),

  getTrainById: (id) =>
    httpClient.get(`/services/${id}`).then((r) => getData(r)),

  searchBuses: (params = {}) =>
    httpClient.get('/services', { params: { ...params, type: 'bus' } }).then((r) => getData(r)),

  getBusById: (id) =>
    httpClient.get(`/services/${id}`).then((r) => getData(r)),

  // ----- Destinations -----
  getDestinations: () =>
    httpClient.get('/destinations').then((r) => getData(r)),

  // ----- Banners -----
  getBanners: () =>
    httpClient.get('/banners').then((r) => getData(r)),

  // ----- Promotions -----
  getPromotions: () =>
    httpClient.get('/promotions').then((r) => getData(r)),

  // ----- Guides -----
  getGuides: (params = {}) =>
    httpClient.get('/guides', { params }).then((r) => getData(r)),

  getGuideBySlug: (slug) =>
    httpClient.get(`/guides/${slug}`).then((r) => getData(r)),

  getGuideCategories: () =>
    httpClient.get('/guide-categories').then((r) => getData(r)),

  // ----- Settings -----
  getSettings: () =>
    httpClient.get('/settings').then((r) => getData(r)),
};
