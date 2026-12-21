package com.vintravel.modules.leads;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Map giữa Java enum LeadEntity.Status và giá trị ENUM trong MySQL.
 *
 * Lý do tồn tại: Java cấm dùng `new` làm identifier (reserved keyword),
 * nhưng giá trị ENUM trong DB đang dùng chuỗi thường 'new'. Converter này
 * dịch qua lại giữa `Status.NEW` (Java) và "new" (MySQL).
 */
@Converter(autoApply = false)
public class LeadStatusConverter implements AttributeConverter<LeadEntity.Status, String> {

    @Override
    public String convertToDatabaseColumn(LeadEntity.Status status) {
        if (status == null) return null;
        return switch (status) {
            case NEW       -> "new";
            case contacted -> "contacted";
            case qualified -> "qualified";
            case lost      -> "lost";
            case won       -> "won";
        };
    }

    @Override
    public LeadEntity.Status convertToEntityAttribute(String dbValue) {
        if (dbValue == null) return null;
        return switch (dbValue) {
            case "new"       -> LeadEntity.Status.NEW;
            case "contacted" -> LeadEntity.Status.contacted;
            case "qualified" -> LeadEntity.Status.qualified;
            case "lost"      -> LeadEntity.Status.lost;
            case "won"       -> LeadEntity.Status.won;
            default -> throw new IllegalArgumentException("Unknown lead status: " + dbValue);
        };
    }
}
