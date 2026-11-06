package com.voguelens.collection;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/collections")
public class CollectionController {
    private final CollectionService collectionService;
    public CollectionController(CollectionService collectionService) { this.collectionService = collectionService; }

    @GetMapping
    public List<CollectionResponse> mine(Authentication auth) { return collectionService.mine(auth.getName()); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CollectionResponse create(@Valid @RequestBody CollectionRequest request, Authentication auth) {
        return collectionService.create(auth.getName(), request);
    }

    @PostMapping("/{collectionId}/looks/{lookId}")
    public CollectionResponse addLook(@PathVariable Long collectionId, @PathVariable Long lookId, Authentication auth) {
        return collectionService.addLook(auth.getName(), collectionId, lookId);
    }

    @DeleteMapping("/{collectionId}/looks/{lookId}")
    public CollectionResponse removeLook(@PathVariable Long collectionId, @PathVariable Long lookId, Authentication auth) {
        return collectionService.removeLook(auth.getName(), collectionId, lookId);
    }

    @DeleteMapping("/{collectionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long collectionId, Authentication auth) { collectionService.delete(auth.getName(), collectionId); }
}
