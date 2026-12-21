package com.vintravel.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PromotionRepository extends JpaRepository<Promotion, Long> {
    Optional<Promotion> findByPublicId(String publicId);
    List<Promotion> findAllByActiveTrueOrderByDisplayOrderAsc();
}
