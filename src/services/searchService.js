// =====================================================
// Search Service - VinTravel
// Quick search, featured, banners, destinations (public)
// =====================================================

import httpClient, { getData } from './httpClient.js';

export const searchService = {
  // Quick search: hotels, tours, activities, combos
  searchServices: (params = {}) =>
    httpClient.get('/services', { params }).then((r) => getData(r)),

  // Featured services for homepage
  getFeatured: () =>
    httpClient.get('/services/featured').then((r) => getData(r)),

  // Destinations
  getDestinations: () =>
    httpClient.get('/destinations').then((r) => getData(r)),

  // Banners
  getBanners: () =>
    httpClient.get('/banners').then((r) => getData(r)),

  // Promotions page
  getPromotions: () =>
    httpClient.get('/promotions').then((r) => getData(r)),

  // Travel guides
  getGuides: (params = {}) =>
    httpClient.get('/guides', { params }).then((r) => getData(r)),

  getGuideBySlug: (slug) =>
    httpClient.get(`/guides/${slug}`).then((r) => getData(r)),

  // Hero slides (public)
  // Hero slides (public)
  getHeroSlides: () =>
    httpClient.get('/hero-slides').then((r) => getData(r) || []),
};
