package com.vintravel.modules.ai;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.queryParam;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class TravelWeatherServiceTest {
    private final LocalDate today = LocalDate.of(2026, 12, 14);
    private final RestClient.Builder builder = RestClient.builder().baseUrl(TravelWeatherService.BASE_URL);
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final TravelWeatherService service = new TravelWeatherService(builder.build());

    @Test
    void usesTheRequestedLocationDateAndLiveWeatherFields() {
        server.expect(queryParam("latitude", "12.2388")).andExpect(queryParam("timezone", "Asia/Ho_Chi_Minh"))
            .andRespond(withSuccess("""
                {"current":{"time":"2026-12-14T19:30","temperature_2m":25.9},
                 "daily":{"time":["2026-12-14","2026-12-15"],"weather_code":[80,3],
                          "temperature_2m_min":[24.7,22.5],"temperature_2m_max":[28.9,30.1],
                          "precipitation_probability_max":[95,14]}}
                """, MediaType.APPLICATION_JSON));

        String result = service.forecast("thoi tiet nha trang hom nay", today, today);

        assertThat(result).contains("Nha Trang ngày 14/12/2026", "25–29 °C", "95%", "19:30", "Open-Meteo");
        server.verify();
    }

    @Test
    void asksForASupportedLocationAndAvoidsDatesOutsideTheForecast() {
        assertThat(service.forecast("thoi tiet tokyo", today, today)).contains("ở điểm đến nào");
        assertThat(service.forecast("thoi tiet nha trang", today.plusDays(7), today))
            .contains("7 ngày", "20/12/2026");
        server.verify();
    }
}
