package com.vintravel.modules.bookings;

import com.vintravel.common.security.AuthPrincipal;
import com.vintravel.modules.catalog.HotelRoom;
import com.vintravel.modules.catalog.HotelRoomRepository;
import com.vintravel.modules.catalog.RoomCalendarService;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import com.vintravel.modules.notifications.NotificationEntity.RecipientRole;
import com.vintravel.modules.notifications.NotificationService;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.settings.SiteSettingService;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingAdminNotificationTest {
    @Mock OrderRepository orders;
    @Mock ServiceRepository services;
    @Mock HotelRoomRepository rooms;
    @Mock RoomCalendarService calendar;
    @Mock UserRepository users;
    @Mock PartnerRepository partners;
    @Mock NotificationService notifications;
    @Mock SiteSettingService settings;

    @InjectMocks OrderService orderService;

    @BeforeEach
    void authenticateCustomer() {
        var principal = new AuthPrincipal(1L, "customer", "user");
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(principal, null, List.of()));
        when(orders.save(any(OrderEntity.class))).thenAnswer(call -> call.getArgument(0));
    }

    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void newHotelBookingNotifiesAdminAndPartnerWithTheirOwnLinks() {
        givenActiveAdmin();
        OrderEntity order = createHotelBooking(Map.of());

        assertEquals(OrderEntity.Status.pending, order.getStatus());
        verify(notifications).create(eq(91L), eq(RecipientRole.admin), eq("new_order"),
            contains(order.getOrderCode()), contains(order.getServiceName()),
            eq("/admin/orders/" + order.getPublicId()));
        verify(notifications).create(eq(81L), eq(RecipientRole.partner), eq("new_order"),
            anyString(), anyString(), eq("/partner/bookings/" + order.getPublicId()));
    }

    @Test
    void disabledAdminSettingKeepsPartnerBookingNotice() {
        OrderEntity order = createHotelBooking(Map.of("newOrder", false));

        verify(notifications, never()).create(anyLong(), eq(RecipientRole.admin), any(), any(), any(), any());
        verify(notifications).create(eq(81L), eq(RecipientRole.partner), eq("new_order"),
            anyString(), anyString(), eq("/partner/bookings/" + order.getPublicId()));
    }

    @Test
    void repeatedTransferConfirmationNotifiesAdminOnceWithoutMarkingPaymentPaid() {
        givenActiveAdmin();
        OrderEntity order = new OrderEntity();
        order.setPublicId("hotel-order");
        order.setUserId(1L);
        order.setOrderCode("ORD-HOTEL");
        order.setCreatedAt(LocalDateTime.now());
        order.setStatus(OrderEntity.Status.pending);
        order.setPaymentStatus(OrderEntity.PaymentStatus.pending);
        when(orders.findByPublicIdForUpdate("hotel-order")).thenReturn(Optional.of(order));

        orderService.submitPayment("hotel-order");
        orderService.submitPayment("hotel-order");

        assertEquals(OrderEntity.PaymentStatus.submitted, order.getPaymentStatus());
        verify(notifications, times(1)).create(eq(91L), eq(RecipientRole.admin), eq("payment_submitted"),
            contains("ORD-HOTEL"), anyString(), eq("/admin/orders/hotel-order"));
    }

    private void givenActiveAdmin() {
        User admin = new User();
        admin.setId(91L);
        when(users.findAllByRoleAndStatus(User.Role.admin, User.Status.active)).thenReturn(List.of(admin));
    }

    private OrderEntity createHotelBooking(Map<String, Object> preferences) {
        LocalDate checkIn = LocalDate.now().plusDays(1);
        LocalDate checkOut = checkIn.plusDays(1);
        User customer = new User();
        customer.setFullName("Khách đặt phòng");
        when(users.findById(1L)).thenReturn(Optional.of(customer));

        ServiceEntity hotel = new ServiceEntity();
        hotel.setId(4L);
        hotel.setPublicId("hotel");
        hotel.setPartnerId(5L);
        hotel.setName("Khách sạn VinTravel");
        hotel.setType(ServiceEntity.ServiceType.hotel);
        hotel.setStatus(ServiceEntity.Status.active);
        hotel.setPrice(1_650_000L);
        when(services.findByPublicIdForUpdate("hotel")).thenReturn(Optional.of(hotel));

        HotelRoom room = new HotelRoom();
        room.setId(3L);
        room.setServiceId(4L);
        room.setAvailable(5);
        room.setMaxGuests(2);
        when(rooms.findByIdForUpdate(3L)).thenReturn(Optional.of(room));
        when(calendar.quote(room, checkIn, checkOut, 1)).thenReturn(1_650_000L);

        Partner partner = new Partner();
        partner.setUserId(81L);
        when(partners.findById(5L)).thenReturn(Optional.of(partner));
        when(settings.adminSection("notifications")).thenReturn(preferences);

        return orderService.create(new OrderService.CreateOrderRequest(
            "hotel", 3L, null, 2, 1, null, null, null, checkIn, checkOut,
            null, null, null, null, "qr", null, 1_650_000L));
    }
}
