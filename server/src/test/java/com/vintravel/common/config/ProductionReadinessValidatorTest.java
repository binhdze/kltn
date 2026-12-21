package com.vintravel.common.config;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ProductionReadinessValidatorTest {
    @Test
    void rejectsDefaultProductionSecrets() {
        ProductionReadinessValidator validator = configured();
        ReflectionTestUtils.setField(validator, "accessSecret", "CHANGE_ME_access_secret_min_32_chars_long");
        assertThrows(IllegalStateException.class, validator::validate);
    }

    @Test
    void acceptsSafeProductionConfiguration() {
        assertDoesNotThrow(configured()::validate);
    }

    private static ProductionReadinessValidator configured() {
        ProductionReadinessValidator validator = new ProductionReadinessValidator();
        ReflectionTestUtils.setField(validator, "accessSecret", "access-4f13e98f6ce54d0c8ce7d169d93d80dc");
        ReflectionTestUtils.setField(validator, "refreshSecret", "refresh-8e4212fb1b0b47d28f4da0dbda7a1405");
        ReflectionTestUtils.setField(validator, "databasePassword", "strong-database-password");
        ReflectionTestUtils.setField(validator, "allowedOrigins", "https://vintravel.example");
        ReflectionTestUtils.setField(validator, "paymentMockEnabled", false);
        ReflectionTestUtils.setField(validator, "mailUsername", "mailer@vintravel.example");
        ReflectionTestUtils.setField(validator, "mailPassword", "smtp-app-password");
        return validator;
    }
}
