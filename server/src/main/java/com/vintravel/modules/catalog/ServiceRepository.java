package com.vintravel.modules.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.math.BigDecimal;
import jakarta.persistence.LockModeType;

@Repository
public interface ServiceRepository extends JpaRepository<ServiceEntity, Long> {

    Optional<ServiceEntity> findByPublicId(String publicId);
    List<ServiceEntity> findAllByPublicIdIn(java.util.Collection<String> publicIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from ServiceEntity s where s.publicId = :publicId")
    Optional<ServiceEntity> findByPublicIdForUpdate(@Param("publicId") String publicId);

    Page<ServiceEntity> findAllByStatus(ServiceEntity.Status status, Pageable pageable);

    Page<ServiceEntity> findAllByTypeAndStatus(ServiceEntity.ServiceType type,
                                               ServiceEntity.Status status,
                                               Pageable pageable);

    List<ServiceEntity> findAllByPartnerId(Long partnerId);

    List<ServiceEntity> findAllByPartnerIdAndStatus(Long partnerId, ServiceEntity.Status status);

    List<ServiceEntity> findTop10ByFeaturedTrueAndStatusOrderByCreatedAtDesc(ServiceEntity.Status status);

    long countByPartnerId(Long partnerId);

    long countByStatus(ServiceEntity.Status status);

    @Query("""
        SELECT s FROM ServiceEntity s
        WHERE s.status = :status
          AND s.latitude BETWEEN :minLat AND :maxLat
          AND s.longitude BETWEEN -180 AND 180
          AND ((:wraps = false AND s.longitude BETWEEN :minLng AND :maxLng)
               OR (:wraps = true AND (s.longitude >= :minLng OR s.longitude <= :maxLng)))
        """)
    List<ServiceEntity> findWithinBounds(@Param("status") ServiceEntity.Status status,
                                        @Param("minLat") BigDecimal minLat, @Param("maxLat") BigDecimal maxLat,
                                        @Param("minLng") BigDecimal minLng, @Param("maxLng") BigDecimal maxLng,
                                        @Param("wraps") boolean wraps);

    /**
     * Search public — chỉ trả về status=active.
     * Lọc theo: type, keyword (name/location/shortDescription), destinationId.
     */
    @Query("""
        SELECT s FROM ServiceEntity s
        WHERE s.status = :status
          AND (:type IS NULL OR s.type = :type)
          AND (:keyword IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(s.location) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(s.shortDescription) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:destinationId IS NULL OR s.destinationId = :destinationId)
        """)
    Page<ServiceEntity> search(@Param("status")  ServiceEntity.Status   status,
                                @Param("type")    ServiceEntity.ServiceType type,
                                @Param("keyword") String  keyword,
                                @Param("destinationId") Long destinationId,
                                Pageable pageable);

    /**
     * Admin advanced search — không filter status (mặc định null = tất cả status).
     * Lọc theo: type, status, partnerId, keyword, destinationId, location,
     *           minPrice/maxPrice, createdFrom/createdTo.
     */
    @Query("""
        SELECT s FROM ServiceEntity s
        WHERE (:type IS NULL OR s.type = :type)
          AND (:status IS NULL OR s.status = :status)
          AND (:partnerId IS NULL OR s.partnerId = :partnerId)
          AND (:keyword IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(s.location) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(COALESCE(s.description, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:destinationId IS NULL OR s.destinationId = :destinationId)
          AND (:location IS NULL OR LOWER(s.location) LIKE LOWER(CONCAT('%', :location, '%')))
          AND (:minPrice IS NULL OR s.price >= :minPrice)
          AND (:maxPrice IS NULL OR s.price <= :maxPrice)
          AND (:createdFrom IS NULL OR s.createdAt >= :createdFrom)
          AND (:createdTo IS NULL OR s.createdAt <= :createdTo)
        """)
    Page<ServiceEntity> adminSearch(@Param("type")         ServiceEntity.ServiceType type,
                                     @Param("status")       ServiceEntity.Status status,
                                     @Param("partnerId")    Long partnerId,
                                     @Param("keyword")      String keyword,
                                     @Param("destinationId")Long destinationId,
                                     @Param("location")     String location,
                                     @Param("minPrice")     Long minPrice,
                                     @Param("maxPrice")     Long maxPrice,
                                     @Param("createdFrom")  java.time.LocalDateTime createdFrom,
                                     @Param("createdTo")    java.time.LocalDateTime createdTo,
                                     Pageable pageable);

    /**
     * Partner own-services search — scope theo partnerId (không cho truy vấn partner khác).
     */
    @Query("""
        SELECT s FROM ServiceEntity s
        WHERE s.partnerId = :partnerId
          AND (:type IS NULL OR s.type = :type)
          AND (:status IS NULL OR s.status = :status)
          AND (:keyword IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(s.location) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:minPrice IS NULL OR s.price >= :minPrice)
          AND (:maxPrice IS NULL OR s.price <= :maxPrice)
        """)
    Page<ServiceEntity> partnerSearch(@Param("partnerId") Long partnerId,
                                       @Param("type")      ServiceEntity.ServiceType type,
                                       @Param("status")    ServiceEntity.Status status,
                                       @Param("keyword")   String keyword,
                                       @Param("minPrice")  Long minPrice,
                                       @Param("maxPrice")  Long maxPrice,
                                       Pageable pageable);
}
