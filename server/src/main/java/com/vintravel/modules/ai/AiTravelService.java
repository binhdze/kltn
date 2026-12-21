package com.vintravel.modules.ai;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.http.HttpClient;
import java.security.KeyStore;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;
import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManagerFactory;

@Service
@Slf4j
public class AiTravelService {
    private static final ZoneId BOOKING_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Pattern SELECTION = Pattern.compile("\\[CHỌN_DỊCH_VỤ:([0-9a-f-]{36})]", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern BUDGET = Pattern.compile("\\b(duoi|toi da|khong qua|ngan sach(?: khoang)?|tam)\\s*:?\\s*(\\d+(?:[.,]\\d+)*)(?:\\s*(trieu|tr|nghin|ngan|k|dong|vnd|d))?\\b");
    private static final Pattern EXPLICIT_LOCATION = Pattern.compile("\\b(?:o|tai|den)\\s+([a-z][a-z .-]*?)(?=\\s+(?:voi|cho|duoi|toi da|ngan sach|ngay|tu|gan|gia|tam)\\b|[?,!]|\\d|$)");
    private static final String SYSTEM_PROMPT = """
        Bạn là VinTravel AI, trợ lý du lịch tiếng Việt thân thiện, chính xác và thực tế.
        Bạn có thể trả lời kiến thức du lịch bên ngoài ứng dụng và dùng danh mục VinTravel được cung cấp.
        Không bịa giá, tình trạng phòng, mã dịch vụ hay chính sách. Giá và dịch vụ VinTravel chỉ lấy từ CATALOG.
        Khi người dùng mới nêu nhu cầu khách sạn chung, hãy giới thiệu 2-5 khách sạn phù hợp bằng recommendationIds và KHÔNG tạo bookingDraft.
        Nếu có nhiều khách sạn phù hợp, bắt buộc người dùng chọn rõ một khách sạn trước. Chỉ tạo bookingDraft sau khi người dùng đã chọn đích danh dịch vụ.
        Sau khi chọn dịch vụ, thu thập đủ ngày hợp lệ trong tương lai và số khách rồi mới tạo bookingDraft; KHÔNG nói đã đặt thành công.
        Không bao giờ tạo bookingDraft với ngày trong quá khứ. Nếu người dùng nhập ngày cũ, hãy nhắc ngày hiện tại và yêu cầu chọn ngày mới.
        Mọi bookingDraft phải needsConfirmation=true. Người dùng phải bấm xác nhận ở giao diện; AI không được tự thanh toán.
        Nếu thiếu thông tin thì hỏi ngắn gọn đúng phần còn thiếu.
        Tôn trọng điểm đến, loại dịch vụ và giới hạn ngân sách. Nếu không có lựa chọn đáp ứng, nói rõ.
        Chỉ gợi ý dịch vụ nếu người dùng yêu cầu tìm, đặt hoặc lập lịch trình. Không gợi ý dịch vụ cho câu hỏi riêng về thời tiết hoặc giới thiệu bản thân.
        Với thông tin thời sự như thời tiết, visa, giờ mở cửa hoặc quy định mới, dùng web search nếu có và nói người dùng kiểm tra nguồn chính thức.
        Trả lời DUY NHẤT một JSON hợp lệ theo dạng:
        {"reply":"...","recommendationIds":["uuid"],"bookingDraft":{"servicePublicId":"uuid","checkIn":"YYYY-MM-DD hoặc null","checkOut":"YYYY-MM-DD hoặc null","serviceDate":"YYYY-MM-DD hoặc null","guests":1,"needsConfirmation":true},"suggestions":["..."]}
        bookingDraft có thể là null. recommendationIds tối đa 5 và chỉ được dùng UUID có trong CATALOG.
        """;

    private final ServiceRepository serviceRepository;
    private final ObjectMapper objectMapper;
    private final RestClient gemini;
    private final TravelWeatherService travelWeather;
    private final String apiKey;
    private final String model;
    private final String fallbackModel;
    private final boolean webSearchEnabled;

    public AiTravelService(
        ServiceRepository serviceRepository,
        ObjectMapper objectMapper,
        @Value("${ai.gemini.api-key:}") String apiKey,
        @Value("${ai.gemini.base-url:https://generativelanguage.googleapis.com/v1beta}") String baseUrl,
        @Value("${ai.gemini.model:gemini-3.5-flash-lite}") String model,
        @Value("${ai.gemini.fallback-model:gemini-3.5-flash}") String fallbackModel,
        @Value("${ai.gemini.web-search-enabled:false}") boolean webSearchEnabled
    ) {
        this.serviceRepository = serviceRepository;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
        this.fallbackModel = fallbackModel == null ? "" : fallbackModel.trim();
        this.webSearchEnabled = webSearchEnabled;
        // Dùng JDK HttpClient thay vì Apache client được kéo gián tiếp bởi Cloudinary/AWS.
        // Trên một số máy Windows, Apache client thử nhiều địa chỉ IPv6 rồi timeout dù HTTPS vẫn hoạt động.
        HttpClient.Builder httpClientBuilder = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(8))
            .followRedirects(HttpClient.Redirect.NORMAL);
        SSLContext sslContext = operatingSystemSslContext();
        if (sslContext != null) httpClientBuilder.sslContext(sslContext);
        HttpClient httpClient = httpClientBuilder.build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(25));
        this.gemini = RestClient.builder().baseUrl(baseUrl).requestFactory(requestFactory).build();
        JdkClientHttpRequestFactory weatherFactory = new JdkClientHttpRequestFactory(httpClient);
        weatherFactory.setReadTimeout(Duration.ofSeconds(6));
        this.travelWeather = new TravelWeatherService(RestClient.builder()
            .baseUrl(TravelWeatherService.BASE_URL).requestFactory(weatherFactory).build());
    }

    /**
     * Trên Windows, PowerShell/trình duyệt dùng Windows Root Store trong khi JDK dùng cacerts riêng.
     * Dùng trust store của hệ điều hành giúp hỗ trợ proxy/antivirus doanh nghiệp mà vẫn xác minh TLS;
     * tuyệt đối không cài TrustAll hoặc tắt hostname verification.
     */
    private SSLContext operatingSystemSslContext() {
        if (!System.getProperty("os.name", "").toLowerCase(Locale.ROOT).contains("windows")) return null;
        try {
            KeyStore windowsRoots = KeyStore.getInstance("Windows-ROOT");
            windowsRoots.load(null, null);
            TrustManagerFactory trustManagers = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
            trustManagers.init(windowsRoots);
            SSLContext context = SSLContext.getInstance("TLS");
            context.init(null, trustManagers.getTrustManagers(), null);
            return context;
        } catch (Exception error) {
            log.warn("Cannot initialize Windows TLS trust store: {}", error.getMessage());
            return null;
        }
    }

    public Map<String, Object> chat(String message, List<Map<String, String>> history) {
        String normalized = normalize(message);
        if (isWeatherQuestion(normalized)) {
            LocalDate today = today();
            LocalDate date = extractDates(message).stream().findFirst()
                .orElseGet(() -> normalized.contains("ngay kia") ? today.plusDays(2) : today);
            return enrich(Map.of("reply", travelWeather.forecast(normalized, date, today)),
                List.of(), !apiKey.isBlank(), null, message, history);
        }

        List<ServiceEntity> catalog = serviceRepository
            .findAllByStatus(ServiceEntity.Status.active,
                PageRequest.of(0, 100, Sort.by(Sort.Direction.DESC, "featured", "createdAt")))
            .getContent();

        boolean catalogRequest = requestedServiceType(message) != null;
        List<String> userTurns = recentUserTurns(message, history);
        String selectedId = latestSelection(userTurns);
        boolean bookingFollowUp = selectedId != null && isBookingFollowUp(message);
        if (bookingFollowUp || (catalogRequest && extractDates(message).stream().anyMatch(date -> date.isBefore(today())))) {
            return localFallback(message, history, catalog, apiKey.isBlank() ? "AI_PROVIDER_NOT_CONFIGURED" : null);
        }
        if (apiKey.isBlank()) {
            return localFallback(message, history, catalog, "AI_PROVIDER_NOT_CONFIGURED");
        }

        try {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("system_instruction", SYSTEM_PROMPT);
            body.put("input", buildInput(message, history, catalog));
            body.put("response_format", responseFormat());
            if (webSearchEnabled) body.put("tools", List.of(Map.of("type", "google_search")));

            JsonNode response = requestGemini(body);

            String output = extractOutputText(response);
            Map<String, Object> parsed = parseModelJson(output);
            return enrich(parsed, catalog, true, null, message, history);
        } catch (Exception error) {
            String failureReason = providerFailureReason(error);
            log.warn("Gemini travel assistant failed ({}): {}", failureReason, error.getMessage());
            return localFallback(message, history, catalog, failureReason);
        }
    }

    /**
     * Free Tier đôi lúc trả 502/503/504 khi nhu cầu tăng cao. Thử lại ngắn hai lần,
     * sau đó chuyển sang model Free Tier dự phòng trước khi dùng bộ gợi ý nội bộ.
     */
    private JsonNode requestGemini(Map<String, Object> body) throws InterruptedException {
        for (int attempt = 1; attempt <= 3; attempt++) {
            String selectedModel = attempt == 3 && !fallbackModel.isBlank() ? fallbackModel : model;
            body.put("model", selectedModel);
            try {
                return gemini.post()
                    .uri("/interactions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("x-goog-api-key", apiKey)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
            } catch (RestClientResponseException error) {
                int status = error.getStatusCode().value();
                boolean transientFailure = status == 502 || status == 503 || status == 504;
                if (!transientFailure || attempt == 3) throw error;
                log.info("Gemini model {} temporarily unavailable; retry {}/3", selectedModel, attempt + 1);
                Thread.sleep(attempt * 750L);
            }
        }
        throw new IllegalStateException("Gemini retry loop completed without a response");
    }

    private String buildInput(String message, List<Map<String, String>> history,
                              List<ServiceEntity> catalog) throws Exception {
        StringBuilder input = new StringBuilder();
        if (history != null) {
            history.stream().skip(Math.max(0, history.size() - 10L)).forEach(item -> {
                String role = "assistant".equals(item.get("role")) ? "Trợ lý" : "Người dùng";
                String content = item.getOrDefault("content", "");
                if (!content.isBlank()) input.append(role).append(": ").append(content).append('\n');
            });
        }
        input.append("Ngày hiện tại của hệ thống: ").append(today()).append(". Mọi ngày đặt phải từ hôm nay trở đi.\n")
            .append("Người dùng: ").append(message)
            .append("\n\nCATALOG VINTRAVEL (nguồn dữ liệu duy nhất cho giá và dịch vụ):\n")
            .append(compactCatalog(catalog));
        return input.toString();
    }

    private Map<String, Object> responseFormat() {
        Map<String, Object> nullableString = Map.of("type", List.of("string", "null"));
        Map<String, Object> bookingDraft = new LinkedHashMap<>();
        bookingDraft.put("type", List.of("object", "null"));
        bookingDraft.put("properties", Map.of(
            "servicePublicId", nullableString,
            "checkIn", nullableString,
            "checkOut", nullableString,
            "serviceDate", nullableString,
            "guests", Map.of("type", "integer", "minimum", 1, "maximum", 20),
            "needsConfirmation", Map.of("type", "boolean")
        ));
        bookingDraft.put("required", List.of("servicePublicId", "checkIn", "checkOut", "serviceDate", "guests", "needsConfirmation"));
        bookingDraft.put("additionalProperties", false);

        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", Map.of(
            "reply", Map.of("type", "string"),
            "recommendationIds", Map.of("type", "array", "items", Map.of("type", "string"), "maxItems", 5),
            "bookingDraft", bookingDraft,
            "suggestions", Map.of("type", "array", "items", Map.of("type", "string"), "maxItems", 4)
        ));
        schema.put("required", List.of("reply", "recommendationIds", "bookingDraft", "suggestions"));
        schema.put("additionalProperties", false);
        return Map.of("type", "text", "mime_type", "application/json", "schema", schema);
    }

    private String providerFailureReason(Exception error) {
        if (error instanceof RestClientResponseException responseError) {
            int status = responseError.getStatusCode().value();
            String body = responseError.getResponseBodyAsString().toLowerCase(Locale.ROOT);
            if (status == 429 || body.contains("resource_exhausted") || body.contains("quota")) {
                return "AI_PROVIDER_RATE_LIMITED";
            }
            if (status == 401 || status == 403 || body.contains("api key not valid")) {
                return "AI_PROVIDER_AUTHENTICATION_FAILED";
            }
            if (status == 400 || status == 404) return "AI_PROVIDER_CONFIGURATION_ERROR";
        }
        return "AI_PROVIDER_TEMPORARILY_UNAVAILABLE";
    }

    private String compactCatalog(List<ServiceEntity> catalog) throws Exception {
        List<Map<String, Object>> rows = catalog.stream().map(item -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("publicId", item.getPublicId());
            row.put("type", item.getType() == null ? null : item.getType().name());
            row.put("name", item.getName());
            row.put("location", item.getLocation());
            row.put("price", item.getPrice());
            row.put("rating", item.getRating());
            row.put("description", trim(item.getShortDescription(), 180));
            return row;
        }).toList();
        return objectMapper.writeValueAsString(rows);
    }

    private String extractOutputText(JsonNode response) {
        if (response == null) throw new IllegalStateException("Empty AI response");
        if (response.hasNonNull("output_text")) return response.get("output_text").asText();
        for (JsonNode item : response.path("steps")) {
            if (!"model_output".equals(item.path("type").asText())) continue;
            for (JsonNode content : item.path("content")) {
                if ("text".equals(content.path("type").asText())) return content.path("text").asText();
            }
        }
        throw new IllegalStateException("AI response has no output text");
    }

    private Map<String, Object> parseModelJson(String output) throws Exception {
        String cleaned = output == null ? "" : output.trim();
        if (cleaned.startsWith("```")) cleaned = cleaned.replaceFirst("^```(?:json)?\\s*", "").replaceFirst("\\s*```$", "");
        return objectMapper.readValue(cleaned, new TypeReference<>() {});
    }

    private Map<String, Object> enrich(Map<String, Object> answer, List<ServiceEntity> catalog,
                                       boolean aiEnabled, String fallbackReason,
                                       String message, List<Map<String, String>> history) {
        Map<String, ServiceEntity> byId = new LinkedHashMap<>();
        catalog.forEach(item -> byId.put(item.getPublicId(), item));
        ServiceEntity.ServiceType requestedType = requestedServiceType(message);
        String normalized = normalize(message);
        CatalogCriteria criteria = catalogCriteria(message, catalog);
        List<Map<String, Object>> recommendations = new ArrayList<>();
        Object ids = answer.get("recommendationIds");
        if (ids instanceof List<?> list && !isWeatherQuestion(normalized)) {
            list.stream().map(String::valueOf).distinct().map(byId::get).filter(Objects::nonNull)
                .filter(item -> requestedType == null || item.getType() == requestedType)
                .filter(criteria::matches)
                .limit(5)
                .forEach(item -> recommendations.add(serviceCard(item)));
        }
        Map<String, Object> response = new LinkedHashMap<>();
        String reply = String.valueOf(answer.getOrDefault("reply", "Tôi có thể hỗ trợ bạn lên kế hoạch chuyến đi."));
        DraftValidation validatedDraft = sanitizeDraft(
            answer.get("bookingDraft"), byId, message, history);
        if (validatedDraft.draft() != null) recommendations.clear();
        if (validatedDraft.draft() == null && recommendations.isEmpty() && aiEnabled
            && requestedType != null && !isWeatherQuestion(normalized) && criteria.hasFilters()
            && (validatedDraft.reason() == DraftReason.NONE || validatedDraft.reason() == DraftReason.CHOOSE_SERVICE)
            && selectedServiceId(message) == null) {
            catalog.stream().filter(item -> item.getType() == requestedType && criteria.matches(item))
                .limit(5).map(this::serviceCard).forEach(recommendations::add);
            if (recommendations.isEmpty()) reply = noCatalogMatch();
            else if (requestedType != ServiceEntity.ServiceType.hotel) reply = "Tôi tìm thấy "
                + recommendations.size() + " lựa chọn phù hợp trong danh mục VinTravel.";
        }
        response.put("recommendations", recommendations);
        if (validatedDraft.reason() == DraftReason.CHOOSE_SERVICE) {
            if (!recommendations.isEmpty()) reply = "Bạn hãy xem giá và vị trí rồi chọn khách sạn để tiếp tục đặt phòng.";
        } else if (validatedDraft.reason() == DraftReason.INVALID_DATE) {
            reply = "Ngày bạn chọn đã qua hoặc không hợp lệ. Hôm nay là " + today()
                + ". Vui lòng cho tôi ngày nhận và trả phòng mới trong tương lai.";
        } else if (validatedDraft.reason() == DraftReason.MISSING_DATE) {
            reply = "Bạn đã chọn dịch vụ. Vui lòng cho tôi ngày nhận phòng, ngày trả phòng và số khách để kiểm tra phòng trống.";
        } else if (requestedType == ServiceEntity.ServiceType.hotel
            && validatedDraft.draft() == null && !recommendations.isEmpty() && aiEnabled) {
            reply = "Tôi tìm thấy " + recommendations.size()
                + " khách sạn phù hợp. Bạn hãy xem vị trí và giá, sau đó bấm “Chọn khách sạn này” để tiếp tục đặt phòng.";
        }
        response.put("text", reply);
        response.put("bookingDraft", validatedDraft.draft());
        response.put("suggestions", answer.getOrDefault("suggestions", List.of("Tìm khách sạn", "Lên lịch trình 3 ngày")));
        response.put("aiEnabled", aiEnabled);
        if (fallbackReason != null) response.put("fallbackReason", fallbackReason);
        return response;
    }

    private DraftValidation sanitizeDraft(Object raw, Map<String, ServiceEntity> byId,
                                          String message,
                                          List<Map<String, String>> history) {
        if (!(raw instanceof Map<?, ?> draft)) return new DraftValidation(null, DraftReason.NONE);
        String servicePublicId = String.valueOf(draft.get("servicePublicId"));
        ServiceEntity service = byId.get(servicePublicId);
        if (service == null) return new DraftValidation(null, DraftReason.NONE);

        boolean explicitlySelected = contextMentionsService(message, history, service);
        if (service.getType() == ServiceEntity.ServiceType.hotel && !explicitlySelected) {
            return new DraftValidation(null, DraftReason.CHOOSE_SERVICE);
        }

        String checkIn = nullableString(draft.get("checkIn"));
        String checkOut = nullableString(draft.get("checkOut"));
        String serviceDate = nullableString(draft.get("serviceDate"));
        if (service.getType() == ServiceEntity.ServiceType.hotel) {
            if (checkIn == null || checkOut == null) {
                return new DraftValidation(null, explicitlySelected ? DraftReason.MISSING_DATE : DraftReason.NONE);
            }
            try {
                LocalDate arrival = LocalDate.parse(checkIn);
                LocalDate departure = LocalDate.parse(checkOut);
                if (arrival.isBefore(today()) || !departure.isAfter(arrival)) {
                    return new DraftValidation(null, DraftReason.INVALID_DATE);
                }
            } catch (DateTimeParseException ignored) {
                return new DraftValidation(null, DraftReason.INVALID_DATE);
            }
        } else if (serviceDate != null) {
            try {
                if (LocalDate.parse(serviceDate).isBefore(today())) {
                    return new DraftValidation(null, DraftReason.INVALID_DATE);
                }
            } catch (DateTimeParseException ignored) {
                return new DraftValidation(null, DraftReason.INVALID_DATE);
            }
        }

        Map<String, Object> safe = new LinkedHashMap<>();
        safe.put("servicePublicId", servicePublicId);
        safe.put("serviceName", service.getName());
        safe.put("checkIn", checkIn);
        safe.put("checkOut", checkOut);
        safe.put("serviceDate", serviceDate);
        safe.put("guests", Math.max(1, Math.min(20, toInt(draft.get("guests"), 1))));
        safe.put("needsConfirmation", true);
        return new DraftValidation(safe, DraftReason.NONE);
    }

    private boolean contextMentionsService(String message, List<Map<String, String>> history,
                                           ServiceEntity service) {
        String latestSelection = latestSelection(recentUserTurns(message, history));
        if (latestSelection != null) return latestSelection.equalsIgnoreCase(service.getPublicId());
        StringBuilder context = new StringBuilder(message == null ? "" : message);
        if (history != null) {
            history.stream().skip(Math.max(0, history.size() - 6L))
                .filter(item -> "user".equals(item.get("role")))
                .forEach(item -> context.append(' ').append(item.getOrDefault("content", "")));
        }
        String normalizedContext = normalize(context.toString());
        return normalizedContext.contains(normalize(service.getPublicId()))
            || normalizedContext.contains(normalize(service.getName()))
            || normalizedContext.contains("chon dich vu " + normalize(service.getPublicId()));
    }

    private Map<String, Object> localFallback(String message, List<Map<String, String>> history,
                                              List<ServiceEntity> catalog, String reason) {
        String normalized = normalize(message);
        if (normalized.matches(".*\\b(ban la ai|tro ly la ai|xin chao|chao ban|ban lam duoc gi)\\b.*")) {
            return localReply("Tôi là trợ lý VinTravel. Tôi có thể tìm dịch vụ trong danh mục và chuẩn bị thông tin đặt chỗ để bạn kiểm tra.",
                List.of(), null, reason, message, history, catalog);
        }
        List<String> turns = recentUserTurns(message, history);
        String selectedId = isBookingFollowUp(message) ? latestSelection(turns) : null;
        ServiceEntity selected = selectedId == null ? null : catalog.stream()
            .filter(item -> selectedId.equalsIgnoreCase(item.getPublicId()))
            .findFirst().orElse(null);
        List<LocalDate> requestedDates = selected == null ? extractDates(message)
            : turns.stream().map(this::extractDates).filter(dates -> !dates.isEmpty()).findFirst().orElse(List.of());

        if (requestedDates.stream().anyMatch(date -> date.isBefore(today()))) {
            return localReply("Ngày bạn chọn đã qua. Hôm nay là " + today() + ". Vui lòng nhập ngày đặt mới.",
                List.of(), null, reason, message, history, catalog);
        }

        if (selected != null) {
            boolean hotel = selected.getType() == ServiceEntity.ServiceType.hotel;
            Integer guests = turns.stream().map(this::extractGuests).filter(Objects::nonNull).findFirst().orElse(null);
            if (requestedDates.size() < (hotel ? 2 : 1) || guests == null) {
                String dates = hotel ? "ngày nhận phòng, ngày trả phòng" : "ngày sử dụng dịch vụ";
                String missing = requestedDates.size() < (hotel ? 2 : 1)
                    ? dates + (guests == null ? " và số khách" : "") : "số khách";
                return localReply("Bạn đã chọn " + selected.getName() + ". Vui lòng cho tôi " + missing + ".",
                    List.of(), null, reason, message, history, catalog);
            }
            Map<String, Object> draft = new LinkedHashMap<>();
            draft.put("servicePublicId", selected.getPublicId());
            draft.put("checkIn", hotel ? requestedDates.get(0).toString() : null);
            draft.put("checkOut", hotel ? requestedDates.get(1).toString() : null);
            draft.put("serviceDate", hotel ? null : requestedDates.get(0).toString());
            draft.put("guests", guests);
            return localReply("Tôi đã chuẩn bị thông tin đặt " + selected.getName()
                + ". Bạn hãy kiểm tra chỗ trống và giá trước khi xác nhận.", List.of(), draft, reason, message, history, catalog);
        }

        ServiceEntity.ServiceType requestedType = requestedServiceType(message);
        CatalogCriteria criteria = catalogCriteria(message, catalog);
        if (requestedType == null && !criteria.hasDestination()) {
            return localReply("Tra cứu du lịch mở rộng đang tạm gián đoạn. Bạn có thể nhập loại dịch vụ và điểm đến để tôi tìm trong VinTravel.",
                List.of(), null, reason, message, history, catalog);
        }
        List<ServiceEntity> matches = catalog.stream()
            .filter(item -> requestedType == null || item.getType() == requestedType)
            .filter(criteria::matches).limit(5).toList();
        String reply = matches.isEmpty() ? noCatalogMatch() : "Tôi tìm thấy " + matches.size()
            + " lựa chọn trong danh mục VinTravel. Hãy chọn một dịch vụ nếu bạn muốn chuẩn bị đặt chỗ.";
        return localReply(reply, matches, null, reason, message, history, catalog);
    }

    private Map<String, Object> localReply(String reply, List<ServiceEntity> matches, Map<String, Object> draft,
                                           String reason, String message, List<Map<String, String>> history,
                                           List<ServiceEntity> catalog) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("reply", reply);
        answer.put("recommendationIds", matches.stream().map(ServiceEntity::getPublicId).toList());
        answer.put("bookingDraft", draft);
        answer.put("suggestions", List.of("Khách sạn Nha Trang", "Tour Phú Quốc 3 ngày", "Hỗ trợ đặt phòng"));
        return enrich(answer, catalog, false, reason, message, history);
    }

    private List<String> recentUserTurns(String message, List<Map<String, String>> history) {
        List<String> turns = new ArrayList<>();
        turns.add(message == null ? "" : message);
        if (history != null) {
            for (int index = history.size() - 1; index >= Math.max(0, history.size() - 10); index--) {
                Map<String, String> item = history.get(index);
                if ("user".equals(item.get("role"))) turns.add(item.getOrDefault("content", ""));
            }
        }
        return turns;
    }

    private String latestSelection(List<String> turns) {
        for (String turn : turns) {
            String id = selectedServiceId(turn);
            if (id != null) return id;
            if (requestedServiceType(turn) != null) break;
        }
        return null;
    }

    private String selectedServiceId(String message) {
        var matcher = SELECTION.matcher(message == null ? "" : message);
        return matcher.find() ? matcher.group(1).toLowerCase(Locale.ROOT) : null;
    }

    private boolean isBookingFollowUp(String message) {
        String value = normalize(message);
        if (selectedServiceId(message) != null) return true;
        if (requestedServiceType(message) != null || isWeatherQuestion(value)) return false;
        return !extractDates(message).isEmpty() || extractGuests(message) != null
            || value.matches(".*\\b(?:dat di|dat giup|doi ngay|doi so khach)\\b.*");
    }

    private ServiceEntity.ServiceType requestedServiceType(String message) {
        String value = normalize(message);
        if (value.contains("khach san") || value.contains("resort") || value.contains("dat phong")) {
            return ServiceEntity.ServiceType.hotel;
        }
        if (value.contains("may bay") || value.contains("chuyen bay")) return ServiceEntity.ServiceType.flight;
        if (value.contains("tau hoa") || value.contains("ve tau")) return ServiceEntity.ServiceType.train;
        if (value.contains("xe khach") || value.contains("xe buyt") || value.contains("ve xe")) return ServiceEntity.ServiceType.bus;
        if (value.matches(".*\\btour\\b.*")) return ServiceEntity.ServiceType.tour;
        if (value.contains("ve vui choi") || value.contains("hoat dong")) return ServiceEntity.ServiceType.activity;
        if (value.matches(".*\\bcombo\\b.*")) return ServiceEntity.ServiceType.combo;
        return null;
    }

    private CatalogCriteria catalogCriteria(String message, List<ServiceEntity> catalog) {
        String value = normalize(message);
        String destination = catalog.stream().map(ServiceEntity::getLocation).filter(Objects::nonNull)
            .flatMap(location -> Pattern.compile(",|\\s+[-–→]\\s+").splitAsStream(normalize(location)))
            .map(String::trim).filter(part -> part.length() > 2).distinct()
            .filter(part -> (" " + value.replaceAll("[^a-z0-9. ]", " ") + " ").contains(" " + part + " "))
            .max(java.util.Comparator.comparingInt(String::length)).orElse("");
        if (destination.isEmpty()) {
            var explicit = EXPLICIT_LOCATION.matcher(value);
            if (explicit.find()) destination = explicit.group(1).strip();
        }
        return new CatalogCriteria(destination, budget(value));
    }

    private Long budget(String message) {
        var match = BUDGET.matcher(message);
        if (!match.find()) return null;
        String unit = match.group(3);
        String digits = match.group(2);
        try {
            long adjustment = "duoi".equals(match.group(1)) ? 1 : 0;
            if (unit == null || List.of("dong", "vnd", "d").contains(unit)) {
                long amount = Long.parseLong(digits.replaceAll("[.,]", ""));
                return amount >= 1000 ? amount - adjustment : null;
            }
            long multiplier = "tr".equals(unit) || "trieu".equals(unit) ? 1_000_000 : 1_000;
            return new java.math.BigDecimal(digits.replace(',', '.'))
                .multiply(java.math.BigDecimal.valueOf(multiplier)).longValueExact() - adjustment;
        } catch (ArithmeticException | NumberFormatException ignored) {
            return null;
        }
    }

    private static boolean isWeatherQuestion(String message) {
        return message.matches(".*\\b(thoi tiet|du bao mua|co mua khong|nhiet do)\\b.*");
    }

    private String noCatalogMatch() {
        return "VinTravel chưa tìm thấy dịch vụ phù hợp với điểm đến và ngân sách bạn nhập. Bạn có thể đổi bộ lọc để tìm lại.";
    }

    private static LocalDate today() {
        return LocalDate.now(BOOKING_ZONE);
    }

    private List<LocalDate> extractDates(String message) {
        List<LocalDate> dates = new ArrayList<>();
        var matcher = Pattern.compile("(?<!\\d)(?:(20\\d{2})[-/](\\d{1,2})[-/](\\d{1,2})|(\\d{1,2})[/-](\\d{1,2})(?:[/-](20\\d{2}))?)(?![\\d/-])")
            .matcher(message == null ? "" : message);
        while (matcher.find()) {
            try {
                if (matcher.group(1) != null) {
                    dates.add(LocalDate.of(Integer.parseInt(matcher.group(1)),
                        Integer.parseInt(matcher.group(2)), Integer.parseInt(matcher.group(3))));
                    continue;
                }
                int day = Integer.parseInt(matcher.group(4));
                int month = Integer.parseInt(matcher.group(5));
                if (matcher.group(6) != null) {
                    dates.add(LocalDate.of(Integer.parseInt(matcher.group(6)), month, day));
                    continue;
                }
                LocalDate reference = dates.isEmpty() ? today() : dates.get(0);
                LocalDate inferred = LocalDate.of(reference.getYear(), month, day);
                dates.add(inferred.isBefore(reference) ? inferred.plusYears(1) : inferred);
            } catch (java.time.DateTimeException ignored) { }
        }
        String normalized = normalize(message);
        if (dates.isEmpty() && normalized.contains("ngay mai")) dates.add(today().plusDays(1));
        return dates;
    }

    private Integer extractGuests(String message) {
        String normalized = normalize(message);
        java.util.regex.Matcher matcher = java.util.regex.Pattern
            .compile("\\b(\\d{1,2})\\s*(?:khach|nguoi)\\b")
            .matcher(normalized);
        return matcher.find() ? Math.max(1, Math.min(20, Integer.parseInt(matcher.group(1)))) : null;
    }

    private Map<String, Object> serviceCard(ServiceEntity item) {
        Map<String, Object> card = new LinkedHashMap<>();
        card.put("id", item.getPublicId());
        card.put("name", item.getName());
        card.put("type", item.getType() == null ? "tour" : item.getType().name());
        card.put("typeLabel", item.getType() == null ? "dịch vụ" : item.getType().name());
        card.put("location", item.getLocation());
        card.put("price", item.getPrice());
        card.put("rating", item.getRating());
        card.put("image", firstImage(item.getImagesJson()));
        card.put("href", "/service/" + card.get("type") + "/" + item.getPublicId());
        return card;
    }

    private String firstImage(String imagesJson) {
        if (imagesJson == null || imagesJson.isBlank()) return null;
        try {
            JsonNode images = objectMapper.readTree(imagesJson);
            return images.isArray() && !images.isEmpty() ? images.get(0).asText() : null;
        } catch (Exception ignored) { return null; }
    }

    private String nullableString(Object value) {
        if (value == null || "null".equalsIgnoreCase(String.valueOf(value))) return null;
        return String.valueOf(value);
    }
    private static String normalize(String value) {
        return java.text.Normalizer.normalize(value == null ? "" : value, java.text.Normalizer.Form.NFD)
            .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).replace('đ', 'd').trim();
    }
    private record CatalogCriteria(String destination, Long maximumPrice) {
        boolean hasDestination() { return !destination.isBlank(); }
        boolean hasFilters() { return hasDestination() || maximumPrice != null; }
        boolean matches(ServiceEntity service) {
            return (!hasDestination() || normalize(service.getLocation()).contains(destination)
                || normalize(service.getName()).contains(destination))
                && (maximumPrice == null || (service.getPrice() != null && service.getPrice() > 0 && service.getPrice() <= maximumPrice));
        }
    }
    private enum DraftReason { NONE, CHOOSE_SERVICE, MISSING_DATE, INVALID_DATE }
    private record DraftValidation(Map<String, Object> draft, DraftReason reason) {}
    private int toInt(Object value, int fallback) { try { return Integer.parseInt(String.valueOf(value)); } catch (Exception ignored) { return fallback; } }
    private String trim(String value, int max) { return value == null ? "" : value.substring(0, Math.min(value.length(), max)); }
}
