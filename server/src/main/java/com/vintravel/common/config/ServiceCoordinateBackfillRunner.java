package com.vintravel.common.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.DatabasePopulatorUtils;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;

/**
 * Backfill tọa độ cho dữ liệu mẫu sau khi Hibernate đã bảo đảm hai cột
 * latitude/longitude tồn tại. Script chỉ cập nhật bản ghi đang NULL nên an toàn
 * khi chạy lại và không ghi đè tọa độ do partner chỉnh sửa.
 */
@Slf4j
@Component
@Order(100)
@Profile("!test")
@RequiredArgsConstructor
public class ServiceCoordinateBackfillRunner implements ApplicationRunner {

    private final DataSource dataSource;

    @Override
    public void run(ApplicationArguments args) {
        var script = new ClassPathResource("db/migration/V1__backfill_service_coordinates.sql");
        var populator = new ResourceDatabasePopulator(script);
        populator.setContinueOnError(false);
        DatabasePopulatorUtils.execute(populator, dataSource);
        log.info("[Coordinates] Đã kiểm tra/backfill tọa độ dịch vụ mẫu");
    }
}
