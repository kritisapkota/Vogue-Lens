package com.voguelens.collection;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CollectionRequest(
        @NotBlank @Size(max = 120) String name,
        @Size(max = 500) String description
) {}
