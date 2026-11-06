package com.voguelens.config;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;

@RestController
public class ProjectInfoController {
    @GetMapping("/api/version")
    public Map<String,String> version() { return Map.of("name","Vogue Lens","release","phase-1-to-8-mvp"); }
}
