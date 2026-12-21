package com.vintravel.common.config;

import com.vintravel.modules.catalog.ServiceEntity;
import com.vintravel.modules.catalog.ServiceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * DataFixRunner4 — tự động bổ sung transport-specific fields cho services
 * có type ∈ {flight, train, bus} khi backend khởi động.
 *
 * Vì:
 * - DB hiện tại đã có dữ liệu transport (từ seed cũ trong schema.sql)
 * - Nhưng các cột mới (flight_number, train_number, ...) có thể chưa được fill
 *   trong seed cũ → nếu để null sẽ khiến FE hiển thị trống.
 *
 * Cách xử lý: lấy phần đầu của name làm số hiệu, tạo seats_available ngẫu nhiên
 * trong khoảng hợp lý, suy ra các field phụ trợ dựa vào type.
 *
 * Idempotent: chỉ fill cho record có field tương ứng còn null.
 *
 * M10: chạy cuối cùng (Order=99) để tránh race-condition với DataFixRunner 1-3.
 * Vì method đã @Transactional và idempotent, race chỉ nguy hiểm khi có
 * nhiều instance khởi động đồng thời; lúc đó mỗi instance sẽ chỉ fill cho row
 * có field null → không ghi đè giá trị có sẵn của instance khác.
 */
@Slf4j
@Order(99) // chạy cuối cùng, tránh race với runner khác
@Component
@Profile("!prod")
@RequiredArgsConstructor
public class DataFixRunner4 implements CommandLineRunner {

    private final ServiceRepository serviceRepo;

    @Override
    @Transactional
    public void run(String... args) {
        try {
            fillTransportFields();
        } catch (Exception e) {
            log.warn("[DataFixRunner4] skip (chưa có schema mới?): {}", e.getMessage());
        }
    }

    private void fillTransportFields() {
        // Lấy tất cả transport services (chỉ những record có flight_number null)
        // → dùng method tìm tất cả rồi filter trong memory (an toàn cho batch < 1000)
        List<ServiceEntity> all = serviceRepo.findAll();
        int filled = 0;

        for (ServiceEntity s : all) {
            if (s.getType() == null) continue;
            boolean changed = false;

            if (s.getType() == ServiceEntity.ServiceType.flight) {
                if (s.getFlightNumber() == null && s.getName() != null) {
                    // Tên thường có dạng "VJ-123 SGN-HAN", lấy phần đầu tiên làm mã chuyến
                    String first = s.getName().split("\\s+")[0];
                    s.setFlightNumber(first);
                    changed = true;
                }
                if (s.getAircraft() == null) {
                    s.setAircraft(inferAircraft(s.getAirline()));
                    changed = true;
                }
                if (s.getCabinClass() == null) {
                    s.setCabinClass("economy");
                    changed = true;
                }
                if (s.getSeatsAvailable() == null || s.getSeatsAvailable() == 0) {
                    s.setSeatsAvailable(20 + (int) (Math.random() * 80));
                    changed = true;
                }
                if (s.getBaggage() == null) {
                    s.setBaggage("7kg xách tay + 20kg ký gửi");
                    changed = true;
                }
            } else if (s.getType() == ServiceEntity.ServiceType.train) {
                if (s.getTrainNumber() == null && s.getName() != null) {
                    s.setTrainNumber(s.getName().split("\\s+")[0]);
                    changed = true;
                }
                if (s.getCarriageTypesJson() == null) {
                    s.setCarriageTypesJson("[\"Ngồi mềm điều hòa\",\"Giường nằm điều hòa\",\"Giường nằm VIP\"]");
                    changed = true;
                }
                if (s.getOriginStation() == null && s.getOriginCity() != null) {
                    s.setOriginStation("Ga " + s.getOriginCity());
                    changed = true;
                }
                if (s.getDestinationStation() == null && s.getDestinationCity() != null) {
                    s.setDestinationStation("Ga " + s.getDestinationCity());
                    changed = true;
                }
                if (s.getSeatsAvailable() == null || s.getSeatsAvailable() == 0) {
                    s.setSeatsAvailable(50 + (int) (Math.random() * 200));
                    changed = true;
                }
            } else if (s.getType() == ServiceEntity.ServiceType.bus) {
                if (s.getBusNumber() == null && s.getName() != null) {
                    s.setBusNumber(s.getName().split("\\s+")[0]);
                    changed = true;
                }
                if (s.getBusType() == null) {
                    s.setBusType("Giường nằm 40 chỗ");
                    changed = true;
                }
                if (s.getOriginStation() == null && s.getOriginCity() != null) {
                    s.setOriginStation("BX " + s.getOriginCity());
                    changed = true;
                }
                if (s.getDestinationStation() == null && s.getDestinationCity() != null) {
                    s.setDestinationStation("BX " + s.getDestinationCity());
                    changed = true;
                }
                if (s.getSeatsAvailable() == null || s.getSeatsAvailable() == 0) {
                    s.setSeatsAvailable(20 + (int) (Math.random() * 25));
                    changed = true;
                }
                if (s.getBaggage() == null) {
                    s.setBaggage("20kg hành lý miễn phí");
                    changed = true;
                }
            }

            if (changed) {
                serviceRepo.save(s);
                filled++;
            }
        }

        if (filled > 0) {
            log.info("[DataFixRunner4] Đã bổ sung transport fields cho {} dịch vụ", filled);
        } else {
            log.info("[DataFixRunner4] Tất cả transport services đã có đầy đủ fields");
        }
    }

    private String inferAircraft(String airline) {
        if (airline == null) return "Airbus A321";
        String a = airline.toLowerCase();
        if (a.contains("vietnam airlines") || a.contains("vn ")) return "Airbus A321";
        if (a.contains("vietjet") || a.contains("vj")) return "Airbus A320";
        if (a.contains("bamboo") || a.contains("bb")) return "Airbus A320neo";
        return "Airbus A321";
    }
}
