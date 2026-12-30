package com.bitandbyte.restaurant.email;

import com.bitandbyte.restaurant.config.EmailProperties;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.io.UnsupportedEncodingException;
import java.nio.charset.StandardCharsets;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailException;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

/** Sends one email over SMTP and retries short mail-server problems. Call it off the request thread. */
@Component
public class EmailSender {

    private static final Logger log = LoggerFactory.getLogger(EmailSender.class);

    private final JavaMailSender mailSender;
    private final EmailProperties properties;

    public EmailSender(JavaMailSender mailSender, EmailProperties properties) {
        this.mailSender = mailSender;
        this.properties = properties;
        if (properties.isEnabled()) {
            log.info("Customer emails are on.");
        } else {
            log.warn("Customer emails are off (orders, email verification, password reset). Set MAIL_USERNAME and MAIL_PASSWORD in the environment or backend/.env.");
        }
    }

    public boolean isEnabled() {
        return properties.isEnabled();
    }

    /** @throws MailException when every attempt failed */
    public void send(EmailMessage email) {
        MimeMessage message = toMessage(email);
        for (int attempt = 1; ; attempt++) {
            try {
                mailSender.send(message);
                return;
            } catch (MailAuthenticationException e) {
                // Wrong credentials stay wrong, and repeated tries can lock the mail account.
                throw e;
            } catch (MailException e) {
                if (attempt >= properties.maxAttempts() || !pauseBeforeRetry(attempt)) {
                    throw e;
                }
                log.warn("Email attempt {} of {} failed, trying again: {}", attempt, properties.maxAttempts(),
                        e.getMessage());
            }
        }
    }

    private MimeMessage toMessage(EmailMessage email) {
        MimeMessage message = mailSender.createMimeMessage();
        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(properties.from(), properties.fromName());
            helper.setTo(email.to());
            helper.setSubject(email.subject());
            helper.setText(email.text(), email.html());
            return message;
        } catch (MessagingException | UnsupportedEncodingException e) {
            throw new MailPreparationException("Could not build the email", e);
        }
    }

    /** Returns false when the app is shutting down and there is no time for another attempt. */
    private boolean pauseBeforeRetry(int attempt) {
        try {
            Thread.sleep(properties.retryDelay().toMillis() * attempt);
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }
}
