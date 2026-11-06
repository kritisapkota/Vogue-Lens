package com.voguelens.studio;

import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.http.HttpMethod;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import org.springframework.http.MediaType;

import static org.junit.jupiter.api.Assertions.*;

class AiStylistServiceTest {
    @Test void reportsAiDisabledWithoutBackendKey() {
        AiStylistService service = new AiStylistService(RestClient.builder(), "https://api.openai.com/v1", "", "gpt-4.1-mini");
        assertFalse(service.enabled());
        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> service.analyze("user@example.com","https://images.example/item.jpg"));
        assertEquals(503, error.getStatusCode().value());
    }

    @Test void rejectsNonHttpsImageUrls() {
        AiStylistService service = new AiStylistService(RestClient.builder(), "https://api.openai.com/v1", "test-key", "gpt-4.1-mini");
        assertThrows(ResponseStatusException.class, () -> service.analyze("user@example.com","http://example.com/item.jpg"));
    }

    @Test void sendsImageAnalysisThroughBackendResponsesApi() {
        RestClient.Builder builder=RestClient.builder();
        MockRestServiceServer server=MockRestServiceServer.bindTo(builder).build();
        AiStylistService service=new AiStylistService(builder.baseUrl("https://api.openai.com/v1").build(),"test-key","gpt-4.1-mini");
        server.expect(requestTo("https://api.openai.com/v1/responses"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization","Bearer test-key"))
                .andExpect(content().json("{\"model\":\"gpt-4.1-mini\",\"input\":[{\"role\":\"user\",\"content\":[{\"type\":\"input_text\"},{\"type\":\"input_image\",\"image_url\":\"https://images.example/look.jpg\",\"detail\":\"low\"}]}]}"))
                .andRespond(withSuccess("{\"output\":[{\"type\":\"message\",\"content\":[{\"type\":\"output_text\",\"text\":\"Blue jacket and denim\"}]}]}",MediaType.APPLICATION_JSON));
        assertEquals("Blue jacket and denim",service.analyze("user@example.com","https://images.example/look.jpg"));
        server.verify();
    }
}
