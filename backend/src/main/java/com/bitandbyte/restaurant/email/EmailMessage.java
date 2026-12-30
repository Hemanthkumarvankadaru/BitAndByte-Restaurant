package com.bitandbyte.restaurant.email;

/** A finished email, ready to send. {@code text} is shown by mail apps that do not display HTML. */
public record EmailMessage(String to, String subject, String html, String text) {
}
