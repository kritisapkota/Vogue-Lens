package com.voguelens.look;

import jakarta.persistence.*;

@Entity
@Table(name = "colors")
public class FashionColor {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 80)
    private String name;
    @Column(name = "hex_code", length = 7)
    private String hexCode;
    protected FashionColor() {}
    public Long getId() { return id; }
    public String getName() { return name; }
    public String getHexCode() { return hexCode; }
}
