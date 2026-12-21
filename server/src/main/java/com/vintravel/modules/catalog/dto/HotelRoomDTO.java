package com.vintravel.modules.catalog.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.vintravel.common.util.JsonHelper;
import com.vintravel.modules.catalog.HotelRoom;

import java.util.List;

/**
 * DTO HotelRoom chuẩn cho FE — parse amenitiesJson → array.
 *
 * BE dùng Jackson SNAKE_CASE strategy nhưng field Java đặt camelCase.
 * → @JsonProperty để giữ nguyên tên khi serialize.
 */
public record HotelRoomDTO(
    Long id,
    @JsonProperty("service_id") Long serviceId,
    String roomType,
    String bedType,
    Integer beds,
    @JsonProperty("size_m2") Integer sizeM2,
    @JsonProperty("max_guests") Integer maxGuests,
    Long price,
    Integer available,
    List<String> amenities,
    List<String> images
) {
    public static HotelRoomDTO from(HotelRoom r) {
        return new HotelRoomDTO(
            r.getId(),
            r.getServiceId(),
            r.getRoomType(),
            r.getBedType(),
            r.getBeds(),
            r.getSizeM2(),
            r.getMaxGuests(),
            r.getPrice(),
            r.getAvailable() != null ? r.getAvailable() : 0,
            JsonHelper.toStringList(r.getAmenitiesJson()),
            JsonHelper.toStringList(r.getImagesJson())
        );
    }
}
