package com.vintravel.modules.partners;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Bảng hàng chờ đơn đăng ký đối tác mới (Flow B).
 *
 * <p>Lifecycle:
 * <ul>
 *   <li>{@code pending} — vừa tạo từ form public, chờ admin duyệt.</li>
 *   <li>{@code approved} — admin duyệt → đã tạo User + Partner thật, lưu lịch sử.</li>
 *   <li>{@code rejected} — admin từ chối, có {@code rejectionReason}, KHÔNG xóa row.</li>
 *   <li>{@code cancelled} — tự partner hoặc admin rút lại.</li>
 * </ul>
 *
 * <p>So với phiên bản cũ (xóa row khi reject): giờ giữ row để có audit trail.
 * File giấy phép được upload lên Cloudinary → lưu URL + public_id (để xóa sau).
 */
@Entity
@Table(name = "partner_registrations")
@Getter @Setter
public class PartnerRegistration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true, columnDefinition = "CHAR(36)")
    private String publicId;

    // =================== Thông tin công ty ===================

    @Column(name = "company_name", nullable = false, length = 200)
    private String companyName;

    @Column(name = "tax_code", length = 50)
    private String taxCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Partner.Category category;

    @Column(columnDefinition = "TEXT")
    private String address;

    @Column(length = 100)
    private String city;

    @Column(length = 255)
    private String website;

    // =================== File giấy phép (Cloudinary) ===================

    @Column(name = "business_license_url", length = 500)
    private String businessLicenseUrl;

    /** Cloudinary public_id — dùng để xóa file khi cần (rollback, cancel). */
    @Column(name = "business_license_public_id", length = 255)
    private String businessLicensePublicId;

    @Column(name = "business_license_filename", length = 255)
    private String businessLicenseFilename;

    @Column(name = "business_license_mime", length = 64)
    private String businessLicenseMime;

    @Column(name = "business_license_size")
    private Long businessLicenseSize;

    // =================== Người đại diện ===================

    @Column(name = "representative_name", nullable = false, length = 120)
    private String representativeName;

    @Column(name = "representative_phone", nullable = false, length = 20)
    private String representativePhone;

    @Column(name = "representative_email", length = 160)
    private String representativeEmail;

    // =================== Tài khoản đăng ký ===================

    @Column(name = "account_email", nullable = false, length = 160)
    private String accountEmail;

    @Column(name = "account_phone", nullable = false, length = 20)
    private String accountPhone;

    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    // =================== Workflow + Audit ===================

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private RegistrationStatus status = RegistrationStatus.pending;

    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "reviewed_by")
    private Long reviewedBy;

    // =================== Timestamps ===================

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum RegistrationStatus {
        pending, approved, rejected, cancelled
    }
}
