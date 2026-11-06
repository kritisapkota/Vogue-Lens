package com.voguelens.look;

import com.voguelens.user.UserAccount;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "saved_looks", uniqueConstraints = @UniqueConstraint(name = "uk_saved_user_look", columnNames = {"user_id", "look_id"}))
public class SavedLook {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private UserAccount user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "look_id")
    private Look look;

    @Column(name = "saved_at", nullable = false, updatable = false)
    private Instant savedAt = Instant.now();

    protected SavedLook() {}
    public SavedLook(UserAccount user, Look look) { this.user = user; this.look = look; }
    public Long getId() { return id; }
    public UserAccount getUser() { return user; }
    public Look getLook() { return look; }
    public Instant getSavedAt() { return savedAt; }
}
