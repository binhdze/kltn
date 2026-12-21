package com.vintravel.modules.bookings;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.util.JsonHelper;
import com.vintravel.modules.catalog.ServiceEntity;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

final class TicketFare {
    private TicketFare() {}

    static boolean isTransport(ServiceEntity service) {
        return switch (service.getType()) {
            case flight, train, bus -> true;
            default -> false;
        };
    }

    static boolean appliesTo(ServiceEntity service) {
        return isTransport(service) || service.getType() == ServiceEntity.ServiceType.tour
            || service.getType() == ServiceEntity.ServiceType.activity;
    }

    static List<Option> flightOptions(ServiceEntity service) {
        if (service.getType() != ServiceEntity.ServiceType.flight) return List.of();
        long price = basePrice(service);
        String configured = normalize(service.getCabinClass());
        return switch (configured) {
            case "business" -> List.of(option("business", "Thương gia", price));
            case "premium_economy" -> List.of(option("premium_economy", "Phổ thông đặc biệt", price));
            case "first", "first_class" -> List.of(option("first", "Hạng nhất", price));
            default -> List.of(option("economy", "Phổ thông", price),
                option("business", "Thương gia", scaled(price, "1.8")));
        };
    }

    static List<Option> transportOptions(ServiceEntity service) {
        if (service.getType() == ServiceEntity.ServiceType.flight) return flightOptions(service);
        if (service.getType() != ServiceEntity.ServiceType.train) return List.of();
        long price = basePrice(service);
        List<Option> options = JsonHelper.toStringList(service.getCarriageTypesJson()).stream()
            .filter(value -> value != null && !value.isBlank() && value.length() <= 100)
            .map(String::strip).distinct()
            .map(label -> option(label, label, scaled(price, railFactor(label))))
            .toList();
        return options.isEmpty() ? List.of(option("Ghế tiêu chuẩn", "Ghế tiêu chuẩn", price)) : options;
    }

    private static String railFactor(String label) {
        String key = Normalizer.normalize(normalize(label), Normalizer.Form.NFD).replaceAll("\\p{M}", "").replace('đ', 'd');
        if (key.contains("vip") || (key.contains("giuong") && key.matches(".*_4(?:_|$).*"))) return "1.6";
        if (key.contains("giuong")) return "1.35";
        return "1";
    }

    static Quote quote(ServiceEntity service, String cabinClass, int quantity, Integer adultCount, Integer childCount) {
        int children = childCount == null ? 0 : childCount;
        int adults = adultCount == null ? quantity - children : adultCount;
        if (adults == 0 && children == 0) adults = quantity;
        if (adults < 0 || children < 0 || (long) adults + children != quantity) {
            throw ApiException.badRequest("INVALID_PASSENGERS", "Số hành khách không khớp với số vé");
        }

        List<Option> options = transportOptions(service);
        String requested = normalize(cabinClass);
        long base = basePrice(service);
        Option fare = options.isEmpty() ? new Option(null, null, base, scaled(base, isTransport(service) ? "0.75" : "0.7")) : options.stream()
            .filter(option -> requested.isBlank() || normalize(option.cabinClass()).equals(requested))
            .findFirst().orElseThrow(() -> ApiException.badRequest("INVALID_CABIN", "Hạng vé không khả dụng cho chuyến này"));
        String bookedCabin = fare.cabinClass() != null ? fare.cabinClass() : isTransport(service) ? cabinClass : null;
        if (bookedCabin != null && bookedCabin.length() > 100) {
            throw ApiException.badRequest("INVALID_CABIN", "Hạng vé không hợp lệ");
        }
        try {
            long subtotal = Math.addExact(Math.multiplyExact(fare.adultPrice(), adults),
                Math.multiplyExact(fare.childPrice(), children));
            return new Quote(bookedCabin, fare.adultPrice(), fare.childPrice(), adults, children, subtotal);
        } catch (ArithmeticException error) {
            throw amountTooLarge();
        }
    }

    private static long basePrice(ServiceEntity service) {
        if (service.getPrice() == null || service.getPrice() < 0) {
            throw ApiException.badRequest("INVALID_PRICE", "Dịch vụ chưa có giá hợp lệ");
        }
        return service.getPrice();
    }

    private static Option option(String cabin, String label, long price) {
        return new Option(cabin, label, price, scaled(price, "0.75"));
    }

    private static long scaled(long price, String factor) {
        try {
            return BigDecimal.valueOf(price).multiply(new BigDecimal(factor)).setScale(0, RoundingMode.HALF_UP).longValueExact();
        } catch (ArithmeticException error) {
            throw amountTooLarge();
        }
    }

    private static ApiException amountTooLarge() {
        return ApiException.badRequest("AMOUNT_TOO_LARGE", "Giá trị đơn hàng vượt quá giới hạn");
    }

    private static String normalize(String cabin) {
        return cabin == null ? "" : cabin.strip().toLowerCase(Locale.ROOT).replace('-', '_').replace(' ', '_');
    }

    record Option(String cabinClass, String label, long adultPrice, long childPrice) {}
    record Quote(String cabinClass, long adultPrice, long childPrice, int adults, int children, long subtotal) {}
}
