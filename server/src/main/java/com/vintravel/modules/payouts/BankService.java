package com.vintravel.modules.payouts;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * BankService — proxy sang VietQR.io để verify thông tin tài khoản ngân hàng.
 *
 * Endpoints (theo docs VietQR.io):
 *   GET https://api.vietqr.io/v2/banks          — danh sách ngân hàng (cache 24h)
 *   GET https://api.vietqr.io/v2/lookup         — verify account: ?bin=&accountNumber=
 *
 * Cấu hình trong application.yml:
 *   banks.vietqr.base-url=https://api.vietqr.io/v2
 *   banks.vietqr.timeout-ms=5000
 *
 * Nếu VietQR API lỗi (timeout, 5xx) → service trả fallback an toàn (valid=true,
 * accountHolder=null) để partner vẫn submit được — admin sẽ verify thủ công.
 */
@Slf4j
@Service
public class BankService {

    @Value("${banks.vietqr.base-url:https://api.vietqr.io/v2}")
    private String baseUrl;

    @Value("${banks.vietqr.timeout-ms:5000}")
    private int timeoutMs;

    /**
     * RestClient có timeout connect/read — tránh hang khi VietQR API không
     * accessible (server nằm sau firewall/proxy chặn outbound).
     */
    private RestClient restClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout((int) Duration.ofMillis(Math.min(timeoutMs, 3000)).toMillis());
        factory.setReadTimeout(timeoutMs);
        return RestClient.builder()
            .requestFactory(factory)
            .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
            .build();
    }

    /**
     * Trả danh sách ngân hàng hỗ trợ (dùng để populate dropdown).
     * Nếu VietQR API fail → fallback danh sách tĩnh các NH lớn.
     */
    public List<Map<String, Object>> supportedBanks() {
        try {
            ResponseEntity<Map> res = restClient().get()
                .uri(baseUrl + "/banks")
                .retrieve()
                .toEntity(Map.class);
            Object data = res.getBody() != null ? res.getBody().get("data") : null;
            if (data instanceof List<?> list) {
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> banks = (List<Map<String, Object>>) list;
                log.info("[Bank] loaded {} banks from VietQR", banks.size());
                return banks;
            }
            log.warn("[Bank] VietQR /banks unexpected payload, fallback static");
        } catch (Exception ex) {
            log.warn("[Bank] VietQR /banks failed ({}), fallback static", ex.getMessage());
        }
        return fallbackBanks();
    }

    /**
     * Verify tài khoản ngân hàng với bin + accountNumber.
     *
     * @return VerifyResult { valid, accountHolder, message }
     *         - valid=true nếu VietQR trả 200 + code=00
     *         - valid=false nếu VietQR trả account không match
     *         - valid=true + accountHolder=null nếu VietQR fail (fallback để
     *           partner vẫn submit được, admin verify thủ công ở dashboard)
     */
    public VerifyResult verify(String bin, String accountNumber) {
        if (bin == null || bin.isBlank() || accountNumber == null || accountNumber.isBlank()) {
            return VerifyResult.error("Thiếu bin hoặc số tài khoản");
        }
        try {
            ResponseEntity<Map> res = restClient().get()
                .uri(uriBuilder -> uriBuilder
                    .path(baseUrl + "/lookup")
                    .queryParam("bin", bin)
                    .queryParam("accountNumber", accountNumber)
                    .build())
                .retrieve()
                .toEntity(Map.class);

            Map<?, ?> body = res.getBody();
            if (body == null) return VerifyResult.fallback();

            Object code = body.get("code");
            Object dataObj = body.get("data");
            String accountHolder = null;
            if (dataObj instanceof Map<?, ?> data) {
                Object holder = data.get("accountName");
                if (holder != null) accountHolder = holder.toString();
            }

            if ("00".equals(String.valueOf(code)) && accountHolder != null) {
                return VerifyResult.ok(accountHolder);
            }
            return VerifyResult.error("Số tài khoản không hợp lệ hoặc không tồn tại");
        } catch (Exception ex) {
            log.warn("[Bank] verify failed bin={} acc={}: {}", bin, accountNumber, ex.getMessage());
            return VerifyResult.fallback();
        }
    }

    /**
     * Fallback danh sách tĩnh — các ngân hàng lớn tại VN.
     * bin = Bank Identification Number (6 số đầu của số tài khoản).
     */
    private List<Map<String, Object>> fallbackBanks() {
        return List.of(
            bank("970436", "Vietcombank", "VCB", "Ngoại thương Việt Nam"),
            bank("970407", "Techcombank", "TCB", "Kỹ thương Việt Nam"),
            bank("970422", "MB Bank", "MB", "Quân đội"),
            bank("970415", "VietinBank", "CTG", "Công thương Việt Nam"),
            bank("970416", "ACB", "ACB", "Á Châu"),
            bank("970418", "BIDV", "BIDV", "Đầu tư và Phát triển Việt Nam"),
            bank("970423", "TPBank", "TPB", "Tiên Phong"),
            bank("970432", "VPBank", "VPB", "Việt Nam Thịnh Vượng"),
            bank("970403", "Sacombank", "STB", "Sài Gòn Thương Tín"),
            bank("970437", "HDBank", "HDB", "Phát triển Nhà TP.HCM"),
            bank("970443", "SHB", "SHB", "Sài Gòn - Hà Nội"),
            bank("970441", "VIB", "VIB", "Quốc tế Việt Nam"),
            bank("970448", "OCB", "OCB", "Phương Đông"),
            bank("970426", "MSB", "MSB", "Hàng Hải Việt Nam"),
            bank("970449", "LPB", "LPB", "Bưu điện Liên Việt"),
            bank("970400", "Sacombank-Pay", "SBP", "Sài Gòn Thương Tín (Pay)"),
            bank("970424", "SHINHAN BANK VIETNAM", "SHBVN", "Shinhan Việt Nam"),
            bank("970425", "ABBANK", "ABB", "An Bình"),
            bank("970427", "VietABank", "VAB", "Việt Á"),
            bank("970429", "SCB", "SCB", "Sài Gòn"),
            bank("970430", "PGBank", "PGB", "Xăng dầu Petrolimex"),
            bank("970431", "Eximbank", "EIB", "Xuất nhập khẩu Việt Nam"),
            bank("970433", "VietBank", "VB", "Việt Nam Thương Tín"),
            bank("970438", "BaoVietBank", "BVB", "Bảo Việt"),
            bank("970440", "SeABank", "SEB", "Đông Nam Á"),
            bank("970442", "Hong Leong Bank Vietnam", "HLBVN", "Hong Leong Việt Nam"),
            bank("970454", "VietCapitalBank", "VCCB", "Bản Việt"),
            bank("970456", "NCB", "NCB", "Quốc Dân"),
            bank("970457", "VietCredit", "VFC", "Tài chính Việt Credit"),
            bank("970458", "Public Bank Vietnam", "PBVN", "Public Bank Việt Nam")
        );
    }

    private Map<String, Object> bank(String bin, String name, String code, String shortName) {
        return Map.of(
            "bin", bin,
            "name", name,
            "code", code,
            "shortName", shortName
        );
    }

    public record VerifyResult(boolean valid, String accountHolder, String message) {
        public static VerifyResult ok(String holder) {
            return new VerifyResult(true, holder, "Xác minh thành công");
        }
        public static VerifyResult error(String msg) {
            return new VerifyResult(false, null, msg);
        }
        public static VerifyResult fallback() {
            return new VerifyResult(true, null,
                "Không thể xác minh tự động — admin sẽ kiểm tra thủ công");
        }
    }
}
