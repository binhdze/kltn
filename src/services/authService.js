// =====================================================
// Auth Service - VinTravel
// =====================================================

import httpClient, { tokenStore, getData } from './httpClient.js';

const extractToken = (d) => d?.access_token || d?.accessToken || d?.token;

export const authService = {
  // ----- Register (legacy simple form) -----
  register: (data) =>
    httpClient.post('/auth/register', data).then((r) => getData(r)),

  // ----- Register OTP (2-step) -----
  registerOtpRequest: (data) =>
    httpClient.post('/auth/register/otp/request', data).then((r) => getData(r)),

  registerOtpVerify: (data) =>
    httpClient.post('/auth/register/otp/verify', data).then((r) => {
      const d = getData(r);
      const token = extractToken(d);
      if (token) {
        tokenStore.set(token, d.refresh_token || d.refreshToken);
        tokenStore.setUser(d.user);
      }
      return d;
    }),

  completeRegistrationProfile: (data) =>
    httpClient.post('/auth/register/otp/complete', data).then((r) => getData(r)),

  // ----- Login -----
  login: (email, password) =>
    httpClient.post('/auth/login', { identifier: email, password }).then((r) => {
      const d = getData(r);
      const token = extractToken(d);
      if (token) {
        tokenStore.set(token, d.refresh_token || d.refreshToken);
        tokenStore.setUser(d.user);
      }
      return d;
    }),

  // ----- OTP Login -----
  requestOtp: (email) =>
    httpClient.post('/auth/otp/request', { email }).then((r) => getData(r)),

  otpLogin: (email, otp) =>
    httpClient.post('/auth/otp/login', { email, otp }).then((r) => {
      const d = getData(r);
      const token = extractToken(d);
      if (token) {
        tokenStore.set(token, d.refresh_token || d.refreshToken);
        tokenStore.setUser(d.user);
      }
      return d;
    }),

  // ----- Password -----
  forgotPassword: (email) =>
    httpClient.post('/auth/password/forgot', { email }).then((r) => getData(r)),

  resetPassword: (token, newPassword) =>
    httpClient.post('/auth/password/reset', { token, newPassword }).then((r) => getData(r)),

  changePassword: (currentPassword, newPassword) =>
    httpClient.post('/auth/password/change', { currentPassword, newPassword }).then((r) => getData(r)),

  // ----- Session -----
  me: () => httpClient.get('/auth/me').then((r) => getData(r)),

  refresh: (refreshToken) =>
    // BE refresh API expect snake_case `refresh_token` (Jackson SNAKE_CASE).
    httpClient.post('/auth/refresh', { refresh_token: refreshToken }).then((r) => getData(r)),

  logout: () => {
    const refresh = tokenStore.getRefresh();
    tokenStore.clear();
    // BE logout API expect snake_case `refresh_token` (Jackson SNAKE_CASE).
    return httpClient.post('/auth/logout', { refresh_token: refresh }).catch(() => {});
  },

  // ----- Google OAuth2 -----
  loginWithGoogle: (idToken) =>
    httpClient.post('/auth/oauth2/google', { idToken }).then((r) => {
      const d = getData(r);
      const token = extractToken(d);
      if (token) {
        tokenStore.set(token, d.refresh_token || d.refreshToken);
        tokenStore.setUser(d.user);
      }
      return d;
    }),
};
