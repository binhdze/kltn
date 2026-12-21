package com.vintravel.modules.catalog.dto;

import com.vintravel.common.util.JsonHelper;
import com.vintravel.modules.catalog.ServiceEntity;
import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * DTO Service chuẩn cho FE — parse JSON columns → arrays.
 * Đảm bảo FE React luôn đọc được:
 *   images, amenities, includes, tags  (List<String>)
 *   type, status                        (String enum)
 *   originalPrice, discountPercent      (cho tính discount hiển thị)
 */
@Builder
public record ServiceDTO(
    String publicId,
    Long id,
    Long partnerId,
    String partnerName,
    String partnerPublicId,
    String type,
    String name,
    String slug,
    String location,
    BigDecimal latitude,
    BigDecimal longitude,
    Long destinationId,
    String destinationName,
    String description,
    String shortDescription,
    Long price,
    Long originalPrice,
    Integer discountPercent,
    BigDecimal rating,
    Integer reviewCount,
    Integer viewCount,
    String duration,
    Integer maxGuests,
    String pickupInfo,
    String cancellationPolicy,
    List<String> images,
    List<String> amenities,
    List<String> includes,
    List<String> tags,
    String categoryExtra,
    String originCity,
    String destinationCity,
    String airline,
    String operator,
    String departureTime,
    String arrivalTime,
    String flightNumber,
    String trainNumber,
    String busNumber,
    String aircraft,
    String cabinClass,
    List<String> carriageTypes,
    String busType,
    Integer seatsAvailable,
    String baggage,
    String originStation,
    String destinationStation,
    Boolean featured,
    String status,
    String rejectReason,
    LocalDateTime submittedAt,
    LocalDateTime approvedAt,
    Long approvedBy,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public static ServiceDTO from(ServiceEntity e) {
        return ServiceDTO.builder()
            .publicId(e.getPublicId())
            .id(e.getId())
            .partnerId(e.getPartnerId())
            .type(e.getType() != null ? e.getType().name() : null)
            .name(e.getName())
            .slug(e.getSlug())
            .location(e.getLocation())
            .latitude(e.getLatitude())
            .longitude(e.getLongitude())
            .destinationId(e.getDestinationId())
            .description(e.getDescription())
            .shortDescription(e.getShortDescription())
            .price(e.getPrice())
            .originalPrice(e.getOriginalPrice())
            .discountPercent(e.getDiscountPercent())
            .rating(e.getRating())
            .reviewCount(e.getReviewCount())
            .duration(e.getDuration())
            .maxGuests(e.getMaxGuests())
            .pickupInfo(e.getPickupInfo())
            .cancellationPolicy(e.getCancellationPolicy())
            .images(JsonHelper.toStringList(e.getImagesJson()))
            .amenities(JsonHelper.toStringList(e.getAmenitiesJson()))
            .includes(JsonHelper.toStringList(e.getIncludesJson()))
            .tags(JsonHelper.toStringList(e.getTagsJson()))
            .categoryExtra(e.getCategoryExtra())
            .originCity(e.getOriginCity())
            .destinationCity(e.getDestinationCity())
            .airline(e.getAirline())
            .operator(e.getOperator())
            .departureTime(e.getDepartureTime() != null ? e.getDepartureTime().toString() : null)
            .arrivalTime(e.getArrivalTime() != null ? e.getArrivalTime().toString() : null)
            .flightNumber(e.getFlightNumber())
            .trainNumber(e.getTrainNumber())
            .busNumber(e.getBusNumber())
            .aircraft(e.getAircraft())
            .cabinClass(e.getCabinClass())
            .carriageTypes(JsonHelper.toStringList(e.getCarriageTypesJson()))
            .busType(e.getBusType())
            .seatsAvailable(e.getSeatsAvailable())
            .baggage(e.getBaggage())
            .originStation(e.getOriginStation())
            .destinationStation(e.getDestinationStation())
            .featured(e.getFeatured())
            .status(e.getStatus() != null ? e.getStatus().name() : null)
            .rejectReason(e.getRejectReason())
            .submittedAt(e.getSubmittedAt())
            .approvedAt(e.getApprovedAt())
            .approvedBy(e.getApprovedBy())
            .createdAt(e.getCreatedAt())
            .updatedAt(e.getUpdatedAt())
            .build();
    }

    /** Set thêm thông tin partner (optional) */
    public ServiceDTO withPartner(String partnerName, String partnerPublicId) {
        return ServiceDTO.builder()
            .publicId(this.publicId).id(this.id)
            .partnerId(this.partnerId)
            .partnerName(partnerName).partnerPublicId(partnerPublicId)
            .type(this.type).name(this.name).slug(this.slug)
            .location(this.location).latitude(this.latitude).longitude(this.longitude).destinationId(this.destinationId)
            .description(this.description).shortDescription(this.shortDescription)
            .price(this.price).originalPrice(this.originalPrice)
            .discountPercent(this.discountPercent).rating(this.rating)
            .reviewCount(this.reviewCount).viewCount(this.viewCount)
            .duration(this.duration).maxGuests(this.maxGuests)
            .pickupInfo(this.pickupInfo).cancellationPolicy(this.cancellationPolicy)
            .images(this.images).amenities(this.amenities)
            .includes(this.includes).tags(this.tags)
            .categoryExtra(this.categoryExtra).originCity(this.originCity)
            .destinationCity(this.destinationCity).airline(this.airline)
            .operator(this.operator).departureTime(this.departureTime)
            .arrivalTime(this.arrivalTime)
            .flightNumber(this.flightNumber).trainNumber(this.trainNumber).busNumber(this.busNumber)
            .aircraft(this.aircraft).cabinClass(this.cabinClass).carriageTypes(this.carriageTypes)
            .busType(this.busType).seatsAvailable(this.seatsAvailable).baggage(this.baggage)
            .originStation(this.originStation).destinationStation(this.destinationStation)
            .featured(this.featured)
            .status(this.status).rejectReason(this.rejectReason)
            .submittedAt(this.submittedAt).approvedAt(this.approvedAt)
            .approvedBy(this.approvedBy).createdAt(this.createdAt).updatedAt(this.updatedAt)
            .build();
    }

    /** Set thêm thông tin destination */
    public ServiceDTO withDestination(String destinationName) {
        return ServiceDTO.builder()
            .publicId(this.publicId).id(this.id)
            .partnerId(this.partnerId).partnerName(this.partnerName)
            .partnerPublicId(this.partnerPublicId)
            .type(this.type).name(this.name).slug(this.slug)
            .location(this.location).latitude(this.latitude).longitude(this.longitude).destinationId(this.destinationId)
            .destinationName(destinationName)
            .description(this.description).shortDescription(this.shortDescription)
            .price(this.price).originalPrice(this.originalPrice)
            .discountPercent(this.discountPercent).rating(this.rating)
            .reviewCount(this.reviewCount).viewCount(this.viewCount)
            .duration(this.duration).maxGuests(this.maxGuests)
            .pickupInfo(this.pickupInfo).cancellationPolicy(this.cancellationPolicy)
            .images(this.images).amenities(this.amenities)
            .includes(this.includes).tags(this.tags)
            .categoryExtra(this.categoryExtra).originCity(this.originCity)
            .destinationCity(this.destinationCity).airline(this.airline)
            .operator(this.operator).departureTime(this.departureTime)
            .arrivalTime(this.arrivalTime)
            .flightNumber(this.flightNumber).trainNumber(this.trainNumber).busNumber(this.busNumber)
            .aircraft(this.aircraft).cabinClass(this.cabinClass).carriageTypes(this.carriageTypes)
            .busType(this.busType).seatsAvailable(this.seatsAvailable).baggage(this.baggage)
            .originStation(this.originStation).destinationStation(this.destinationStation)
            .featured(this.featured)
            .status(this.status).rejectReason(this.rejectReason)
            .submittedAt(this.submittedAt).approvedAt(this.approvedAt)
            .approvedBy(this.approvedBy).createdAt(this.createdAt).updatedAt(this.updatedAt)
            .build();
    }
}
