package com.bitandbyte.restaurant.email;

/** Published when a customer set a new password through a "forgot password" link. */
public record PasswordChangedEvent(String email, String fullName) {
}
