package com.voguelens.controller;

import com.voguelens.model.Outfit;
import com.voguelens.service.OutfitService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/outfits")
public class OutfitController {

    private final OutfitService outfitService;

    public OutfitController(OutfitService outfitService) {
        this.outfitService = outfitService;
    }

    @GetMapping
    public List<Outfit> list() {
        return outfitService.list();
    }

    @GetMapping("/{id}")
    public Outfit getById(@PathVariable Long id) {
        return outfitService.getById(id);
    }

    @PostMapping
    public ResponseEntity<Outfit> create(@Valid @RequestBody OutfitRequest request) {
        Outfit created = outfitService.create(
            request.name(),
            request.occasion(),
            request.season(),
            request.isFavorite(),
            request.clothingIds()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public Outfit update(@PathVariable Long id, @Valid @RequestBody OutfitRequest request) {
        return outfitService.update(
            id,
            request.name(),
            request.occasion(),
            request.season(),
            request.isFavorite(),
            request.clothingIds()
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        outfitService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/favorite")
    public Outfit toggleFavorite(@PathVariable Long id) {
        return outfitService.toggleFavorite(id);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, Object> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fields = new LinkedHashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            fields.putIfAbsent(error.getField(), error.getDefaultMessage());
        }
        String summary = fields.values().stream().findFirst().orElse("Validation failed");
        return Map.of("error", summary, "fields", fields);
    }

    public record OutfitRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 150, message = "Name must be at most 150 characters")
        String name,

        @Size(max = 50, message = "Occasion must be at most 50 characters")
        String occasion,

        @Size(max = 50, message = "Season must be at most 50 characters")
        String season,

        Boolean isFavorite,

        List<Long> clothingIds
    ) {
    }
}
