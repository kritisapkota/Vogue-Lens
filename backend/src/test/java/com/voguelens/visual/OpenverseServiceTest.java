package com.voguelens.visual;

import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

class OpenverseServiceTest {
    private final OpenverseService service = new OpenverseService(RestClient.builder(), "https://api.openverse.org/v1", "");

    @Test void rejectsTooShortQueriesBeforeCallingProvider() {
        assertThrows(ResponseStatusException.class, () -> service.search("x", 1));
    }

    @Test void rejectsPagesBeyondConservativeSearchDepth() {
        assertThrows(ResponseStatusException.class, () -> service.search("fashion", 6));
    }
}
