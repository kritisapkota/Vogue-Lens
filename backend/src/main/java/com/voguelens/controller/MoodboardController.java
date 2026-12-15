package com.voguelens.controller;

import com.voguelens.model.Moodboard;
import com.voguelens.service.MoodboardService;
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
@RequestMapping("/api/moodboards")
public class MoodboardController {

    private final MoodboardService moodboardService;

    public MoodboardController(MoodboardService moodboardService) {
        this.moodboardService = moodboardService;
    }

    @GetMapping
    public List<Moodboard> list() {
        return moodboardService.list();
    }

    @GetMapping("/{id}")
    public Moodboard getById(@PathVariable Long id) {
        return moodboardService.getById(id);
    }

    @PostMapping
    public ResponseEntity<Moodboard> create(@Valid @RequestBody MoodboardRequest request) {
        Moodboard created = moodboardService.create(
            request.name(),
            request.description(),
            request.clothingIds(),
            request.outfitIds()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public Moodboard update(@PathVariable Long id, @Valid @RequestBody MoodboardRequest request) {
        return moodboardService.update(
            id,
            request.name(),
            request.description(),
            request.clothingIds(),
            request.outfitIds()
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        moodboardService.delete(id);
        return ResponseEntity.noContent().build();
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

    public record MoodboardRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 150, message = "Name must be at most 150 characters")
        String name,

        @Size(max = 500, message = "Description must be at most 500 characters")
        String description,

        List<Long> clothingIds,

        List<Long> outfitIds
    ) {
    }
}
