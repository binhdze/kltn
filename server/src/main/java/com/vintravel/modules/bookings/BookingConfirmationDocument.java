package com.vintravel.modules.bookings;

import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.partners.Partner;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.springframework.web.util.HtmlUtils;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.text.NumberFormat;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

final class BookingConfirmationDocument {
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/uuuu");
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");
    private static final Locale VIETNAMESE = Locale.forLanguageTag("vi-VN");
    private static final String TITLE = "Phiếu đặt chỗ và check-in";

    private BookingConfirmationDocument() {}

    static Content render(OrderEntity order, ServiceEntity service, Partner partner, String code) throws IOException {
        List<Detail> details = details(order, service, partner);
        byte[] qr = code == null ? null : OrderCheckInService.qrPng(code);
        String guide = instructions(order, code);
        String header = "Đặt chỗ " + order.getOrderCode() + " đã được xác nhận";
        StringBuilder plain = new StringBuilder(header).append("\n\n").append(guide).append("\n");
        if (code != null) plain.append(code).append("\n");
        StringBuilder html = new StringBuilder("""
            <div style="max-width:620px;margin:auto;font-family:Arial,sans-serif;color:#152746">
            <div style="background:#123776;color:white;padding:22px;border-radius:12px">
            <p style="margin:0 0 8px">VinTravel</p><h1 style="font-size:23px;margin:0">
            """).append(escape(header)).append("</h1></div>")
            .append("<p>").append(escape(guide)).append("</p>");
        if (qr != null) {
            html.append("<img width=\"164\" height=\"164\" src=\"cid:vintravel-checkin\" alt=\"Mã QR check-in VinTravel\"><p><strong>")
                .append(escape(code)).append("</strong></p>");
        }
        html.append("<table cellpadding=\"8\" style=\"width:100%;border-collapse:collapse\">");
        for (Detail detail : details) {
            plain.append(detail.label()).append(" - ").append(detail.value()).append("\n");
            html.append("<tr><th scope=\"row\" style=\"text-align:left;vertical-align:top;border-bottom:1px solid #e3ecf7\">")
                .append(escape(detail.label())).append("</th><td style=\"border-bottom:1px solid #e3ecf7\">")
                .append(escape(detail.value())).append("</td></tr>");
        }
        html.append("</table><p>Phiếu PDF được đính kèm để lưu hoặc in khi đi.</p></div>");
        return new Content(header, plain.toString(), html.toString(), qr, pdf(order.getOrderCode(), guide, code, qr, details));
    }

    static byte[] renderPdf(OrderEntity order, ServiceEntity service, Partner partner, String code) throws IOException {
        byte[] qr = code == null ? null : OrderCheckInService.qrPng(code);
        return pdf(order.getOrderCode(), instructions(order, code), code, qr, details(order, service, partner));
    }

    private static List<Detail> details(OrderEntity order, ServiceEntity service, Partner partner) {
        List<Detail> rows = new ArrayList<>();
        add(rows, "Mã đặt chỗ", order.getOrderCode());
        add(rows, "Dịch vụ", order.getServiceName());
        add(rows, "Khách đặt", order.getGuestName());
        add(rows, "Đối tác", partner == null ? null : partner.getCompanyName());
        add(rows, "Số khách", Objects.toString(order.getGuestsCount(), ""));
        add(rows, "Hạng vé / loại chỗ", cabinLabel(order.getCabinClass()));
        add(rows, "Loại phòng", order.getRoomTypeName());
        if (order.getCheckIn() != null && order.getCheckOut() != null) {
            add(rows, "Nhận / trả phòng", date(order.getCheckIn()) + " - " + date(order.getCheckOut()));
            add(rows, "Số phòng", Objects.toString(order.getQuantity(), ""));
        } else {
            add(rows, "Ngày sử dụng", date(order.getServiceDate()));
        }
        if (service != null) {
            add(rows, "Địa điểm", service.getLocation());
            add(rows, "Khởi hành", point(service.getOriginStation(), service.getOriginCity(), service.getDepartureTime()));
            add(rows, "Đến dự kiến", point(service.getDestinationStation(), service.getDestinationCity(), service.getArrivalTime()));
            add(rows, "Hướng dẫn đón khách", service.getPickupInfo());
        }
        add(rows, "Trạng thái đơn", switch (order.getStatus() == null ? OrderEntity.Status.pending : order.getStatus()) {
            case pending -> "Chờ xác nhận";
            case confirmed -> "Đã xác nhận";
            case upcoming -> "Sắp sử dụng";
            case completion_requested -> "Chờ xác nhận hoàn thành";
            case completed -> "Đã hoàn thành";
            case cancelled -> "Đã hủy";
        });
        add(rows, "Thanh toán", switch (order.getPaymentStatus() == null ? OrderEntity.PaymentStatus.pending : order.getPaymentStatus()) {
            case pending -> "Chờ thanh toán";
            case submitted -> "Đang đối soát";
            case paid -> "Đã thanh toán";
            case refunded -> "Đã hoàn tiền";
            case failed -> "Thanh toán thất bại";
            case partial -> "Đã thanh toán một phần";
        });
        if (order.getDiscountAmount() != null && order.getDiscountAmount() > 0) add(rows, "Giảm giá", money(order.getDiscountAmount()));
        add(rows, "Tổng tiền", money(order.getTotalPrice()));
        return rows;
    }

    private static String instructions(OrderEntity order, String code) {
        if (code == null) return "Mở chi tiết đơn trên VinTravel hoặc liên hệ đối tác để kiểm tra lịch check-in.";
        LocalDate start = OrderCheckInService.windowStart(order);
        LocalDate end = OrderCheckInService.windowEnd(order).minusDays(1);
        String window = start.equals(end) ? date(start) : date(start) + " - " + date(end);
        return "Xuất trình mã cho đối tác khi đến. Mã dùng một lần, có hiệu lực " + window + "."
            + (order.getPaymentStatus() == OrderEntity.PaymentStatus.paid ? "" : " Hoàn tất thanh toán trước khi check-in.");
    }

    private static byte[] pdf(String orderCode, String guide, String code, byte[] qr, List<Detail> details) throws IOException {
        try (var document = new PDDocument(); var output = new ByteArrayOutputStream();
             var fontSource = BookingConfirmationDocument.class.getResourceAsStream("/fonts/NotoSans-Regular.ttf")) {
            if (fontSource == null) throw new IOException("Booking confirmation font missing");
            PDType0Font font = PDType0Font.load(document, fontSource);
            document.getDocumentInformation().setTitle(TITLE + " VinTravel");
            try (var sheet = new Sheet(document, font, orderCode)) {
                sheet.pass(guide, code, qr);
                for (Detail detail : details) sheet.row(detail);
            }
            document.save(output);
            return output.toByteArray();
        }
    }

    private static final class Sheet implements AutoCloseable {
        private static final float WIDTH = PDRectangle.A4.getWidth();
        private static final float HEIGHT = PDRectangle.A4.getHeight();
        private final PDDocument document;
        private final PDType0Font font;
        private final String orderCode;
        private PDPageContentStream page;
        private float y;

        private Sheet(PDDocument document, PDType0Font font, String orderCode) throws IOException {
            this.document = document;
            this.font = font;
            this.orderCode = orderCode;
            nextPage();
        }

        private void nextPage() throws IOException {
            if (page != null) close();
            PDPage sheet = new PDPage(PDRectangle.A4);
            document.addPage(sheet);
            page = new PDPageContentStream(document, sheet);
            fill(0, HEIGHT - 126, WIDTH, 126, 18, 55, 118);
            text("VinTravel", 40, HEIGHT - 32, 14, true);
            text(TITLE, 40, HEIGHT - 68, 25, true);
            text(orderCode, 40, HEIGHT - 98, 13, true);
            y = HEIGHT - 151;
        }

        private void pass(String guide, String code, byte[] qr) throws IOException {
            float height = qr == null ? 75 : 135;
            fill(40, y - height, WIDTH - 80, height, 238, 246, 255);
            float left = qr == null ? 53 : 190;
            if (qr != null) {
                page.drawImage(PDImageXObject.createFromByteArray(document, qr, "check-in"), 48, y - 125, 116, 116);
                text(code, left, y - 29, 12, false);
            }
            float baseline = y - (qr == null ? 24 : 52);
            for (String line : wrap(guide, WIDTH - left - 56, 11)) {
                text(line, left, baseline, 11, false);
                baseline -= 17;
            }
            y -= height + 27;
        }

        private void row(Detail detail) throws IOException {
            List<String> lines = wrap(detail.value(), WIDTH - 220, 11);
            float height = Math.max(29, 12 + lines.size() * 16f);
            if (y - height < 64) nextPage();
            text(detail.label(), 40, y - 12, 10, false);
            float baseline = y - 12;
            for (String line : lines) {
                text(line, 176, baseline, 11, false);
                baseline -= 16;
            }
            fill(40, y - height + 2, WIDTH - 80, 0.65f, 222, 232, 246);
            y -= height;
        }

        private void fill(float x, float y, float width, float height, int red, int green, int blue) throws IOException {
            page.setNonStrokingColor(red / 255f, green / 255f, blue / 255f);
            page.addRect(x, y, width, height);
            page.fill();
        }

        private void text(String value, float x, float y, int size, boolean white) throws IOException {
            if (white) page.setNonStrokingColor(1f, 1f, 1f);
            else page.setNonStrokingColor(21 / 255f, 39 / 255f, 70 / 255f);
            page.beginText();
            page.setFont(font, size);
            page.newLineAtOffset(x, y);
            page.showText(printable(value));
            page.endText();
        }

        private List<String> wrap(String value, float width, int size) throws IOException {
            List<String> lines = new ArrayList<>();
            String line = "";
            for (String token : printable(value).split(" ")) {
                String next = line.isEmpty() ? token : line + " " + token;
                if (font.getStringWidth(next) * size / 1000 <= width) {
                    line = next;
                    continue;
                }
                if (!line.isEmpty()) lines.add(line);
                line = "";
                for (int index = 0; index < token.length(); index++) {
                    String part = line + token.charAt(index);
                    if (font.getStringWidth(part) * size / 1000 > width) {
                        lines.add(line);
                        line = "";
                    }
                    line += token.charAt(index);
                }
            }
            lines.add(line);
            return lines;
        }

        private String printable(String value) throws IOException {
            StringBuilder safe = new StringBuilder();
            for (int codePoint : value.codePoints().toArray()) {
                String character = new String(Character.toChars(codePoint));
                try {
                    font.getStringWidth(character);
                    safe.append(character);
                } catch (IllegalArgumentException unsupported) {
                    safe.append('?');
                }
            }
            return safe.toString();
        }

        @Override
        public void close() throws IOException {
            text("VinTravel   •   " + document.getNumberOfPages(), 40, 30, 9, false);
            page.close();
        }
    }

    private static String point(String station, String city, LocalTime time) {
        String place = station != null && !station.isBlank() ? station : Objects.toString(city, "");
        return (time == null ? place : (time.format(TIME) + " " + place)).strip();
    }

    private static String date(LocalDate date) { return date == null ? null : date.format(DATE); }

    private static String money(Long price) {
        return price == null ? null : NumberFormat.getIntegerInstance(VIETNAMESE).format(price) + " đ";
    }

    private static String cabinLabel(String cabin) {
        if (cabin == null) return null;
        return switch (cabin) {
            case "economy" -> "Phổ thông";
            case "business" -> "Thương gia";
            case "premium_economy" -> "Phổ thông đặc biệt";
            case "first" -> "Hạng nhất";
            default -> cabin;
        };
    }

    private static void add(List<Detail> rows, String label, String value) {
        if (value == null || value.isBlank()) return;
        String clean = Normalizer.normalize(value, Normalizer.Form.NFC).replaceAll("[\\p{Cntrl}\\p{Z}]+", " ").strip();
        if (!clean.isBlank()) rows.add(new Detail(label, clean.substring(0, clean.offsetByCodePoints(0, Math.min(800, clean.codePointCount(0, clean.length()))))));
    }

    private static String escape(String value) { return HtmlUtils.htmlEscape(value, "UTF-8"); }

    private record Detail(String label, String value) {}
    record Content(String subject, String plain, String html, byte[] qr, byte[] pdf) {}
}
