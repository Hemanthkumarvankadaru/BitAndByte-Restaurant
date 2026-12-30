package com.bitandbyte.restaurant.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** {@code token} comes from the link in the verification email. */
public record VerifyEmailRequest(@NotBlank @Size(max = 100) String token) {
}
