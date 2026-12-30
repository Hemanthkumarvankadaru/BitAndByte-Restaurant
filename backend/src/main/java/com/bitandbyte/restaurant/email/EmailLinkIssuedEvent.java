package com.bitandbyte.restaurant.email;

import com.bitandbyte.restaurant.model.EmailLinkPurpose;

/** Published when a one-time link was created. {@code token} is secret: do not log this event. */
public record EmailLinkIssuedEvent(EmailLinkPurpose purpose, String email, String fullName, String token) {
}
