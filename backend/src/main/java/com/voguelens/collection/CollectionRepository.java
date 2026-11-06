package com.voguelens.collection;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CollectionRepository extends JpaRepository<FashionCollection, Long> {
    List<FashionCollection> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<FashionCollection> findByIdAndUserId(Long id, Long userId);
}
