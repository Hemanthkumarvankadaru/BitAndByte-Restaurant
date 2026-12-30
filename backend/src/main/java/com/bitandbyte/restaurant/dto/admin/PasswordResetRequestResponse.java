package com.bitandbyte.restaurant.dto.admin;

import com.bitandbyte.restaurant.model.PasswordResetRequest;
import java.time.Instant;

/** A staff member waiting for a password reset email. */
public record PasswordResetRequestResponse(
        Long id,
        String username,
        String fullName,
        String email,
        Instant requestedAt) {

    public static PasswordResetRequestResponse from(PasswordResetRequest request) {
        return new PasswordResetRequestResponse(request.getId(), request.getUser().getUsername(),
                request.getUser().getFullName(), request.getUser().getEmail(), request.getRequestedAt());
    }
}
