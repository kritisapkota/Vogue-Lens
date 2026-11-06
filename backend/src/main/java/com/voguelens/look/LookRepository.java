package com.voguelens.look;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.List;

public interface LookRepository extends JpaRepository<Look, Long>, JpaSpecificationExecutor<Look> {
    List<Look> findTop8ByFeaturedTrueOrderByTrendScoreDesc();
    List<Look> findTop8ByTrendingTrueOrderByTrendScoreDesc();
    List<Look> findTop8ByEditorsPickTrueOrderByTrendScoreDesc();
    List<Look> findTop6ByStyleIdAndIdNotOrderByTrendScoreDesc(Long styleId, Long id);
}
