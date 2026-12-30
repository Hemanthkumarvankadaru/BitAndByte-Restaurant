package com.bitandbyte.restaurant.dto.admin;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** @param email where to send the link. A different address than the saved one is saved to the account. */
public record ApprovePasswordResetRequest(@NotBlank @Email @Size(max = 120) String email) {
}
