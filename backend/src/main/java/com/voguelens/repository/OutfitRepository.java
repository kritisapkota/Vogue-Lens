package com.voguelens.repository;

import com.voguelens.model.Outfit;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OutfitRepository extends JpaRepository<Outfit, Long> {

    @EntityGraph(attributePaths = "items")
    List<Outfit> findAllByOrderByCreatedAtDescIdDesc();

    @EntityGraph(attributePaths = "items")
    Optional<Outfit> findWithItemsById(Long id);
}
