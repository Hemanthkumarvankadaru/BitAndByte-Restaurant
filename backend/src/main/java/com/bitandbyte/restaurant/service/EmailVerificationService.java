package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.config.EmailProperties;
import com.bitandbyte.restaurant.email.EmailLinkIssuedEvent;
import com.bitandbyte.restaurant.exception.ApiException;
import com.bitandbyte.restaurant.exception.ResourceNotFoundException;
import com.bitandbyte.restaurant.model.EmailLinkPurpose;
import com.bitandbyte.restaurant.model.Role;
import com.bitandbyte.restaurant.model.User;
import com.bitandbyte.restaurant.repository.UserRepository;
import com.bitandbyte.restaurant.security.EmailLinkTokenService;
import java.util.Optional;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Customers confirm their email address before their first order. An admin confirms a changed
 * address before it can receive a password reset link. The admin manages kitchen addresses. While
 * emails are switched off nobody could receive a link, so nothing is required then.
 */
@Service
public class EmailVerificationService {

    private final UserRepository users;
    private final EmailLinkTokenService links;
    private final EmailProperties email;
    private final ApplicationEventPublisher events;

    public EmailVerificationService(UserRepository users, EmailLinkTokenService links, EmailProperties email,
                                    ApplicationEventPublisher events) {
        this.users = users;
        this.links = links;
        this.email = email;
        this.events = events;
    }

    public boolean mustVerify(User user) {
        return email.isEnabled() && user.getRole() != Role.KITCHEN && !user.isEmailVerified();
    }

    public void requireVerified(User user) {
        if (mustVerify(user)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "EMAIL_NOT_VERIFIED",
                    "Please verify your email address before you order. Use the link we emailed you.");
        }
    }

    /** Emails a link if one is needed. Returns false when the hourly limit was reached. */
    @Transactional
    public boolean sendLink(User user) {
        if (!mustVerify(user)) {
            return true;
        }
        Optional<String> token = links.issue(user, EmailLinkPurpose.VERIFY_EMAIL);
        token.ifPresent(value -> events.publishEvent(new EmailLinkIssuedEvent(
                EmailLinkPurpose.VERIFY_EMAIL, user.getEmail(), user.getFullName(), value)));
        return token.isPresent();
    }

    @Transactional
    public void resend(Long userId) {
        User user = users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User", userId));
        if (!sendLink(user)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_EMAILS",
                    "We already sent you several emails. Please check your spam folder, or try again in an hour.");
        }
    }

    /** Opening the same link again is fine once the address is verified. */
    @Transactional
    public void verify(String token) {
        Optional<User> owner = links.consume(token, EmailLinkPurpose.VERIFY_EMAIL);
        if (owner.isPresent()) {
            owner.get().setEmailVerified(true);
            return;
        }
        if (links.findOwner(token, EmailLinkPurpose.VERIFY_EMAIL).filter(User::isEmailVerified).isEmpty()) {
            throw ApiException.badRequest("INVALID_VERIFICATION_LINK",
                    "This link has expired or is no longer valid. Please ask for a new one.");
        }
    }

    /** Call when a user changes their own address: the new one is unverified and old links stop working. */
    @Transactional
    public void onEmailChanged(User user) {
        links.invalidateAll(user.getId(), EmailLinkPurpose.VERIFY_EMAIL);
        links.invalidateAll(user.getId(), EmailLinkPurpose.PASSWORD_RESET);
        user.setEmailVerified(false);
        sendLink(user);
    }
}
