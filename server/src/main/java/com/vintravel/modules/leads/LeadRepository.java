package com.vintravel.modules.leads;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LeadRepository extends JpaRepository<LeadEntity, Long> {
    Optional<LeadEntity> findByPublicId(String publicId);
    List<LeadEntity> findAllByPartnerIdOrderByCreatedAtDesc(Long partnerId);
}
