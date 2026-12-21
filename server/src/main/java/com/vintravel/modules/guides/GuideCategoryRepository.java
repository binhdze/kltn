package com.vintravel.modules.guides;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GuideCategoryRepository extends JpaRepository<GuideCategory, Long> {
    Optional<GuideCategory> findByCode(String code);
    List<GuideCategory> findAllByOrderByDisplayOrderAsc();
}
