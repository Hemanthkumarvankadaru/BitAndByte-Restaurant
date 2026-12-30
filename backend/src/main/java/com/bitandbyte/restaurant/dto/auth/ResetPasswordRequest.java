package com.bitandbyte.restaurant.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** {@code token} comes from the link in the "forgot password" email. */
public record ResetPasswordRequest(
        @NotBlank @Size(max = 100) String token,
        @NotBlank @Pattern(regexp = AuthDtos.PASSWORD_PATTERN, message = AuthDtos.PASSWORD_MESSAGE) String newPassword) {
}
