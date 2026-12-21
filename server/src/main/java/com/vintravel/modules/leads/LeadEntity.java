package com.vintravel.modules.leads;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "leads")
@Getter @Setter
public class LeadEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true, length = 36)
    private String publicId;

    @Column(name = "partner_id", nullable = false)
    private Long partnerId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 160)
    private String email;

    @Column(length = 20)
    private String phone;

    @Column(length = 40)
    private String source;

    @Column(length = 200)
    private String service;

    @Convert(converter = LeadStatusConverter.class)
    @Column(nullable = false, length = 16)
    private Status status = Status.NEW;

    @Column(nullable = false)
    private Integer interactions = 0;

    @Column(name = "last_contact_at")
    private LocalDateTime lastContactAt;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum Status { NEW, contacted, qualified, lost, won }
}
