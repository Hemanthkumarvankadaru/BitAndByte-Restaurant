package com.bitandbyte.restaurant.email;

import com.bitandbyte.restaurant.config.EmailConfig;
import com.bitandbyte.restaurant.config.EmailLinkProperties;
import com.bitandbyte.restaurant.config.EmailProperties;
import java.time.Duration;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.thymeleaf.context.Context;
import org.thymeleaf.spring6.SpringTemplateEngine;

/**
 * Account emails: verify your address, reset your password, and "your password was changed".
 * Like order emails, they go out after the change is saved, on a background thread.
 */
@Component
public class AccountMailer {

    private static final Logger log = LoggerFactory.getLogger(AccountMailer.class);

    private final EmailSender sender;
    private final SpringTemplateEngine templates;
    private final EmailProperties email;
    private final EmailLinkProperties links;

    public AccountMailer(EmailSender sender, SpringTemplateEngine templates, EmailProperties email,
                         EmailLinkProperties links) {
        this.sender = sender;
        this.templates = templates;
        this.email = email;
        this.links = links;
    }

    @Async(EmailConfig.EMAIL_EXECUTOR)
    @TransactionalEventListener
    public void onLinkIssued(EmailLinkIssuedEvent event) {
        String validFor = inWords(links.ttl(event.purpose()));
        // Tokens go after '#', so the browser never sends them to a server or in a Referer header.
        EmailMessage message = switch (event.purpose()) {
            case VERIFY_EMAIL -> compose(event.email(), event.fullName(), "Verify your email address",
                    "Verify your email address",
                    "Welcome to BitAndByte Restaurant. Please confirm that this is your email address, so you can "
                            + "place orders and get updates about them. This link expires in " + validFor + ".",
                    "Verify email", email.websiteUrl("/verify-email#token=" + event.token()),
                    "If you did not create an account with us, ignore this email.");
            case PASSWORD_RESET -> compose(event.email(), event.fullName(), "Reset your BitAndByte password",
                    "Reset your password",
                    "We got a request to reset your password. This link works once and expires in " + validFor + ".",
                    "Choose a new password", email.websiteUrl("/reset-password#token=" + event.token()),
                    "If you did not ask for this, ignore this email. Your password stays the same.");
        };
        send(message, event.purpose() + " link");
    }

    @Async(EmailConfig.EMAIL_EXECUTOR)
    @TransactionalEventListener
    public void onPasswordChanged(PasswordChangedEvent event) {
        send(compose(event.email(), event.fullName(), "Your BitAndByte password was changed",
                "Your password was changed",
                "You can now log in with your new password. All your devices have been signed out.",
                "Log in", email.websiteUrl("/login"),
                "If this was not you, reset your password again right away and check who can open your email."),
                "password changed");
    }

    private void send(EmailMessage message, String kind) {
        if (!sender.isEnabled()) {
            return;
        }
        try {
            sender.send(message);
            log.info("Sent {} email", kind);
        } catch (Exception e) {
            log.error("Could not send {} email", kind, e);
        }
    }

    private EmailMessage compose(String to, String name, String subject, String heading, String message,
                                 String buttonText, String buttonUrl, String note) {
        Context context = new Context(Locale.ENGLISH);
        context.setVariable("heading", heading);
        context.setVariable("name", name);
        context.setVariable("message", message);
        context.setVariable("buttonText", buttonText);
        context.setVariable("buttonUrl", buttonUrl);
        context.setVariable("note", note);
        String text = """
                Hi %s,

                %s

                %s: %s

                %s

                BitAndByte Restaurant
                """.formatted(name, message, buttonText, buttonUrl, note);
        return new EmailMessage(to, subject, templates.process("email/account", context), text);
    }

    private static String inWords(Duration duration) {
        return duration.toHours() >= 1 ? duration.toHours() + " hours" : duration.toMinutes() + " minutes";
    }
}
