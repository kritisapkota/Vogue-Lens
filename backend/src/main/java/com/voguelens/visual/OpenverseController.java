package com.voguelens.visual;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/visual-assets")
public class OpenverseController {
    private final OpenverseService service;
    public OpenverseController(OpenverseService service) { this.service = service; }

    @GetMapping("/search")
    public List<VisualAsset> search(@RequestParam String q, @RequestParam(defaultValue = "1") int page) {
        return service.search(q, page);
    }
}
