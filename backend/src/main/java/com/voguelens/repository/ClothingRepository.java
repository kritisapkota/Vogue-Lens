package com.voguelens.repository;

import com.voguelens.model.Clothing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ClothingRepository extends JpaRepository<Clothing, Long> {

    @Query("""
        SELECT c FROM Clothing c
        WHERE (:name IS NULL OR LOWER(c.name) LIKE LOWER(CONCAT('%', :name, '%')))
          AND (:category IS NULL OR LOWER(c.category) = LOWER(:category))
          AND (:color IS NULL OR LOWER(c.color) = LOWER(:color))
          AND (:season IS NULL OR LOWER(c.season) = LOWER(:season))
        ORDER BY c.createdAt DESC, c.id DESC
        """)
    List<Clothing> findFiltered(
        @Param("name") String name,
        @Param("category") String category,
        @Param("color") String color,
        @Param("season") String season
    );
}
