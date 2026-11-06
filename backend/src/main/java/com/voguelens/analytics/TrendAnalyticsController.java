package com.voguelens.analytics;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;

@RestController
@RequestMapping("/api/trends")
public class TrendAnalyticsController {
    private final TrendAnalyticsService service;
    public TrendAnalyticsController(TrendAnalyticsService service) { this.service = service; }

    @GetMapping("/summary")
    public Map<String, Object> summary() { return service.summary(); }
}
