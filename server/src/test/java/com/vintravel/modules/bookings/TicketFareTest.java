package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.config.JacksonConfig;
import com.vintravel.modules.catalog.ServiceEntity;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TicketFareTest {
    @Test
    void trainPricesConfiguredSeatsAndBerthsAndRejectsUnknownClasses() {
        ServiceEntity train = new ServiceEntity();
        train.setType(ServiceEntity.ServiceType.train);
        train.setPrice(420_000L);
        train.setCarriageTypesJson(java.util.List.of("Ngồi mềm điều hòa", "Giường nằm điều hòa", "Giường nằm VIP"));

        assertThat(TicketFare.transportOptions(train)).extracting(TicketFare.Option::adultPrice)
            .containsExactly(420_000L, 567_000L, 672_000L);
        assertThat(TicketFare.quote(train, "Giường nằm VIP", 2, 1, 1).subtotal()).isEqualTo(1_176_000L);
        assertThatThrownBy(() -> TicketFare.quote(train, "Hạng tự tạo", 1, null, null)).isInstanceOf(ApiException.class);
    }

    @Test
    void pricesBusinessAndChildrenFromTheSelectedFare() {
        ServiceEntity flight = new ServiceEntity();
        flight.setType(ServiceEntity.ServiceType.flight);
        flight.setPrice(1_490_000L);
        assertThat(TicketFare.quote(flight, "economy", 1, null, null).subtotal()).isEqualTo(1_490_000);
        TicketFare.Quote business = TicketFare.quote(flight, "business", 2, 1, 1);
        assertThat(business.adultPrice()).isEqualTo(2_682_000);
        assertThat(business.childPrice()).isEqualTo(2_011_500);
        assertThat(business.subtotal()).isEqualTo(4_693_500);

        flight.setCabinClass("business");
        assertThat(TicketFare.quote(flight, null, 1, null, null).subtotal()).isEqualTo(1_490_000);
        assertThatThrownBy(() -> TicketFare.quote(flight, "economy", 1, null, null)).isInstanceOf(ApiException.class);
    }

    @Test
    void usesTourChildFareAndRejectsInconsistentPassengerTotals() {
        ServiceEntity tour = new ServiceEntity();
        tour.setType(ServiceEntity.ServiceType.tour);
        tour.setPrice(1_000_000L);
        assertThat(TicketFare.quote(tour, null, 2, 1, 1).subtotal()).isEqualTo(1_700_000);
        assertThatThrownBy(() -> TicketFare.quote(tour, null, 2, 2, 1)).isInstanceOf(ApiException.class);
    }

    @Test
    void acceptsMobileAndWebOrderFieldsThroughTheConfiguredJsonMapper() throws Exception {
        var mapper = new JacksonConfig().objectMapper();
        var mobile = mapper.readValue("""
            {"servicePublicId":"service-id","roomId":4,"guestsCount":2,"quantity":1,
             "checkIn":"2027-01-10","checkOut":"2027-01-11","expectedTotalPrice":1650000}
            """, OrderService.CreateOrderRequest.class);
        var web = mapper.readValue("""
            {"service_public_id":"service-id","room_id":4,"guests_count":2,"quantity":1,
             "check_in":"2027-01-10","check_out":"2027-01-11","expected_total_price":1650000}
            """, OrderService.CreateOrderRequest.class);
        assertThat(mobile).isEqualTo(web);
        assertThat(web.servicePublicId()).isEqualTo("service-id");
        assertThat(web.roomId()).isEqualTo(4L);
        assertThat(web.expectedTotalPrice()).isEqualTo(1_650_000L);
    }
}
