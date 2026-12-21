import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import PublicRoute from './PublicRoute';
import { MainLayout, AdminLayout, PartnerLayout } from '../layouts';

// Mỗi trang là một chunk riêng. Người dùng chỉ tải mã của màn hình đang mở,
// thay vì tải đồng thời toàn bộ public/user/admin/partner ngay ở trang chủ.
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'));
const PartnerRegisterPage = lazy(() => import('../pages/auth/PartnerRegisterPage'));
const CompleteProfilePage = lazy(() => import('../pages/auth/CompleteProfilePage'));

const HomePage = lazy(() => import('../pages/public/HomePage'));
const SearchPage = lazy(() => import('../pages/public/SearchPage'));
const HotelDetailPage = lazy(() => import('../pages/public/HotelDetailPage'));
const TourDetailPage = lazy(() => import('../pages/public/TourDetailPage'));
const ActivityDetailPage = lazy(() => import('../pages/public/ActivityDetailPage'));
const ComboDetailPage = lazy(() => import('../pages/public/ComboDetailPage'));
const TransportDetailPage = lazy(() => import('../pages/public/TransportDetailPage'));
const PaymentPage = lazy(() => import('../pages/public/PaymentPage'));
const CheckoutPage = lazy(() => import('../pages/public/CheckoutPage'));
const OrderSuccessPage = lazy(() => import('../pages/public/OrderSuccessPage'));
const MyOrdersPage = lazy(() => import('../pages/public/MyOrdersPage'));
const TravelGuidePage = lazy(() => import('../pages/public/TravelGuidePage'));
const TravelGuideDetailPage = lazy(() => import('../pages/public/TravelGuideDetailPage'));
const ProviderDetailPage = lazy(() => import('../pages/public/ProviderDetailPage'));
const PromotionsPage = lazy(() => import('../pages/public/PromotionsPage'));
const StaticPage = lazy(() => import('../pages/public/StaticPage'));

const OrdersPage = lazy(() => import('../pages/user/OrdersPage'));
const OrderDetailPage = lazy(() => import('../pages/user/OrderDetailPage'));
const TripsPage = lazy(() => import('../pages/user/TripsPage'));
const ReviewPage = lazy(() => import('../pages/user/ReviewPage'));
const MyReviewsPage = lazy(() => import('../pages/user/MyReviewsPage'));
const ProfilePage = lazy(() => import('../pages/user/ProfilePage'));
const FavoritesPage = lazy(() => import('../pages/user/FavoritesPage'));
const UserSupportPage = lazy(() => import('../pages/user/Support'));
const UserMessagesPage = lazy(() => import('../pages/user/MessagesPage'));
const UserNotificationsPage = lazy(() => import('../pages/user/NotificationsPage'));

const AdminDashboard = lazy(() => import('../pages/admin/Dashboard'));
const AdminUsers = lazy(() => import('../pages/admin/Users'));
const AdminPartners = lazy(() => import('../pages/admin/Partners'));
const AdminOrders = lazy(() => import('../pages/admin/Orders'));
const AdminOrderDetail = lazy(() => import('../pages/admin/OrderDetail'));
const AdminVouchers = lazy(() => import('../pages/admin/Vouchers'));
const AdminBanners = lazy(() => import('../pages/admin/Banners'));
const AdminHeroBanners = lazy(() => import('../pages/admin/HeroBanners'));
const AdminServices = lazy(() => import('../pages/admin/Services'));
const AdminReviews = lazy(() => import('../pages/admin/Reviews'));
const AdminRefunds = lazy(() => import('../pages/admin/Refunds'));
const AdminWithdrawals = lazy(() => import('../pages/admin/Withdrawals'));
const AdminAuditLog = lazy(() => import('../pages/admin/AuditLog'));
const AdminReports = lazy(() => import('../pages/admin/Reports'));
const AdminSettings = lazy(() => import('../pages/admin/Settings'));
const AdminTravelGuides = lazy(() => import('../pages/admin/TravelGuides'));
const AdminSupport = lazy(() => import('../pages/admin/Support'));

const PartnerDashboard = lazy(() => import('../pages/partner/Dashboard'));
const PartnerServices = lazy(() => import('../pages/partner/Services'));
const PartnerServiceTypeForm = lazy(() => import('../pages/partner/PartnerServiceTypeForm'));
const PartnerBookings = lazy(() => import('../pages/partner/Bookings'));
const PartnerBookingDetail = lazy(() => import('../pages/partner/BookingDetail'));
const PartnerRevenue = lazy(() => import('../pages/partner/Revenue'));
const PartnerMessages = lazy(() => import('../pages/partner/Messages'));
const PartnerReviews = lazy(() => import('../pages/partner/Reviews'));
const PartnerNotifications = lazy(() => import('../pages/partner/Notifications'));
const PartnerSettings = lazy(() => import('../pages/partner/Settings'));
const PartnerPayouts = lazy(() => import('../pages/partner/Payouts'));
const PartnerAnalytics = lazy(() => import('../pages/partner/Analytics'));
const PartnerSupport = lazy(() => import('../pages/partner/Support'));
const PartnerRooms = lazy(() => import('../pages/partner/PartnerRooms'));
const PartnerCheckIn = lazy(() => import('../pages/partner/CheckIn'));

const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

function RouteLoading() {
  return <div className="route-loading" role="status" aria-live="polite">Đang tải nội dung...</div>;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoading />}>
    <Routes>
      {/* ========== AUTH ROUTES (Standalone - No MainLayout) ========== */}
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/partner-register" element={<PartnerRegisterPage />} />
      </Route>

      {/* ========== POST-AUTH SETUP (needs login, no MainLayout) ========== */}
      <Route element={<ProtectedRoute allowedRoles={['user', 'admin', 'partner']} />}>
        <Route path="/complete-profile" element={<CompleteProfilePage />} />
      </Route>

      {/* ========== PUBLIC ROUTES (With MainLayout) ========== */}
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="service/hotel/:id" element={<HotelDetailPage />} />
        <Route path="service/tour/:id" element={<TourDetailPage />} />
        <Route path="service/activity/:id" element={<ActivityDetailPage />} />
        <Route path="service/combo/:id" element={<ComboDetailPage />} />
          <Route path="service/flight/:id" element={<TransportDetailPage transportType="flight" />} />
          <Route path="service/train/:id" element={<TransportDetailPage transportType="train" />} />
          <Route path="service/bus/:id" element={<TransportDetailPage transportType="bus" />} />
        <Route path="travel-guide" element={<TravelGuidePage />} />
        <Route path="travel-guide/:slug" element={<TravelGuideDetailPage />} />
        <Route path="provider/:id" element={<ProviderDetailPage />} />
        <Route path="promotions" element={<PromotionsPage />} />
        <Route path="info/:slug" element={<StaticPage />} />

        {/* Protected User Routes (only role='user') */}
        <Route element={<ProtectedRoute allowedRoles={['user']} />}>
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:orderId" element={<OrderDetailPage />} />
          <Route path="trips" element={<TripsPage />} />
          <Route path="trips/:tripId" element={<TripsPage />} />
          <Route path="review/:orderId" element={<ReviewPage />} />
          <Route path="my-reviews" element={<MyReviewsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="favorites" element={<FavoritesPage />} />
          <Route path="support" element={<UserSupportPage />} />
          <Route path="support/:ticketId" element={<UserSupportPage />} />
          <Route path="messages" element={<UserMessagesPage />} />
          <Route path="messages/:conversationId" element={<UserMessagesPage />} />
          <Route path="notifications" element={<UserNotificationsPage />} />
          <Route path="payment/:orderPublicId" element={<PaymentPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="order-success/:orderId" element={<OrderSuccessPage />} />
          <Route path="my-orders" element={<MyOrdersPage />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* ========== ADMIN ROUTES ========== */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route element={<AdminLayout />}>
          <Route path="admin" element={<AdminDashboard />} />
          <Route path="admin/users" element={<AdminUsers />} />
          <Route path="admin/partners" element={<AdminPartners />} />
          <Route path="admin/orders" element={<AdminOrders />} />
          <Route path="admin/orders/:id" element={<AdminOrderDetail />} />
          <Route path="admin/notifications" element={<UserNotificationsPage admin />} />
          <Route path="admin/services" element={<AdminServices />} />
          <Route path="admin/reviews" element={<AdminReviews />} />
          <Route path="admin/refunds" element={<AdminRefunds />} />
          <Route path="admin/withdrawals" element={<AdminWithdrawals />} />
          <Route path="admin/audit-log" element={<AdminAuditLog />} />
          <Route path="admin/support" element={<AdminSupport />} />
          <Route path="admin/promotions" element={<AdminVouchers />} />
          <Route path="admin/banners" element={<AdminBanners />} />
          <Route path="admin/hero-banners" element={<AdminHeroBanners />} />
          <Route path="admin/guides" element={<AdminTravelGuides />} />
          <Route path="admin/reports" element={<AdminReports />} />
          <Route path="admin/settings" element={<AdminSettings />} />
        </Route>
      </Route>

      {/* ========== PARTNER ROUTES ========== */}
      <Route element={<ProtectedRoute allowedRoles={['partner']} />}>
        <Route element={<PartnerLayout />}>
          <Route path="partner" element={<PartnerDashboard />} />
          <Route path="partner/analytics" element={<PartnerAnalytics />} />
          <Route path="partner/services" element={<PartnerServices />} />
          <Route path="partner/services/create" element={<PartnerServiceTypeForm />} />
          <Route path="partner/services/:id/edit" element={<PartnerServiceTypeForm />} />
          <Route path="partner/bookings" element={<PartnerBookings />} />
          <Route path="partner/check-in" element={<PartnerCheckIn />} />
          <Route path="partner/bookings/:id" element={<PartnerBookingDetail />} />
          <Route path="partner/reviews" element={<PartnerReviews />} />
          <Route path="partner/payouts" element={<PartnerPayouts />} />
          <Route path="partner/revenue" element={<PartnerRevenue />} />
          <Route path="partner/messages" element={<PartnerMessages />} />
          <Route path="partner/messages/:conversationId" element={<PartnerMessages />} />
          <Route path="partner/notifications" element={<PartnerNotifications />} />
          <Route path="partner/settings" element={<PartnerSettings />} />
          <Route path="partner/support" element={<PartnerSupport />} />
          <Route path="partner/services/:id/rooms" element={<PartnerRooms />} />
        </Route>
      </Route>

      {/* Catch all */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
  );
}
