package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.config.EmailConfig;
import com.bitandbyte.restaurant.email.EmailLinkIssuedEvent;
import com.bitandbyte.restaurant.email.PasswordChangedEvent;
import com.bitandbyte.restaurant.exception.ApiException;
import com.bitandbyte.restaurant.model.EmailLinkPurpose;
import com.bitandbyte.restaurant.model.PasswordResetRequest;
import com.bitandbyte.restaurant.model.User;
import com.bitandbyte.restaurant.repository.PasswordResetRequestRepository;
import com.bitandbyte.restaurant.repository.UserRepository;
import com.bitandbyte.restaurant.security.EmailLinkTokenService;
import com.bitandbyte.restaurant.security.RefreshTokenService;
import java.time.Clock;
import java.util.Optional;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * "Forgot password" by email. Customers and the admin get a link right away. For kitchen staff an
 * admin has to approve first, see {@link StaffAccountService}.
 */
@Service
public class PasswordResetService {

    private final UserRepository users;
    private final PasswordResetRequestRepository requests;
    private final EmailLinkTokenService links;
    private final RefreshTokenService refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public PasswordResetService(UserRepository users, PasswordResetRequestRepository requests, EmailLinkTokenService links,
                                RefreshTokenService refreshTokens, PasswordEncoder passwordEncoder,
                                ApplicationEventPublisher events, Clock clock) {
        this.users = users;
        this.requests = requests;
        this.links = links;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.events = events;
        this.clock = clock;
    }

    /**
     * Handles a "forgot password" request. Runs in the background, so neither the response nor its
     * timing reveals whether the account exists or what kind of account it is.
     */
    @Async(EmailConfig.EMAIL_EXECUTOR)
    @Transactional
    public void request(String address) {
        User user = users.findByEmailIgnoreCase(address).filter(User::isActive).orElse(null);
        if (user == null) {
            return;
        }
        switch (user.getRole()) {
            case CUSTOMER -> issueLink(user);
            case ADMIN -> {
                // A mistyped, unverified address must never receive a link to the admin account.
                if (user.isEmailVerified()) {
                    issueLink(user);
                }
            }
            case KITCHEN -> askAdmin(user);
        }
    }

    /** Emails a reset link. Returns false when the account reached its hourly limit. */
    @Transactional
    public boolean issueLink(User user) {
        Optional<String> token = links.issue(user, EmailLinkPurpose.PASSWORD_RESET);
        token.ifPresent(value -> events.publishEvent(new EmailLinkIssuedEvent(
                EmailLinkPurpose.PASSWORD_RESET, user.getEmail(), user.getFullName(), value)));
        return token.isPresent();
    }

    /** One open request per account, however often it is asked for. */
    private void askAdmin(User user) {
        if (requests.existsByUserId(user.getId())) {
            return;
        }
        PasswordResetRequest request = new PasswordResetRequest();
        request.setUser(user);
        request.setRequestedAt(clock.instant());
        requests.save(request);
    }

    /** Sets the new password and signs the user out everywhere. */
    @Transactional
    public void reset(String token, String newPassword) {
        User user = links.consume(token, EmailLinkPurpose.PASSWORD_RESET)
                .filter(User::isActive)
                .orElseThrow(() -> ApiException.badRequest("INVALID_RESET_TOKEN",
                        "This reset link has expired or was already used. Please ask for a new one."));
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        // The link reached their inbox, which proves the address is theirs.
        user.setEmailVerified(true);
        links.invalidateAll(user.getId(), EmailLinkPurpose.PASSWORD_RESET);
        requests.deleteForUser(user.getId());
        refreshTokens.revokeAll(user.getId());
        events.publishEvent(new PasswordChangedEvent(user.getEmail(), user.getFullName()));
    }
}
