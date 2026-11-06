package com.voguelens.analytics;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class TrendAnalyticsService {
    private final JdbcTemplate jdbcTemplate;
    public TrendAnalyticsService(JdbcTemplate jdbcTemplate) { this.jdbcTemplate = jdbcTemplate; }

    public Map<String, Object> summary() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("popularStyles", rows("""
                SELECT s.name label, SUM(CASE WHEN ui.interaction_type = 'SAVE' THEN 1 ELSE 0 END) saves
                FROM styles s JOIN looks l ON l.style_id=s.id
                LEFT JOIN user_interactions ui ON ui.look_id=l.id
                GROUP BY s.id,s.name ORDER BY saves DESC, s.name LIMIT 8
                """));
        out.put("popularCategories", rows("""
                SELECT c.name label, SUM(CASE WHEN ui.interaction_type = 'SAVE' THEN 1 ELSE 0 END) saves
                FROM categories c JOIN looks l ON l.category_id=c.id
                LEFT JOIN user_interactions ui ON ui.look_id=l.id
                GROUP BY c.id,c.name ORDER BY saves DESC, c.name LIMIT 8
                """));
        out.put("popularColors", rows("""
                SELECT co.name label, SUM(CASE WHEN ui.interaction_type = 'SAVE' THEN 1 ELSE 0 END) saves
                FROM colors co JOIN look_colors lc ON lc.color_id=co.id
                JOIN looks l ON l.id=lc.look_id
                LEFT JOIN user_interactions ui ON ui.look_id=l.id
                GROUP BY co.id,co.name ORDER BY saves DESC, co.name LIMIT 8
                """));
        out.put("seasonalTrends", rows("""
                SELECT season label, ROUND(AVG(trend_score),1) score
                FROM looks GROUP BY season ORDER BY score DESC
                """));
        out.put("styleCombinations", rows("""
                SELECT CONCAT(s.name,' + ',c.name) label, COUNT(*) looks
                FROM looks l JOIN styles s ON s.id=l.style_id JOIN categories c ON c.id=l.category_id
                GROUP BY s.name,c.name ORDER BY looks DESC LIMIT 8
                """));
        return out;
    }

    private List<Map<String, Object>> rows(String sql) { return jdbcTemplate.queryForList(sql); }
}
