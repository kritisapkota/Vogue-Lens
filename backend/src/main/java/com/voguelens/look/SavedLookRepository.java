package com.voguelens.look;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SavedLookRepository extends JpaRepository<SavedLook, Long> {
    Optional<SavedLook> findByUserIdAndLookId(Long userId, Long lookId);
    List<SavedLook> findByUserIdOrderBySavedAtDesc(Long userId);
}
