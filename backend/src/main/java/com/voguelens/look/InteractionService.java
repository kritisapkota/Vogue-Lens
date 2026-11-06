package com.voguelens.look;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class InteractionService {
    private final JdbcTemplate jdbcTemplate;
    public InteractionService(JdbcTemplate jdbcTemplate) { this.jdbcTemplate = jdbcTemplate; }

    public void record(Long userId, Long lookId, String type) {
        jdbcTemplate.update("INSERT INTO user_interactions(user_id, look_id, interaction_type, occurred_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)",
                userId, lookId, type);
    }
}
