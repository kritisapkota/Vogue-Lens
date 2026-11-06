package com.voguelens.collection;

import com.voguelens.look.Look;
import com.voguelens.user.UserAccount;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "collections")
public class FashionCollection {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private UserAccount user;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "collection_looks",
            joinColumns = @JoinColumn(name = "collection_id"),
            inverseJoinColumns = @JoinColumn(name = "look_id"))
    private Set<Look> looks = new LinkedHashSet<>();

    protected FashionCollection() {}
    public FashionCollection(UserAccount user, String name, String description) {
        this.user = user; this.name = name; this.description = description;
    }

    public Long getId() { return id; }
    public UserAccount getUser() { return user; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public Instant getCreatedAt() { return createdAt; }
    public Set<Look> getLooks() { return looks; }
    public void setName(String name) { this.name = name; }
    public void setDescription(String description) { this.description = description; }
}
