package com.vintravel.modules.guides;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TravelGuideRepository extends JpaRepository<TravelGuide, Long> {
    Optional<TravelGuide> findByPublicId(String publicId);
    Optional<TravelGuide> findBySlug(String slug);

    Page<TravelGuide> findAllByStatusOrderByPublishedAtDesc(TravelGuide.Status status, Pageable pageable);

    Page<TravelGuide> findAllByCategoryIdAndStatusOrderByPublishedAtDesc(Long categoryId,
                                                                       TravelGuide.Status status,
                                                                       Pageable pageable);

    @Query("""
        SELECT g FROM TravelGuide g
        WHERE g.status = :status
          AND (:categoryId IS NULL OR g.categoryId = :categoryId)
          AND (:keyword IS NULL OR LOWER(g.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(g.excerpt) LIKE LOWER(CONCAT('%', :keyword, '%')))
        """)
    Page<TravelGuide> search(@Param("status") TravelGuide.Status status,
                              @Param("categoryId") Long categoryId,
                              @Param("keyword") String keyword,
                              Pageable pageable);
}
