package com.voguelens.look;

import jakarta.persistence.*;

@Entity
@Table(name = "styles")
public class Style {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 80)
    private String name;
    protected Style() {}
    public Long getId() { return id; }
    public String getName() { return name; }
}
