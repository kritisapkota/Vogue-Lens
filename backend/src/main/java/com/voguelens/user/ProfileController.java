package com.voguelens.user;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    private final UserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;

    public ProfileController(UserRepository userRepository, JdbcTemplate jdbcTemplate) {
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public Map<String, Object> profile(Authentication auth) {
        UserAccount user = userRepository.findByEmailIgnoreCase(auth.getName()).orElseThrow();
        List<Map<String, Object>> preferences = jdbcTemplate.queryForList(
                "SELECT preference_type, preference_value FROM user_preferences WHERE user_id = ? ORDER BY preference_type, preference_value",
                user.getId());
        return Map.of(
                "id", user.getId(),
                "email", user.getEmail(),
                "displayName", user.getDisplayName(),
                "preferences", preferences
        );
    }

    @PutMapping("/preferences")
    public Map<String, String> replacePreferences(@RequestBody Map<String, List<String>> body, Authentication auth) {
        UserAccount user = userRepository.findByEmailIgnoreCase(auth.getName()).orElseThrow();
        jdbcTemplate.update("DELETE FROM user_preferences WHERE user_id = ?", user.getId());
        body.forEach((type, values) -> values.forEach(value -> jdbcTemplate.update(
                "INSERT INTO user_preferences(user_id, preference_type, preference_value) VALUES (?, ?, ?)",
                user.getId(), type.toUpperCase(), value)));
        return Map.of("status", "saved");
    }
}
