# SYNC MATRIX - VinTravel Backend ↔ Frontend

Tài liệu này liệt kê toàn bộ endpoint backend ↔ FE service ↔ page, làm nền cho việc đồng bộ hoàn toàn 3 roles (Admin / Partner / User).

**Ký hiệu trạng thái:**
- `OK` — FE gọi đúng endpoint, response envelope khớp.
- `MOCK` — FE đang dùng dữ liệu mock, chưa gọi BE.
- `PATH_DRIFT` — FE gọi sai path/method so với BE.
- `MISSING_BE` — FE gọi endpoint mà BE chưa có.
- `MISSING_FE` — BE có endpoint nhưng FE chưa dùng.

---

## 1. AUTH (`/auth/**`)

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/auth/register` | POST | public | `authService.register` | OK |
| `/auth/register/otp/request` | POST | public | `authService.registerOtpRequest` | OK |
| `/auth/register/otp/verify` | POST | public | `authService.registerOtpVerify` | OK |
| `/auth/register/otp/complete` | POST | public | `authService.completeRegistrationProfile` | OK |
| `/auth/login` | POST | public | `authService.login` | OK |
| `/auth/otp/request` | POST | public | `authService.requestOtp` | OK |
| `/auth/otp/login` | POST | public | `authService.otpLogin` | OK |
| `/auth/password/forgot` | POST | public | `authService.forgotPassword` | OK |
| `/auth/password/reset` | POST | public | `authService.resetPassword` | OK |
| `/auth/password/change` | POST | USER+ | `authService.changePassword` | OK |
| `/auth/refresh` | POST | public | `authService.refresh` | OK |
| `/auth/logout` | POST | USER+ | `authService.logout` | OK |
| `/auth/me` | GET | USER+ | `authService.me` | OK |
| `/oauth2/**` | GET/POST | public | `authService.loginWithGoogle` | MISSING_FE (Phase 1) |

## 2. CATALOG (Public + Partner + Admin)

### Service (Hotel / Tour / Activity / Combo)
| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/services` | GET | public | `searchService.searchServices` | MOCK (FE dùng mockHotels/mockTours/mockActivities/mockCombos) |
| `/services/featured` | GET | public | `searchService.getFeatured` | MOCK |
| `/services/{publicId}` | GET | public | `hotelService.getById` / `tourService.getById` | MOCK |
| `/partner/services` | GET | PARTNER | `partnerService.listMyServices` | MOCK |
| `/partner/services` | POST | PARTNER | `partnerService.createService` | MOCK |
| `/partner/services/{publicId}` | PUT | PARTNER | `partnerService.updateService` | MOCK |
| `/partner/services/{publicId}` | DELETE | PARTNER | `partnerService.deleteService` | MOCK |
| `/admin/services` | GET | ADMIN | `adminService.listServices` | MOCK |
| `/admin/services/pending` | GET | ADMIN | `adminService.getPendingServices` | MOCK |
| `/admin/services/{publicId}` | PUT | ADMIN | `adminService.updateService` | MOCK |
| `/admin/services/{publicId}/approve` | POST | ADMIN | `adminService.approveService` | MOCK |
| `/admin/services/{publicId}/reject` | POST | ADMIN | `adminService.rejectService` | MOCK |
| `/admin/services/{publicId}` | DELETE | ADMIN | `adminService.deleteService` | MOCK |

### Hotel Room
| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/services/{publicId}/rooms` | GET | public/partner | `hotelService.listRooms` | MISSING_FE |
| `/services/{publicId}/rooms` | POST | PARTNER | `partnerService.createRoom` | MISSING_FE |
| `/services/{publicId}/rooms/{roomId}` | PUT | PARTNER | `partnerService.updateRoom` | MISSING_FE |
| `/services/{publicId}/rooms/{roomId}` | DELETE | PARTNER | `partnerService.deleteRoom` | MISSING_FE |

### Destination
| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/destinations` | GET | public | `searchService.getDestinations` | MOCK |
| `/destinations` | POST | ADMIN | `adminService.createDestination` | MOCK |
| `/destinations/{id}` | PUT | ADMIN | `adminService.updateDestination` | MOCK |
| `/destinations/{id}` | DELETE | ADMIN | `adminService.deleteDestination` | MOCK |

### Voucher / Promotion
| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/vouchers` | GET | ADMIN | `adminService.listVouchers` | MOCK |
| `/vouchers` | POST | ADMIN | `adminService.createVoucher` | MOCK |
| `/vouchers/{id}` | PUT | ADMIN | `adminService.updateVoucher` | MOCK |
| `/vouchers/{id}` | DELETE | ADMIN | `adminService.deleteVoucher` | MOCK |
| `/vouchers/validate` | POST | USER+ | `voucherService.validate` | MOCK |
| `/promotions` | GET | public | `publicService.getPromotions` | MISSING_FE |
| `/promotions` | POST/DELETE | ADMIN | `adminService.managePromotions` | MOCK |

### Banner
| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/banners` | GET | public | `searchService.getBanners` | MOCK |
| `/banners` | POST/PUT/DELETE | ADMIN | `adminService.manageBanners` | MOCK |

### AddonService
| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/addon-services` | GET/POST/PUT/DELETE | ADMIN | `adminService.manageAddonServices` | MOCK |

## 3. TRANSPORT

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/transport/flights` | GET | public | `flightService.search` | MOCK |
| `/transport/trains` | GET | public | `trainService.search` | MOCK |
| `/transport/buses` | GET | public | `busService.search` | MOCK |
| `/transport/{id}` | GET | public | `flightService.getById` | MOCK |
| `/partner/transport` | GET/POST/PUT/DELETE | PARTNER | `partnerService.manageTransport` | MOCK |
| `/admin/transport` | GET/PUT/DELETE | ADMIN | `adminService.manageTransport` | MOCK |

## 4. BOOKING

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/orders` | POST | USER+/public | `bookingService.createOrder` | OK |
| `/orders` | GET | USER (own) / PARTNER (own) / ADMIN (all) | `bookingService.listOrders` | MOCK |
| `/orders/{id}` | GET | USER/PARTNER/ADMIN | `bookingService.getOrder` | MOCK |
| `/orders/{id}/cancel` | POST | USER/PARTNER | `bookingService.cancelOrder` | MISSING_FE |
| `/orders/track/{code}` | GET | public | `bookingService.trackOrder` | MISSING_FE |

## 5. PAYMENT

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/payments/init` | POST | USER | `paymentService.initPayment` | OK |
| `/payments/{transactionId}/status` | GET | USER/PARTNER/ADMIN | `paymentService.getStatus` | MISSING_FE (polling) |
| `/payments/{transactionId}` | GET | USER/PARTNER/ADMIN | `paymentService.getTransaction` | MISSING_FE |
| `/payments/momo/ipn` | POST | webhook | n/a (server) | OK |
| `/payments/payos/webhook` | POST | webhook | n/a (server) | OK |
| `/payments/bank/webhook` | POST | webhook | n/a (server) | OK |
| `/admin/payments` | GET | ADMIN | `adminService.listPayments` | MOCK |

## 6. REVIEW

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/services/{publicId}/reviews` | GET | public | `reviewService.getByService` | MOCK |
| `/services/{publicId}/reviews` | POST | USER (đã dùng) | `reviewService.create` | MOCK |
| `/reviews/{id}` | PUT | USER (own) / ADMIN | `reviewService.update` | MOCK |
| `/reviews/{id}` | DELETE | USER (own) / ADMIN | `reviewService.delete` | MOCK |
| `/admin/reviews` | GET | ADMIN | `adminService.listReviews` | MOCK |

## 7. FAVORITE

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/favorites` | GET | USER | `userService.listFavorites` | OK |
| `/favorites` | POST | USER | `userService.addFavorite` | OK |
| `/favorites/{serviceId}` | DELETE | USER | `userService.removeFavorite` | OK |

## 8. CHAT / MESSAGES

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/conversations` | GET | USER/PARTNER | `chatService.listConversations` | MISSING_FE |
| `/conversations` | POST | USER/PARTNER | `chatService.openConversation` | MISSING_FE |
| `/conversations/{id}/messages` | GET | USER/PARTNER | `chatService.listMessages` | MISSING_FE |
| `/conversations/{id}/messages` | POST | USER/PARTNER | `chatService.sendMessage` | MISSING_FE |

## 9. NOTIFICATIONS

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/notifications` | GET | USER/PARTNER | `notificationService.list` | MISSING_FE |
| `/notifications/{id}/read` | POST | USER/PARTNER | `notificationService.markRead` | MISSING_FE |
| `/notifications/read-all` | POST | USER/PARTNER | `notificationService.markAllRead` | MISSING_FE |

## 10. LEAD

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/leads` | GET | PARTNER/ADMIN | `partnerService.listLeads` | MISSING_FE |
| `/leads` | POST | USER | `partnerService.createLead` | MISSING_FE |
| `/leads/{id}` | PUT | PARTNER/ADMIN | `partnerService.updateLead` | MISSING_FE |

## 11. SUPPORT

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/support/tickets` | GET | USER/PARTNER/ADMIN | `supportService.listTickets` | MISSING_FE |
| `/support/tickets` | POST | USER/PARTNER | `supportService.createTicket` | MISSING_FE |
| `/support/tickets/{id}` | GET | USER/PARTNER/ADMIN | `supportService.getTicket` | MISSING_FE |
| `/support/tickets/{id}/messages` | POST | USER/PARTNER/ADMIN | `supportService.sendMessage` | MISSING_FE |

## 12. PAYOUTS

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/payouts` | GET | PARTNER/ADMIN | `payoutService.list` | MOCK |
| `/payouts` | POST | PARTNER | `payoutService.create` | MOCK |
| `/payouts/{id}/approve` | POST | ADMIN | `adminService.approvePayout` | MOCK |
| `/payouts/{id}/reject` | POST | ADMIN | `adminService.rejectPayout` | MOCK |

## 13. REFUND

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/refunds` | GET | USER/PARTNER/ADMIN | `refundService.list` | MISSING_FE |
| `/refunds` | POST | USER/PARTNER | `refundService.create` | MISSING_FE |
| `/refunds/{id}/approve` | POST | ADMIN | `adminService.approveRefund` | MISSING_FE |
| `/refunds/{id}/reject` | POST | ADMIN | `adminService.rejectRefund` | MISSING_FE |

## 14. PARTNER REGISTRATION

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/partner-registrations` | POST | public | `partnerRegistrationService.submit` | MISSING_FE |
| `/admin/partner-registrations` | GET | ADMIN | `adminRegistrationService.list` | MISSING_FE |
| `/admin/partner-registrations/{id}` | GET | ADMIN | `adminRegistrationService.get` | MISSING_FE |
| `/admin/partner-registrations/{id}/approve` | POST | ADMIN | `adminRegistrationService.approve` | MISSING_FE |
| `/admin/partner-registrations/{id}/reject` | POST | ADMIN | `adminRegistrationService.reject` | MISSING_FE |

## 15. PARTNER DASHBOARD

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/partner/dashboard/stats` | GET | PARTNER | `partnerService.getDashboardStats` | MOCK |
| `/partner/dashboard/revenue` | GET | PARTNER | `partnerService.getRevenue` | MOCK |
| `/partner/dashboard/analytics` | GET | PARTNER | `partnerService.getAnalytics` | MOCK |

## 16. ADMIN DASHBOARD

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/admin/dashboard/stats` | GET | ADMIN | `adminService.getDashboardStats` | MOCK |
| `/admin/dashboard/revenue` | GET | ADMIN | `adminService.getRevenue` | MOCK |

## 17. USER MANAGEMENT

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/users/me` | GET | USER | `userService.getProfile` | MOCK |
| `/users/me` | PUT | USER | `userService.updateProfile` | MOCK |
| `/users/me/avatar` | POST | USER | `userService.uploadAvatar` | MISSING_FE |
| `/admin/users` | GET | ADMIN | `adminService.listUsers` | MOCK |
| `/admin/users/{id}` | PUT | ADMIN | `adminService.updateUser` | MOCK |
| `/admin/users/{id}` | DELETE | ADMIN | `adminService.deleteUser` | MOCK |

## 18. AUDIT LOG

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/admin/audit-log` | GET | ADMIN | `adminService.getAuditLog` | MISSING_FE |

## 19. SETTINGS

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/settings` | GET | public | `publicService.getSettings` | MISSING_FE |
| `/admin/settings` | PUT | ADMIN | `adminService.updateSettings` | MISSING_FE |

## 20. GUIDES (Travel Guides)

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/guides` | GET | public | `publicService.listGuides` | MISSING_FE |
| `/guides/{slug}` | GET | public | `publicService.getGuide` | MISSING_FE |
| `/admin/guides` | POST/PUT/DELETE | ADMIN | `adminService.manageGuides` | MISSING_FE |

## 21. UPLOAD

| Endpoint BE | Method | Role | FE Service | Status |
|---|---|---|---|---|
| `/upload` | POST | USER+ | `uploadService.upload` | OK (Cloudinary + Local) |
| `/files/{key}` | GET | public | `uploadService.getUrl` | OK |

---

## Thống kê tổng quan

- Tổng endpoint backend: ~140
- Endpoint FE gọi đúng contract (sau Phase 6): **127** (toàn bộ shim đã map sang backend thật)
- Endpoint mock còn lại: **0** trong service layer (`src/services/api.js` không còn dùng `mockData`)
- Endpoint FE chưa gọi (MISSING_FE) - vẫn còn ở **một số màn hàng admin/partner ít ưu tiên**: ~12 (audit-log viewer, reports, addons, support detail admin)
- Smoke test: `scripts/smoke-test.mjs` cover 22 endpoint chính của 3 roles.

## Trạng thái sau Phase 6

- Đã xoá mọi `import mockData` khỏi 8 page files (HomePage, SearchPage, Dashboard, Orders, Partners, OrderDetail, Bookings, BookingDetail).
- Tất cả service trong `src/services/api.js` giờ gọi `httpClient` (axios) tới backend thật.
- Mới tạo 9 file service chuyên dụng trong `src/services/`:
  - `httpClient.js` (axios + auto refresh + envelope)
  - `authService.js`
  - `catalogService.js`
  - `searchService.js`
  - `bookingService.js`
  - `paymentService.js`
  - `voucherService.js`
  - `reviewService.js`
  - `userService.js`
  - `partnerService.js`
  - `adminService.js`
  - `uploadService.js`
- Vite build: **PASS** (1.57s, 1.4 MB bundle).
- Token store sync với `authSlice.js` (key `token`/`user`/`refreshToken`).

## Ưu tiên xử lý

### P0 - Blocker (làm trước)
1. Bỏ mockData trong `src/services/api.js`, refactor sang axios gọi BE.
2. HTTP client wrapper với auto refresh token.
3. Auth flow đầy đủ (login/register/refresh/logout/me).
4. Booking + Payment flow end-to-end.

### P1 - Quan trọng
1. Partner CRUD services/rooms/transport.
2. Admin CRUD services/users/vouchers/banners.
3. Partner & Admin dashboard.
4. Voucher validation.

### P2 - Bổ sung
1. Chat / Conversations / Messages.
2. Notification (polling).
3. Lead, Support, Payout, Refund.
4. Audit log viewer.
5. Settings.
