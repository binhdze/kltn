package com.vintravel.modules.partners;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PartnerRepository extends JpaRepository<Partner, Long> {
    Optional<Partner> findByPublicId(String publicId);
    Optional<Partner> findByUserId(Long userId);
    boolean existsByTaxCode(String taxCode);
}