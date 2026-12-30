package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.config.EmailProperties;
import com.bitandbyte.restaurant.dto.admin.ApprovePasswordResetRequest;
import com.bitandbyte.restaurant.dto.admin.ChangeAdminEmailRequest;
import com.bitandbyte.restaurant.dto.admin.PasswordResetRequestResponse;
import com.bitandbyte.restaurant.dto.auth.UserResponse;
import com.bitandbyte.restaurant.exception.ApiException;
import com.bitandbyte.restaurant.exception.ResourceNotFoundException;
import com.bitandbyte.restaurant.model.EmailLinkPurpose;
import com.bitandbyte.restaurant.model.PasswordResetRequest;
import com.bitandbyte.restaurant.model.User;
import com.bitandbyte.restaurant.repository.PasswordResetRequestRepository;
import com.bitandbyte.restaurant.repository.UserRepository;
import com.bitandbyte.restaurant.security.CurrentUser;
import com.bitandbyte.restaurant.security.EmailLinkTokenService;
import java.util.List;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What an admin does for staff accounts: decide on kitchen password resets, and set their own email. */
@Service
public class StaffAccountService {

    private static final Logger log = LoggerFactory.getLogger(StaffAccountService.class);

    private final PasswordResetRequestRepository requests;
    private final UserRepository users;
    private final PasswordResetService passwordReset;
    private final EmailVerificationService verification;
    private final EmailLinkTokenService links;
    private final EmailProperties email;
    private final PasswordEncoder passwordEncoder;
    private final CurrentUser currentUser;

    public StaffAccountService(PasswordResetRequestRepository requests, UserRepository users,
                               PasswordResetService passwordReset, EmailVerificationService verification,
                               EmailLinkTokenService links, EmailProperties email, PasswordEncoder passwordEncoder,
                               CurrentUser currentUser) {
        this.requests = requests;
        this.users = users;
        this.passwordReset = passwordReset;
        this.verification = verification;
        this.links = links;
        this.email = email;
        this.passwordEncoder = passwordEncoder;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public List<PasswordResetRequestResponse> passwordRequests() {
        return requests.findAllByOrderByRequestedAtAsc().stream().map(PasswordResetRequestResponse::from).toList();
    }

    /** Emails the reset link. If that is not possible, the request stays open. */
    @Transactional
    public void approve(Long requestId, ApprovePasswordResetRequest approval) {
        if (!email.isEnabled()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EMAIL_UNAVAILABLE",
                    "Emails are switched off, so the link cannot be sent.");
        }
        PasswordResetRequest request = find(requestId);
        User user = request.getUser();
        String address = normalise(approval.email());
        if (!address.equalsIgnoreCase(user.getEmail())) {
            requireFree(address, user);
            // Links sent to the old address must stop working.
            links.invalidateAll(user.getId(), EmailLinkPurpose.PASSWORD_RESET);
            user.setEmail(address);
        }
        if (!passwordReset.issueLink(user)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_EMAILS",
                    "This account already got several links in the last hour. Please try again later.");
        }
        requests.delete(request);
        log.info("Admin {} approved a password reset for user {}", currentUser.id(), user.getId());
    }

    @Transactional
    public void reject(Long requestId) {
        PasswordResetRequest request = find(requestId);
        requests.delete(request);
        log.info("Admin {} rejected a password reset for user {}", currentUser.id(), request.getUser().getId());
    }

    /**
     * The admin's own address. It can reset the admin password, so changing it needs the current
     * password, and the new address must be verified before a reset link is sent to it.
     */
    @Transactional
    public UserResponse changeOwnEmail(ChangeAdminEmailRequest change) {
        Long id = currentUser.id();
        User admin = users.findById(id).orElseThrow(() -> new ResourceNotFoundException("User", id));
        if (!passwordEncoder.matches(change.currentPassword(), admin.getPasswordHash())) {
            throw ApiException.badRequest("WRONG_PASSWORD", "Current password is incorrect");
        }
        String address = normalise(change.email());
        if (!address.equalsIgnoreCase(admin.getEmail())) {
            requireFree(address, admin);
            admin.setEmail(address);
            users.saveAndFlush(admin);
            verification.onEmailChanged(admin);
        }
        return UserResponse.from(admin, verification.mustVerify(admin));
    }

    private void requireFree(String address, User user) {
        if (users.existsByEmailIgnoreCaseAndIdNot(address, user.getId())) {
            throw ApiException.conflict("EMAIL_TAKEN", "An account with this email already exists");
        }
    }

    private PasswordResetRequest find(Long id) {
        return requests.findById(id).orElseThrow(() -> new ResourceNotFoundException("Password request", id));
    }

    private static String normalise(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
