package com.voguelens.service;

import com.voguelens.model.Clothing;
import com.voguelens.model.Outfit;
import com.voguelens.repository.ClothingRepository;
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
public class OutfitService {

    private final OutfitRepository outfitRepository;
    private final ClothingRepository clothingRepository;

    public OutfitService(OutfitRepository outfitRepository, ClothingRepository clothingRepository) {
        this.outfitRepository = outfitRepository;
        this.clothingRepository = clothingRepository;
    }

    @Transactional(readOnly = true)
    public List<Outfit> list() {
        return outfitRepository.findAllByOrderByCreatedAtDescIdDesc();
    }

    @Transactional(readOnly = true)
    public Outfit getById(Long id) {
        return outfitRepository.findWithItemsById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Outfit not found"));
    }

    @Transactional
    public Outfit create(String name, String occasion, String season, Boolean isFavorite, List<Long> clothingIds) {
        Outfit outfit = new Outfit();
        applyFields(outfit, name, occasion, season, clothingIds);
        outfit.setIsFavorite(Boolean.TRUE.equals(isFavorite));
        return outfitRepository.save(outfit);
    }

    @Transactional
    public Outfit update(Long id, String name, String occasion, String season, Boolean isFavorite, List<Long> clothingIds) {
        Outfit existing = getById(id);
        applyFields(existing, name, occasion, season, clothingIds);
        if (isFavorite != null) {
            existing.setIsFavorite(isFavorite);
        }
        return outfitRepository.save(existing);
    }

    @Transactional
    public void delete(Long id) {
        Outfit existing = getById(id);
        existing.getItems().clear();
        outfitRepository.delete(existing);
    }

    @Transactional
    public Outfit toggleFavorite(Long id) {
        Outfit existing = getById(id);
        existing.setIsFavorite(!Boolean.TRUE.equals(existing.getIsFavorite()));
        return outfitRepository.save(existing);
    }

    private void applyFields(Outfit target, String name, String occasion, String season, List<Long> clothingIds) {
        String cleanName = trimToNull(name);
        if (cleanName == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Name is required");
        }
        target.setName(cleanName);
        target.setOccasion(trimToNull(occasion));
        target.setSeason(trimToNull(season));
        target.setItems(resolveClothingItems(clothingIds));
    }

    private Set<Clothing> resolveClothingItems(List<Long> clothingIds) {
        if (clothingIds == null || clothingIds.isEmpty()) {
            return new LinkedHashSet<>();
        }

        Set<Long> uniqueIds = new LinkedHashSet<>();
        for (Long id : clothingIds) {
            if (id == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Clothing IDs cannot contain null values");
            }
            uniqueIds.add(id);
        }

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

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
