# Page Audit — Gap Analysis (2026-09-29)

> Scan tự động + manual review 70 pages trong `src/pages/` × 18 services trong `src/services/` × 35 BE controllers.

## Tổng quan trạng thái

| Lớp | Status | Chi tiết |
|---|---|---|
| Backend (35 controllers, 38 entities) | ✅ Đầy đủ | 180+ endpoints theo AUDIT.md Phiên 8 |
| Services wrappers (18 files) | ✅ Đầy đủ | Không còn "Not implemented" |
| Components (43 files) | ⚠️ Thiếu 4 | Pagination, ErrorState, LoadingState, FormField |
| Routes (61 routes) | ⚠️ 9 pages mồ côi | CheckoutPage, PaymentResultPage, InformationPage, StaticPage, user/Chat, user/Support, partner/Support, partner/PartnerServiceTypeForm, partner/PartnerRooms |
| Hooks (4 files) | ⚠️ Thiếu useAsyncAction | Cần bổ sung |
| Redux (5 slices, 34 actions) | ✅ OK | Auth, search, booking, user, toast |
| Data thật trong DB | ✅ 100 services | Hotel 16, Tour 16, Activity 17, Flight 20, Train 11, Bus 10, Combo 10 |

## Inventory 70 pages

### Public (14 pages)
| Page | Route | Status | Ghi chú |
|---|---|---|---|
| HomePage | `/` | ✅ Có route | Cần verify render data thật |
| SearchPage | `/search` | ✅ Có route | Có filter + pagination |
| HotelDetailPage | `/service/hotel/:id` | ✅ Có route | Detail + reviews + rooms |
| TourDetailPage | `/service/tour/:id` | ✅ Có route | |
| ActivityDetailPage | `/service/activity/:id` | ✅ Có route | |
| TransportDetailPage | `/service/{flight,train,bus}/:id` | ✅ Có route | |
| TravelGuidePage | `/travel-guide` | ✅ Có route | |
| TravelGuideDetailPage | `/travel-guide/:slug` | ✅ Có route | |
| ProviderDetailPage | `/provider/:id` | ✅ Có route | |
| CheckoutPage | (mồ côi) | ⚠️ | Đã thay bằng `/payment/*` |
| PaymentResultPage | (mồ côi) | ⚠️ | Có thể dùng cho MoMo IPN |
| InformationPage | (mồ côi) | ⚠️ | |
| StaticPage | (mồ côi) | ⚠️ | |
| NotFoundPage | `*` | ✅ Có route | |

### Auth (5 pages)
| Page | Route | Status |
|---|---|---|
| LoginPage | `/login` | ✅ |
| RegisterPage | `/register` | ✅ |
| ForgotPasswordPage | `/forgot-password` | ✅ |
| PartnerRegisterPage | `/partner-register` | ✅ |
| CompleteProfilePage | `/complete-profile` | ✅ |

### User (8 pages)
| Page | Route | Status | Cần làm |
|---|---|---|---|
| OrdersPage | `/orders`, `/my-orders` | ✅ Có 2 routes | Verify filter + cancel + auto refund |
| OrderDetailPage | `/orders/:orderId` | ✅ Có route | Verify chi tiết + payment button |
| ProfilePage | `/profile` | ✅ Có route | Verify edit profile + đổi MK |
| FavoritesPage | `/favorites` | ✅ Có route | Verify list + bỏ thích |
| ReviewPage | `/review/:serviceId` | ✅ Có route | Verify form sau khi completed |
| Chat | (mồ côi) | ⚠️ | Cần thêm route `/chat/:conversationId?` |
| MessagesPage | (cần check) | ⚠️ | Có thể map `/messages` |
| Support | (mồ côi) | ⚠️ | Cần thêm route `/support` |

### Partner (17 pages)
| Page | Route | Status | Cần làm |
|---|---|---|---|
| Dashboard | `/partner` | ✅ Có route | Verify stats + charts |
| Analytics | `/partner/analytics` | ✅ Có route | Verify |
| Services | `/partner/services` | ✅ Có route | Verify CRUD |
| ServiceForm | `/partner/services/{create,:id/edit}` | ✅ Có route | Verify multi-step form |
| PartnerServiceTypeForm | (mồ côi) | ⚠️ | Có thể không cần |
| PartnerRooms | (mồ côi) | ⚠️ | Cần route `/partner/services/:id/rooms` |
| Bookings | `/partner/bookings` | ✅ Có route | |
| BookingDetail | `/partner/bookings/:id` | ✅ Có route | |
| Reviews | `/partner/reviews` | ✅ Có route | |
| Messages | `/partner/messages` | ✅ Có route | |
| Notifications | `/partner/notifications` | ✅ Có route | |
| Leads | `/partner/leads` | ✅ Có route | |
| Payouts | `/partner/payouts` | ✅ Có route | |
| Revenue | `/partner/revenue` | ✅ Có route | |
| Settings | `/partner/settings` | ✅ Có route | |
| Support | (mồ côi) | ⚠️ | Cần route `/partner/support` |
| Transport | `/partner/transport` | ✅ Có route | |

### Admin (21 pages)
| Page | Route | Status | Cần làm |
|---|---|---|---|
| Dashboard | `/admin` | ✅ Có route | Verify |
| Services | `/admin/services` | ✅ Có route | Verify approve/reject/hide |
| OrderDetail | `/admin/orders/:id` | ✅ Có route | |
| Orders | `/admin/orders` | ✅ Có route | |
| PartnerRegistrations | (cần check) | ⚠️ | Hiện tại admin/partners có 2 tab |
| Partners | `/admin/partners` | ✅ Có route | |
| Users | `/admin/users` | ✅ Có route | |
| Vouchers | `/admin/promotions` | ✅ Có route (lệch tên) | Rename URL → `/admin/vouchers` |
| Banners | `/admin/banners` | ✅ Có route | |
| Promotions | (cần check) | ⚠️ | Có thể chưa có route riêng |
| Refunds | `/admin/refunds` | ✅ Có route | |
| Reviews | `/admin/reviews` | ✅ Có route | |
| TravelGuides | `/admin/guides` | ✅ Có route | |
| AddonServices | (cần check) | ⚠️ | Có thể chưa có route |
| Destinations | (cần check) | ⚠️ | Có thể chưa có route |
| Transport | `/admin/transport` | ✅ Có route | |
| Withdrawals | `/admin/withdrawals` | ✅ Có route | |
| Reports | `/admin/reports` | ✅ Có route | |
| AuditLog | `/admin/audit-log` | ✅ Có route | |
| Settings | `/admin/settings` | ✅ Có route | |
| Support | `/admin/support` | ✅ Có route | |

## Components thiếu cần tạo

| Component | File mới | Mục đích |
|---|---|---|
| ErrorState | `src/components/common/ErrorState.jsx` | Hiển thị lỗi API + retry button |
| LoadingState | `src/components/common/LoadingState.jsx` | Spinner + skeleton wrapper |
| FormField | `src/components/common/FormField.jsx` | Wrap react-hook-form Controller + label + error |
| useAsyncAction | `src/hooks/useAsyncAction.js` | Hook: loading + try/catch + toast + confirm |

## Routes mồ côi cần xử lý

| Page | Hành động |
|---|---|
| `user/Chat.jsx` | Thêm route `/chat` (đã có MessagesPage riêng → có thể merge) |
| `user/Support.jsx` | Thêm route `/support` |
| `partner/Support.jsx` | Thêm route `/partner/support` |
| `partner/PartnerRooms.jsx` | Thêm route `/partner/services/:id/rooms` |
| `partner/PartnerServiceTypeForm.jsx` | Xóa (không dùng) hoặc merge vào ServiceForm |
| `public/CheckoutPage.jsx` | Xóa (đã thay bằng PaymentPage) |
| `public/PaymentResultPage.jsx` | Thêm route `/payment-result/:orderId` |
| `public/InformationPage.jsx` | Xóa hoặc thêm route `/info/:slug` |
| `public/StaticPage.jsx` | Xóa hoặc thêm route `/static/:slug` |

## Ưu tiên fix theo phase

1. **Phase 2 (Infra)**: tạo 4 component/hook thiếu, fix httpClient error normalization
2. **Phase 3 (USER)**: hoàn thiện 8 pages + thêm 3 routes mồ côi (Chat, Support user/partner, PartnerRooms)
3. **Phase 4 (PARTNER)**: hoàn thiện 17 pages
4. **Phase 5 (ADMIN)**: hoàn thiện 21 pages + verify Vouchers URL rename
