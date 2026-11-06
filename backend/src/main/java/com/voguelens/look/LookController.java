package com.voguelens.look;

import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Page;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/looks")
public class LookController {
    private final LookService lookService;
    public LookController(LookService lookService) { this.lookService = lookService; }

    @GetMapping
    public Page<LookResponse> discover(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String style,
            @RequestParam(required = false) String color,
            @RequestParam(required = false) String occasion,
            @RequestParam(required = false) String season,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size) {
        return lookService.discover(q, category, style, color, occasion, season, page, size);
    }

    @GetMapping("/{id}")
    public LookResponse detail(@PathVariable Long id, Authentication auth) {
        return lookService.detail(id, auth == null ? null : auth.getName());
    }

    @GetMapping("/{id}/similar")
    public List<LookResponse> similar(@PathVariable Long id) { return lookService.similar(id); }

    @GetMapping("/featured")
    public List<LookResponse> featured() { return lookService.featured(); }

    @GetMapping("/trending")
    public List<LookResponse> trending() { return lookService.trending(); }

    @GetMapping("/editors-picks")
    public List<LookResponse> editorsPicks() { return lookService.editorsPicks(); }

    @PostMapping("/{id}/save")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable Long id, Authentication auth) { lookService.saveLook(auth.getName(), id); }

    @DeleteMapping("/{id}/save")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsave(@PathVariable Long id, Authentication auth) { lookService.unsaveLook(auth.getName(), id); }

    @GetMapping("/saved/mine")
    public List<LookResponse> saved(Authentication auth) { return lookService.saved(auth.getName()); }
}
