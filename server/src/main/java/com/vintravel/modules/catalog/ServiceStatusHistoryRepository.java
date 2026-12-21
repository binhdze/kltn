package com.vintravel.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ServiceStatusHistoryRepository extends JpaRepository<ServiceStatusHistory, Long> {
    List<ServiceStatusHistory> findAllByServiceIdOrderByCreatedAtDesc(Long serviceId);
}
