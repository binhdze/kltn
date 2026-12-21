package com.vintravel.modules.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DestinationRepository extends JpaRepository<Destination, Long> {
    Optional<Destination> findByPublicId(String publicId);
    Optional<Destination> findBySlug(String slug);
    List<Destination> findAllByActiveTrueOrderByDisplayOrderAsc();
    boolean existsBySlug(String slug);

    @Query("SELECT d.id FROM Destination d WHERE LOWER(d.name) = LOWER(:name)")
    Optional<Long> findIdByName(@Param("name") String name);

    /** Đếm service (hotel/tour/activity/combo) active theo location (LIKE %name%) */
    @Query(value = "SELECT COUNT(*) FROM services s " +
            "WHERE s.location LIKE CONCAT('%', :name, '%') " +
            "AND s.status = 'active'",
            nativeQuery = true)
    Long countServicesByLocation(@Param("name") String name);
}
