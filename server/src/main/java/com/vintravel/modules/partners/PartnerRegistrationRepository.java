package com.vintravel.modules.partners;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PartnerRegistrationRepository extends JpaRepository<PartnerRegistration, Long> {

    Optional<PartnerRegistration> findByPublicId(String publicId);

    /** Tất cả đơn đăng ký có status cụ thể, hỗ trợ phân trang + sort. */
    Page<PartnerRegistration> findByStatus(PartnerRegistration.RegistrationStatus status, Pageable pageable);

    /** Tất cả đơn đăng ký, phân trang. */
    @Override
    Page<PartnerRegistration> findAll(Pageable pageable);

    /** Tìm đơn đăng ký pending cùng email/phone/tax — dùng để chặn duplicate khi đăng ký mới. */
    Optional<PartnerRegistration> findFirstByAccountEmailAndStatus(String accountEmail,
                                                                  PartnerRegistration.RegistrationStatus status);

    Optional<PartnerRegistration> findFirstByAccountPhoneAndStatus(String accountPhone,
                                                                  PartnerRegistration.RegistrationStatus status);

    Optional<PartnerRegistration> findFirstByTaxCodeAndStatus(String taxCode,
                                                             PartnerRegistration.RegistrationStatus status);

    /** Đếm số đơn đang chờ duyệt — cho badge admin. */
    long countByStatus(PartnerRegistration.RegistrationStatus status);
}
