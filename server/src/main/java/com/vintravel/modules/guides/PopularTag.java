package com.vintravel.modules.guides;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "popular_tags")
@Getter @Setter
public class PopularTag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 80)
    private String label;

    @Column(name = "display_order")
    private Integer displayOrder = 0;
}
