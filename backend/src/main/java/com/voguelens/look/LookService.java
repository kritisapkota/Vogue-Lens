package com.voguelens.look;

import com.voguelens.user.UserAccount;
import com.voguelens.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class LookService {
    private final LookRepository lookRepository;
    private final SavedLookRepository savedLookRepository;
    private final UserRepository userRepository;
    private final InteractionService interactionService;

    public LookService(LookRepository lookRepository, SavedLookRepository savedLookRepository,
                       UserRepository userRepository, InteractionService interactionService) {
        this.lookRepository = lookRepository;
        this.savedLookRepository = savedLookRepository;
        this.userRepository = userRepository;
        this.interactionService = interactionService;
    }

    @Transactional(readOnly = true)
    public Page<LookResponse> discover(String q, String category, String style, String color,
                                       String occasion, String season, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 60));
        return lookRepository.findAll(
                LookSpecifications.matches(q, category, style, color, occasion, season),
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "trendScore").and(Sort.by(Sort.Direction.DESC, "id")))
        ).map(LookResponse::from);
    }

    @Transactional
    public LookResponse detail(Long id, String viewerEmail) {
        Look look = getLook(id);
        if (viewerEmail != null) {
            UserAccount viewer = getUser(viewerEmail);
            interactionService.record(viewer.getId(), id, "VIEW");
        }
        return LookResponse.from(look);
    }

    @Transactional(readOnly = true)
    public List<LookResponse> similar(Long id) {
        Look look = getLook(id);
        return lookRepository.findTop6ByStyleIdAndIdNotOrderByTrendScoreDesc(look.getStyle().getId(), id)
                .stream().map(LookResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<LookResponse> featured() { return lookRepository.findTop8ByFeaturedTrueOrderByTrendScoreDesc().stream().map(LookResponse::from).toList(); }
    @Transactional(readOnly = true)
    public List<LookResponse> trending() { return lookRepository.findTop8ByTrendingTrueOrderByTrendScoreDesc().stream().map(LookResponse::from).toList(); }
    @Transactional(readOnly = true)
    public List<LookResponse> editorsPicks() { return lookRepository.findTop8ByEditorsPickTrueOrderByTrendScoreDesc().stream().map(LookResponse::from).toList(); }

    @Transactional
    public void saveLook(String email, Long lookId) {
        UserAccount user = getUser(email);
        Look look = getLook(lookId);
        if (savedLookRepository.findByUserIdAndLookId(user.getId(), lookId).isEmpty()) {
            savedLookRepository.save(new SavedLook(user, look));
            interactionService.record(user.getId(), lookId, "SAVE");
        }
    }

    @Transactional
    public void unsaveLook(String email, Long lookId) {
        UserAccount user = getUser(email);
        savedLookRepository.findByUserIdAndLookId(user.getId(), lookId).ifPresent(savedLookRepository::delete);
    }

    @Transactional(readOnly = true)
    public List<LookResponse> saved(String email) {
        UserAccount user = getUser(email);
        return savedLookRepository.findByUserIdOrderBySavedAtDesc(user.getId()).stream()
                .map(s -> LookResponse.from(s.getLook())).toList();
    }

    private Look getLook(Long id) {
        return lookRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Look not found"));
    }

    private UserAccount getUser(String email) {
        return userRepository.findByEmailIgnoreCase(email).orElseThrow(() -> new IllegalArgumentException("User not found"));
    }
}
