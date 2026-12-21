package com.vintravel.modules.guides;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PopularTagRepository extends JpaRepository<PopularTag, Long> {
    List<PopularTag> findAllByOrderByDisplayOrderAsc();
}
