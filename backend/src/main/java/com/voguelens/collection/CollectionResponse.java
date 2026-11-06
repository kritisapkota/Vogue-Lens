package com.voguelens.collection;

import com.voguelens.look.LookResponse;
import java.time.Instant;
import java.util.List;

public record CollectionResponse(Long id, String name, String description, Instant createdAt, List<LookResponse> looks) {
    public static CollectionResponse from(FashionCollection collection) {
        return new CollectionResponse(
                collection.getId(), collection.getName(), collection.getDescription(), collection.getCreatedAt(),
                collection.getLooks().stream().map(LookResponse::from).toList()
        );
    }
}
