package com.bitandbyte.restaurant.dto.admin;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangeAdminEmailRequest(
        @NotBlank @Email @Size(max = 120) String email,
        @NotBlank @Size(max = 64) String currentPassword) {
}
