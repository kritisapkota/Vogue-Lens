package com.voguelens.collection;

import com.voguelens.look.Look;
import com.voguelens.look.LookRepository;
import com.voguelens.user.UserAccount;
import com.voguelens.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CollectionService {
    private final CollectionRepository collectionRepository;
    private final UserRepository userRepository;
    private final LookRepository lookRepository;

    public CollectionService(CollectionRepository collectionRepository, UserRepository userRepository, LookRepository lookRepository) {
        this.collectionRepository = collectionRepository;
        this.userRepository = userRepository;
        this.lookRepository = lookRepository;
    }

    @Transactional(readOnly = true)
    public List<CollectionResponse> mine(String email) {
        UserAccount user = getUser(email);
        return collectionRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream().map(CollectionResponse::from).toList();
    }

    @Transactional
    public CollectionResponse create(String email, CollectionRequest request) {
        UserAccount user = getUser(email);
        FashionCollection collection = collectionRepository.save(new FashionCollection(user, request.name().trim(), request.description()));
        return CollectionResponse.from(collection);
    }

    @Transactional
    public CollectionResponse addLook(String email, Long collectionId, Long lookId) {
        UserAccount user = getUser(email);
        FashionCollection collection = getOwned(collectionId, user.getId());
        Look look = lookRepository.findById(lookId).orElseThrow(() -> new IllegalArgumentException("Look not found"));
        collection.getLooks().add(look);
        return CollectionResponse.from(collection);
    }

    @Transactional
    public CollectionResponse removeLook(String email, Long collectionId, Long lookId) {
        UserAccount user = getUser(email);
        FashionCollection collection = getOwned(collectionId, user.getId());
        collection.getLooks().removeIf(look -> look.getId().equals(lookId));
        return CollectionResponse.from(collection);
    }

    @Transactional
    public void delete(String email, Long collectionId) {
        UserAccount user = getUser(email);
        collectionRepository.delete(getOwned(collectionId, user.getId()));
    }

    private UserAccount getUser(String email) {
        return userRepository.findByEmailIgnoreCase(email).orElseThrow(() -> new IllegalArgumentException("User not found"));
    }
    private FashionCollection getOwned(Long id, Long userId) {
        return collectionRepository.findByIdAndUserId(id, userId).orElseThrow(() -> new IllegalArgumentException("Collection not found"));
    }
}
