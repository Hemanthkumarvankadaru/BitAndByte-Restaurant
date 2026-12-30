package com.bitandbyte.restaurant.security;

import com.bitandbyte.restaurant.config.EmailLinkProperties;
import com.bitandbyte.restaurant.model.EmailLinkPurpose;
import com.bitandbyte.restaurant.model.EmailLinkToken;
import com.bitandbyte.restaurant.model.User;
import com.bitandbyte.restaurant.repository.EmailLinkTokenRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** One-time tokens for links in emails: password reset and email verification. */
@Service
public class EmailLinkTokenService {

    private static final Logger log = LoggerFactory.getLogger(EmailLinkTokenService.class);
    private static final Duration LIMIT_WINDOW = Duration.ofHours(1);

    private final EmailLinkTokenRepository tokens;
    private final EmailLinkProperties properties;
    private final Clock clock;

    public EmailLinkTokenService(EmailLinkTokenRepository tokens, EmailLinkProperties properties, Clock clock) {
        this.tokens = tokens;
        this.properties = properties;
        this.clock = clock;
    }

    /** A new token, which is never stored or logged. Empty when the account reached its hourly limit. */
    @Transactional
    public Optional<String> issue(User user, EmailLinkPurpose purpose) {
        Instant now = clock.instant();
        Instant windowStart = now.minus(LIMIT_WINDOW);
        if (tokens.countByUserIdAndPurposeAndCreatedAtAfter(user.getId(), purpose, windowStart)
                >= properties.maxPerHour()) {
            log.warn("Hourly limit for {} links reached for user {}", purpose, user.getId());
            return Optional.empty();
        }
        tokens.deleteExpired(user.getId(), windowStart);

        String value = OpaqueToken.generate();
        EmailLinkToken token = new EmailLinkToken();
        token.setUser(user);
        token.setPurpose(purpose);
        token.setTokenHash(OpaqueToken.hash(value));
        token.setCreatedAt(now);
        token.setExpiresAt(now.plus(properties.ttl(purpose)));
        tokens.save(token);
        return Optional.of(value);
    }

    /** Uses up a token and returns its owner. Empty when it is unknown, expired or already used. */
    @Transactional
    public Optional<User> consume(String value, EmailLinkPurpose purpose) {
        if (tokens.markUsed(OpaqueToken.hash(value), purpose, clock.instant()) == 0) {
            return Optional.empty();
        }
        return findOwner(value, purpose);
    }

    /** The owner of a token, whether or not it still works. */
    @Transactional(readOnly = true)
    public Optional<User> findOwner(String value, EmailLinkPurpose purpose) {
        return tokens.findByTokenHashAndPurpose(OpaqueToken.hash(value), purpose).map(EmailLinkToken::getUser);
    }

    /** Makes every open link of this kind stop working. */
    @Transactional
    public void invalidateAll(Long userId, EmailLinkPurpose purpose) {
        tokens.markAllUsed(userId, purpose, clock.instant());
    }
}
