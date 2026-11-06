package com.voguelens.visual;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface VisualAssetRepository extends JpaRepository<VisualAssetEntity, Long>, JpaSpecificationExecutor<VisualAssetEntity> {

    Optional<VisualAssetEntity> findBySourceNameAndExternalSourceId(String sourceName, String externalSourceId);

    Page<VisualAssetEntity> findByAssetTypeAndActiveTrue(String assetType, Pageable pageable);

    Page<VisualAssetEntity> findByCategoryIgnoreCaseAndActiveTrue(String category, Pageable pageable);

    Page<VisualAssetEntity> findByAssetTypeAndCategoryIgnoreCaseAndActiveTrue(String assetType, String category, Pageable pageable);

    Page<VisualAssetEntity> findByActiveTrue(Pageable pageable);
}
