package com.bitandbyte.restaurant.support;

import com.bitandbyte.restaurant.model.Role;
import com.bitandbyte.restaurant.model.User;
import com.bitandbyte.restaurant.repository.UserRepository;
import com.bitandbyte.restaurant.support.AuthTestSupport.TestUser;
import jakarta.mail.internet.MimeMessage;
import java.io.ByteArrayOutputStream;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Steps shared by tests that switch emails on. */
public final class EmailTestSupport {

    /**
     * Waits until all emails queued so far are handled. It fills every email thread with a task that
     * only ends when all of them run at once, which is only possible after the earlier work is done.
     */
    public static void waitForEmails(ThreadPoolTaskExecutor executor) throws Exception {
        // Two rounds: a password reset queues its email from an email thread.
        for (int round = 0; round < 2; round++) {
            CyclicBarrier allThreads = new CyclicBarrier(executor.getCorePoolSize());
            Future<?>[] tasks = new Future<?>[executor.getCorePoolSize()];
            for (int i = 0; i < tasks.length; i++) {
                tasks[i] = executor.submit(() -> allThreads.await(30, TimeUnit.SECONDS));
            }
            for (Future<?> task : tasks) {
                task.get(30, TimeUnit.SECONDS);
            }
        }
    }

    public static User verifyEmail(UserRepository users, TestUser customer) {
        User user = users.findByUsernameIgnoreCase(customer.username()).orElseThrow();
        user.setEmailVerified(true);
        return users.save(user);
    }

    /** A separate staff account, so tests never change the seeded ones. The password is {@link AuthTestSupport#PASSWORD}. */
    public static User createStaff(UserRepository users, PasswordEncoder passwordEncoder, Role role) {
        String suffix = AuthTestSupport.uniqueSuffix();
        User user = new User();
        user.setUsername("staff_" + suffix);
        user.setEmail("staff_" + suffix + "@example.com");
        user.setPhone(AuthTestSupport.uniquePhone());
        user.setFullName("Test Staff");
        user.setPasswordHash(passwordEncoder.encode(AuthTestSupport.PASSWORD));
        user.setRole(role);
        user.setEmailVerified(true);
        return users.save(user);
    }

    /** Reads the token from a link such as {@code https://shop.example/reset-password#token=...}. */
    public static String tokenFrom(MimeMessage message, String page) throws Exception {
        ByteArrayOutputStream raw = new ByteArrayOutputStream();
        message.saveChanges();
        message.writeTo(raw);
        // Undo quoted-printable: soft line breaks and the encoded '='.
        String body = raw.toString().replace("=\r\n", "").replace("=3D", "=");
        Matcher link = Pattern.compile("https://shop\\.example/" + page + "#token=([\\w-]{43})").matcher(body);
        if (!link.find()) {
            throw new AssertionError("No " + page + " link in the email: " + message.getSubject());
        }
        return link.group(1);
    }

    private EmailTestSupport() {
    }
}
