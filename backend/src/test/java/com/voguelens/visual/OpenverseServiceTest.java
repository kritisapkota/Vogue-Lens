package com.voguelens.visual;

import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

class OpenverseServiceTest {
    private final OpenverseService service = new OpenverseService(RestClient.builder(), "https://api.openverse.org/v1", "");

    @Test
    void rejectsTooShortQueriesBeforeCallingProvider() {
        assertThrows(ResponseStatusException.class, () -> service.search("x", 1));
    }

    @Test
    void rejectsEmptyOrNullQueries() {
        assertThrows(ResponseStatusException.class, () -> service.search("", 1));
        assertThrows(ResponseStatusException.class, () -> service.search(null, 1));
    }

    @Test
    void rejectsQueriesBeyondMaxCharacters() {
        String longQuery = "a".repeat(101);
        assertThrows(ResponseStatusException.class, () -> service.search(longQuery, 1));
    }

    @Test
    void rejectsPagesBeyondConservativeSearchDepth() {
        assertThrows(ResponseStatusException.class, () -> service.search("fashion", 6));
    }

    @Test
    void rejectsPageLessThanOne() {
        assertThrows(ResponseStatusException.class, () -> service.search("fashion", 0));
    }
}
