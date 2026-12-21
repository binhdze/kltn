package com.vintravel.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AddonServiceRepository extends JpaRepository<AddonService, Long> {
    Optional<AddonService> findByPublicId(String publicId);
    Optional<AddonService> findBySlug(String slug);
    boolean existsBySlug(String slug);

    /** Public list ordered by display_order, chỉ các bản ghi active. */
    List<AddonService> findAllByActiveTrueOrderByDisplayOrderAscIdAsc();

    /** Admin xem tất cả (kể cả inactive). */
    List<AddonService> findAllByOrderByDisplayOrderAscIdAsc();

    /** Filter theo category (transport / guide / accommodation…). */
    List<AddonService> findAllByCategoryAndActiveTrueOrderByDisplayOrderAscIdAsc(String category);

    /** Featured — cho trang chủ. */
    List<AddonService> findTop8ByFeaturedTrueAndActiveTrueOrderByDisplayOrderAscIdAsc();
}
