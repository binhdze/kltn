package com.vintravel.modules.notifications;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PushDeviceTokenRepository extends JpaRepository<PushDeviceToken, Long> {
    Optional<PushDeviceToken> findByToken(String token);
    List<PushDeviceToken> findAllByUserIdAndActiveTrue(Long userId);
}
