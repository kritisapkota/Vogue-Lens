package com.voguelens.repository;

import com.voguelens.model.Moodboard;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MoodboardRepository extends JpaRepository<Moodboard, Long> {

    @EntityGraph(attributePaths = {"clothingItems", "outfits", "outfits.items"})
    List<Moodboard> findAllByOrderByCreatedAtDescIdDesc();

    @EntityGraph(attributePaths = {"clothingItems", "outfits", "outfits.items"})
    Optional<Moodboard> findWithAssociationsById(Long id);
}
