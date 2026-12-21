package com.vintravel.modules.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AiTravelServiceTest {
    @Test
    void returnsCatalogFallbackWhenProviderKeyIsMissing() {
        ServiceRepository repository = mock(ServiceRepository.class);
        ServiceEntity hotel = new ServiceEntity();
        hotel.setPublicId("service-uuid");
        hotel.setName("Khách sạn biển Nha Trang");
        hotel.setLocation("Nha Trang, Khánh Hòa");
        hotel.setType(ServiceEntity.ServiceType.hotel);
        hotel.setStatus(ServiceEntity.Status.active);
        hotel.setPrice(2_000_000L);
        hotel.setImagesJson("[\"https://example.com/hotel.jpg\"]");
        when(repository.findAllByStatus(eq(ServiceEntity.Status.active), any(Pageable.class)))
            .thenReturn(new PageImpl<>(List.of(hotel)));

        AiTravelService service = new AiTravelService(
            repository, new ObjectMapper(), "", "https://generativelanguage.googleapis.com/v1beta",
            "gemini-3.5-flash-lite", "gemini-3.5-flash", false
        );

        Map<String, Object> result = service.chat("Tìm khách sạn Nha Trang", List.of());

        assertThat(result.get("aiEnabled")).isEqualTo(false);
        assertThat(result.get("fallbackReason")).isEqualTo("AI_PROVIDER_NOT_CONFIGURED");
        assertThat((List<?>) result.get("recommendations")).hasSize(1);
    }

    @Test
    void keepsSelectedHotelAcrossTurnsAndBuildsFutureDraft() {
        String id = "85d51446-e1e3-431f-a5ef-24d8e1129c87";
        AiTravelService service = fallbackService(hotel(id));
        LocalDate checkIn = LocalDate.now().plusDays(14);
        LocalDate checkOut = checkIn.plusDays(2);
        DateTimeFormatter vi = DateTimeFormatter.ofPattern("dd/MM/yyyy");
        String selection = "[CHỌN_DỊCH_VỤ:" + id + "] Tôi chọn Vinpearl Beachfront Nha Trang";

        Map<String, Object> result = service.chat(
            "Từ " + vi.format(checkIn) + " đến " + vi.format(checkOut) + " cho 2 người",
            List.of(Map.of("role", "user", "content", selection))
        );

        assertThat(result.get("bookingDraft")).isInstanceOf(Map.class);
        Map<?, ?> draft = (Map<?, ?>) result.get("bookingDraft");
        assertThat(draft.get("servicePublicId")).isEqualTo(id);
        assertThat(draft.get("checkIn")).isEqualTo(checkIn.toString());
        assertThat(draft.get("checkOut")).isEqualTo(checkOut.toString());
        assertThat(draft.get("guests")).isEqualTo(2);
    }

    @Test
    void rejectsPastHotelDates() {
        String id = "85d51446-e1e3-431f-a5ef-24d8e1129c87";
        AiTravelService service = fallbackService(hotel(id));
        String selection = "[CHỌN_DỊCH_VỤ:" + id + "] Tôi chọn Vinpearl Beachfront Nha Trang";
        LocalDate checkIn = LocalDate.now().minusDays(3);
        LocalDate checkOut = LocalDate.now().minusDays(1);

        Map<String, Object> result = service.chat(
            checkIn + " đến " + checkOut + " cho 2 người",
            List.of(Map.of("role", "user", "content", selection))
        );

        assertThat(result.get("bookingDraft")).isNull();
        assertThat(String.valueOf(result.get("text"))).contains("đã qua");
    }

    @Test
    void filtersFallbackHotelsByDestinationAndBudget() {
        ServiceEntity nhaTrang = hotel("85d51446-e1e3-431f-a5ef-24d8e1129c87");
        ServiceEntity phuQuoc = hotel("12ffcc4b-fe7b-4c48-95e4-4fe4a6ebed3e");
        phuQuoc.setLocation("Phú Quốc, Kiên Giang");
        phuQuoc.setName("Vinpearl Phú Quốc");
        phuQuoc.setPrice(900_000L);
        AiTravelService service = fallbackService(nhaTrang, phuQuoc);

        assertThat((List<?>) service.chat("Tìm khách sạn Nha Trang dưới 1.000.000đ", List.of()).get("recommendations")).isEmpty();
        assertThat((List<?>) service.chat("Tìm khách sạn ở Reykjavik", List.of()).get("recommendations")).isEmpty();
        assertThat((List<?>) service.chat("Thời tiết ở Reykjavik thế nào?", List.of()).get("recommendations")).isEmpty();
        Map<String, Object> matching = service.chat("Khách sạn Nha Trang dưới 3 triệu", List.of());
        assertThat((List<?>) matching.get("recommendations")).hasSize(1);
        assertThat(matching.get("bookingDraft")).isNull();
    }

    @Test
    void usesLatestSelectionAndReplacesPastDates() {
        String firstId = "85d51446-e1e3-431f-a5ef-24d8e1129c87";
        String secondId = "12ffcc4b-fe7b-4c48-95e4-4fe4a6ebed3e";
        AiTravelService service = fallbackService(hotel(firstId), hotel(secondId));
        LocalDate start = LocalDate.now().plusDays(10);
        Map<String, Object> result = service.chat(start + " đến " + start.plusDays(2) + " cho 1 người",
            List.of(Map.of("role", "user", "content", "[CHỌN_DỊCH_VỤ:" + firstId + "]"),
                Map.of("role", "user", "content", "22/11/2024 đến 24/11/2024 cho 2 người"),
                Map.of("role", "user", "content", "[CHỌN_DỊCH_VỤ:" + secondId + "]")));

        Map<?, ?> draft = (Map<?, ?>) result.get("bookingDraft");
        assertThat(draft.get("servicePublicId")).isEqualTo(secondId);
        assertThat(draft.get("checkIn")).isEqualTo(start.toString());
        assertThat(draft.get("guests")).isEqualTo(1);
        assertThat(draft.get("needsConfirmation")).isEqualTo(true);
    }

    private AiTravelService fallbackService(ServiceEntity... hotels) {
        ServiceRepository repository = mock(ServiceRepository.class);
        when(repository.findAllByStatus(eq(ServiceEntity.Status.active), any(Pageable.class)))
            .thenReturn(new PageImpl<>(List.of(hotels)));
        return new AiTravelService(
            repository, new ObjectMapper(), "", "https://generativelanguage.googleapis.com/v1beta",
            "gemini-3.5-flash-lite", "gemini-3.5-flash", false
        );
    }

    private ServiceEntity hotel(String id) {
        ServiceEntity hotel = new ServiceEntity();
        hotel.setPublicId(id);
        hotel.setName("Vinpearl Beachfront Nha Trang");
        hotel.setLocation("Nha Trang, Khánh Hòa");
        hotel.setType(ServiceEntity.ServiceType.hotel);
        hotel.setStatus(ServiceEntity.Status.active);
        hotel.setPrice(1_650_000L);
        hotel.setImagesJson("[\"https://example.com/hotel.jpg\"]");
        return hotel;
    }
}
