package com.voguelens.visual;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class OpenverseService {
    private record Entry(Instant expires, List<VisualAsset> assets) {}
    private final RestClient client;
    private final String token;
    private final Map<String, Entry> cache = new ConcurrentHashMap<>();
    private final AtomicLong lastCall = new AtomicLong();

    public OpenverseService(RestClient.Builder builder,
            @Value("${app.openverse.base-url:https://api.openverse.org/v1}") String baseUrl,
            @Value("${app.openverse.token:}") String token) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(5000);
        requestFactory.setReadTimeout(10000);
        this.client = builder.baseUrl(baseUrl).requestFactory(requestFactory).build();
        this.token = token;
    }

    public List<VisualAsset> search(String query, int page) {
        String q = query == null ? "" : query.trim();
        if (q.length() < 2 || q.length() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Search query must be 2–100 characters");
        }
        if (page < 1 || page > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page must be between 1 and 5");
        }
        String key = q.toLowerCase(Locale.ROOT) + ":" + page;
        Entry hit = cache.get(key);
        if (hit != null && hit.expires().isAfter(Instant.now())) {
            return hit.assets();
        }
        long now = System.currentTimeMillis(), previous = lastCall.get();
        if (now - previous < 1000 || !lastCall.compareAndSet(previous, now)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please wait before searching again");
        }
        try {
            JsonNode response = client.get()
                    .uri(uri -> uri.path("/images/")
                            .queryParam("q", q)
                            .queryParam("page", page)
                            .queryParam("page_size", 20)
                            .build())
                    .headers(h -> {
                        if (token != null && !token.isBlank()) h.setBearerAuth(token);
                    })
                    .retrieve()
                    .body(JsonNode.class);

            List<VisualAsset> assets = new ArrayList<>();
            if (response != null && response.path("results").isArray()) {
                for (JsonNode n : response.path("results")) {
                    String image = n.path("url").asText("");
                    if (!image.startsWith("https://")) continue;
                    String title = n.path("title").asText("Untitled fashion reference");
                    String creator = n.path("creator").asText("");
                    String license = n.path("license").asText("CC");
                    String attribution = (creator.isBlank() ? "" : creator + " — ") + title
                            + (license.isBlank() ? "" : " (" + license + ")");

                    assets.add(new VisualAsset(
                            n.path("id").asText(),
                            title,
                            image,
                            n.path("thumbnail").asText(image),
                            n.path("foreign_landing_url").asText(""),
                            creator,
                            n.path("creator_url").asText(""),
                            license,
                            n.path("license_url").asText(""),
                            attribution
                    ));
                }
            }
            List<VisualAsset> result = List.copyOf(assets);
            if (cache.size() >= 100) cache.clear();
            cache.put(key, new Entry(Instant.now().plusSeconds(300), result));
            return result;
        } catch (ResponseStatusException e) {
            throw e;
        } catch (HttpClientErrorException.TooManyRequests e) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Openverse rate limit reached; retry later");
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Openverse search is temporarily unavailable");
        }
    }

    public List<VisualAssetDto> searchAsDtos(String query, int page) {
        List<VisualAsset> raw = search(query, page);
        return raw.stream().map(a -> new VisualAssetDto(
                null,
                "OPENVERSE",
                a.id(),
                "OPENVERSE_REFERENCE",
                "LOOK",
                a.title(),
                inferCategory(query),
                null,
                List.of("fashion", "openverse", "inspiration"),
                a.imageUrl(),
                a.thumbnailUrl(),
                a.sourceUrl(),
                a.creator(),
                a.creatorUrl(),
                a.license(),
                a.licenseUrl(),
                a.attribution(),
                true,
                Instant.now()
        )).toList();
    }

    private String inferCategory(String query) {
        if (query == null) return null;
        String lower = query.toLowerCase(Locale.ROOT);
        if (lower.contains("top") || lower.contains("shirt") || lower.contains("blouse") || lower.contains("sweater")) return "Tops";
        if (lower.contains("bottom") || lower.contains("jean") || lower.contains("pant") || lower.contains("skirt") || lower.contains("short")) return "Bottoms";
        if (lower.contains("dress") || lower.contains("gown") || lower.contains("jumpsuit")) return "Dresses";
        if (lower.contains("jacket") || lower.contains("blazer") || lower.contains("coat") || lower.contains("cardigan")) return "Outerwear";
        if (lower.contains("shoe") || lower.contains("sneaker") || lower.contains("boot") || lower.contains("heel") || lower.contains("sandal")) return "Footwear";
        if (lower.contains("bag") || lower.contains("belt") || lower.contains("watch") || lower.contains("scarf") || lower.contains("hat")) return "Accessories";
        return null;
    }
}
