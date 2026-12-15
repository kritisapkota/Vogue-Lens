package com.voguelens.service;

import com.voguelens.model.Clothing;
import com.voguelens.model.Moodboard;
import com.voguelens.model.Outfit;
import com.voguelens.repository.ClothingRepository;
import com.voguelens.repository.MoodboardRepository;
import com.voguelens.repository.OutfitRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class MoodboardService {

    private final MoodboardRepository moodboardRepository;
    private final ClothingRepository clothingRepository;
    private final OutfitRepository outfitRepository;

    public MoodboardService(
        MoodboardRepository moodboardRepository,
        ClothingRepository clothingRepository,
        OutfitRepository outfitRepository
    ) {
        this.moodboardRepository = moodboardRepository;
        this.clothingRepository = clothingRepository;
        this.outfitRepository = outfitRepository;
    }

    @Transactional(readOnly = true)
    public List<Moodboard> list() {
        return moodboardRepository.findAllByOrderByCreatedAtDescIdDesc();
    }

    @Transactional(readOnly = true)
    public Moodboard getById(Long id) {
        return moodboardRepository.findWithAssociationsById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Moodboard not found"));
    }

    @Transactional
    public Moodboard create(String name, String description, List<Long> clothingIds, List<Long> outfitIds) {
        Moodboard board = new Moodboard();
        applyFields(board, name, description, clothingIds, outfitIds);
        Moodboard saved = moodboardRepository.save(board);
        return getById(saved.getId());
    }

    @Transactional
    public Moodboard update(Long id, String name, String description, List<Long> clothingIds, List<Long> outfitIds) {
        Moodboard existing = getById(id);
        applyFields(existing, name, description, clothingIds, outfitIds);
        Moodboard saved = moodboardRepository.save(existing);
        return getById(saved.getId());
    }

    @Transactional
    public void delete(Long id) {
        Moodboard existing = getById(id);
        existing.getClothingItems().clear();
        existing.getOutfits().clear();
        moodboardRepository.delete(existing);
    }

    private void applyFields(
        Moodboard target,
        String name,
        String description,
        List<Long> clothingIds,
        List<Long> outfitIds
    ) {
        String cleanName = trimToNull(name);
        if (cleanName == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Name is required");
        }
        target.setName(cleanName);
        target.setDescription(trimToNull(description));
        target.setClothingItems(resolveClothingItems(clothingIds));
        target.setOutfits(resolveOutfits(outfitIds));
    }

    private Set<Clothing> resolveClothingItems(List<Long> clothingIds) {
        if (clothingIds == null || clothingIds.isEmpty()) {
            return new LinkedHashSet<>();
        }

        Set<Long> uniqueIds = collectUniqueIds(clothingIds, "Clothing IDs cannot contain null values");
        List<Clothing> found = clothingRepository.findAllById(uniqueIds);
        if (found.size() != uniqueIds.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "One or more clothing IDs do not exist");
        }

        Map<Long, Clothing> byId = new LinkedHashMap<>();
        for (Clothing item : found) {
            byId.put(item.getId(), item);
        }

        Set<Clothing> ordered = new LinkedHashSet<>();
        for (Long id : uniqueIds) {
            ordered.add(byId.get(id));
        }
        return ordered;
    }

    private Set<Outfit> resolveOutfits(List<Long> outfitIds) {
        if (outfitIds == null || outfitIds.isEmpty()) {
            return new LinkedHashSet<>();
        }

        Set<Long> uniqueIds = collectUniqueIds(outfitIds, "Outfit IDs cannot contain null values");
        List<Outfit> found = outfitRepository.findAllById(uniqueIds);
        if (found.size() != uniqueIds.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "One or more outfit IDs do not exist");
        }

        Map<Long, Outfit> byId = new LinkedHashMap<>();
        for (Outfit outfit : found) {
            byId.put(outfit.getId(), outfit);
        }

        Set<Outfit> ordered = new LinkedHashSet<>();
        for (Long id : uniqueIds) {
            ordered.add(byId.get(id));
        }
        return ordered;
    }

    private Set<Long> collectUniqueIds(List<Long> ids, String nullError) {
        Set<Long> uniqueIds = new LinkedHashSet<>();
        for (Long id : ids) {
            if (id == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, nullError);
            }
            uniqueIds.add(id);
        }
        return uniqueIds;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
