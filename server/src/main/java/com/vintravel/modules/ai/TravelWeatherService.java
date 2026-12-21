package com.vintravel.modules.ai;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

final class TravelWeatherService {
    static final String BASE_URL = "https://api.open-meteo.com";
    private static final int FORECAST_DAYS = 7;
    private static final DateTimeFormatter VI_DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final List<Destination> DESTINATIONS = List.of(
        new Destination("nha trang", "Nha Trang", 12.2388, 109.1960),
        new Destination("phu quoc", "Phú Quốc", 10.2228, 103.9678),
        new Destination("ha noi", "Hà Nội", 21.0285, 105.8542),
        new Destination("da nang", "Đà Nẵng", 16.0544, 108.2022),
        new Destination("hoi an", "Hội An", 15.8801, 108.3380),
        new Destination("da lat", "Đà Lạt", 11.9404, 108.4583),
        new Destination("ha long", "Hạ Long", 20.9511, 107.0800),
        new Destination("sapa", "Sa Pa", 22.3364, 103.8438),
        new Destination("sa pa", "Sa Pa", 22.3364, 103.8438),
        new Destination("hue", "Huế", 16.4637, 107.5909),
        new Destination("ho chi minh", "TP. Hồ Chí Minh", 10.7769, 106.7009),
        new Destination("sai gon", "TP. Hồ Chí Minh", 10.7769, 106.7009)
    );

    private final RestClient client;

    TravelWeatherService(RestClient client) {
        this.client = client;
    }

    String forecast(String question, LocalDate date, LocalDate today) {
        List<Destination> mentioned = destinationsIn(question);
        if (mentioned.size() != 1) {
            return "Bạn muốn xem thời tiết ở điểm đến nào? Tôi có thể tra cứu từng thành phố, chẳng hạn Nha Trang, Phú Quốc hoặc Đà Nẵng.";
        }
        if (date.isBefore(today) || !date.isBefore(today.plusDays(FORECAST_DAYS))) {
            return "Tôi có thể tra cứu dự báo 7 ngày, từ " + VI_DATE.format(today) + " đến "
                + VI_DATE.format(today.plusDays(FORECAST_DAYS - 1)) + ". Bạn thử chọn ngày trong khoảng này nhé.";
        }
        Destination place = mentioned.getFirst();
        try {
            JsonNode result = client.get().uri(uri -> uri.path("/v1/forecast")
                .queryParam("latitude", place.latitude())
                .queryParam("longitude", place.longitude())
                .queryParam("timezone", "Asia/Ho_Chi_Minh")
                .queryParam("forecast_days", FORECAST_DAYS)
                .queryParam("current", "temperature_2m,weather_code")
                .queryParam("daily", "weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max")
                .build()).retrieve().body(JsonNode.class);
            return result == null ? unavailable(place) : formatForecast(result, place, date, today);
        } catch (RestClientException unavailable) {
            return unavailable(place);
        }
    }

    private static List<Destination> destinationsIn(String text) {
        String words = " " + text.replaceAll("[^a-z0-9]+", " ").trim() + " ";
        return DESTINATIONS.stream().filter(place -> words.contains(" " + place.alias() + " ")).toList();
    }

    private static String formatForecast(JsonNode forecast, Destination place, LocalDate date, LocalDate today) {
        JsonNode days = forecast.path("daily");
        JsonNode dates = days.path("time");
        for (int i = 0; i < dates.size(); i++) {
            if (!date.toString().equals(dates.path(i).asText())) continue;
            JsonNode low = days.path("temperature_2m_min").path(i);
            JsonNode high = days.path("temperature_2m_max").path(i);
            if (!low.isNumber() || !high.isNumber()) return unavailable(place);
            JsonNode rain = days.path("precipitation_probability_max").path(i);
            StringBuilder reply = new StringBuilder("Dự báo cho ").append(place.name()).append(" ngày ")
                .append(VI_DATE.format(date)).append(" khoảng ").append(Math.round(low.asDouble()))
                .append("–").append(Math.round(high.asDouble())).append(" °C, ")
                .append(weather(days.path("weather_code").path(i).asInt(-1))).append(".");
            if (rain.isNumber()) {
                reply.append(" Khả năng mưa cao nhất trong ngày là ").append(rain.asInt()).append("%.");
            }
            JsonNode current = forecast.path("current");
            if (date.equals(today) && current.path("time").asText().startsWith(date + "T")
                && current.path("temperature_2m").isNumber()) {
                String time = current.path("time").asText();
                if (time.length() >= 16) {
                    reply.append(" Lúc ").append(time, 11, 16).append(" theo giờ địa phương, nhiệt độ khoảng ")
                        .append(Math.round(current.path("temperature_2m").asDouble())).append(" °C.");
                }
            }
            if (rain.asInt(0) >= 60) reply.append(" Bạn nên chuẩn bị áo mưa và có lịch trình trong nhà dự phòng.");
            return reply.append(" Nguồn dự báo Open-Meteo.").toString();
        }
        return unavailable(place);
    }

    private static String unavailable(Destination place) {
        return "Hiện tôi chưa lấy được dự báo thời tiết cho " + place.name() + ". Bạn có thể thử lại sau ít phút.";
    }

    private static String weather(int code) {
        return switch (code) {
            case 0 -> "trời quang";
            case 1, 2, 3 -> "có mây";
            case 45, 48 -> "có sương mù";
            case 51, 53, 55, 56, 57 -> "có mưa phùn";
            case 61, 63, 65, 66, 67 -> "có mưa";
            case 71, 73, 75, 77, 85, 86 -> "có tuyết";
            case 80, 81, 82 -> "có mưa rào";
            case 95, 96, 99 -> "có dông";
            default -> "thông tin mây mưa đang cập nhật";
        };
    }

    private record Destination(String alias, String name, double latitude, double longitude) {}
}
