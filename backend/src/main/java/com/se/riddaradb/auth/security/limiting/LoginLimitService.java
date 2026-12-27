package com.se.riddaradb.auth.security.limiting;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
public class LoginLimitService {

    private final Cache<String, Integer> attempts =
            Caffeine.newBuilder()
                    .expireAfterWrite(Duration.ofMinutes(15))
                    .build();

    private static final int MAX_ATTEMPTS = 5;

    public boolean isBlocked(String username) {
        Integer count = attempts.getIfPresent(username);
        return count != null && count >= MAX_ATTEMPTS;

    }

    public void recordFailedAttempt(String username) {
        //Inserts new key with value 1, or adds current value to 1
        attempts.asMap().merge(username, 1, Integer::sum);
    }

    public void resetAttempts(String username) {
        attempts.invalidate(username);
    }
}
