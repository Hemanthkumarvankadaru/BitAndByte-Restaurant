package com.bitandbyte.restaurant.controller;

import static com.bitandbyte.restaurant.support.AuthTestSupport.PASSWORD;
import static com.bitandbyte.restaurant.support.AuthTestSupport.loginJson;
import static com.bitandbyte.restaurant.support.AuthTestSupport.refreshJson;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.bitandbyte.restaurant.config.EmailConfig;
import com.bitandbyte.restaurant.model.EmailLinkPurpose;
import com.bitandbyte.restaurant.model.EmailLinkToken;
import com.bitandbyte.restaurant.model.Role;
import com.bitandbyte.restaurant.model.User;
import com.bitandbyte.restaurant.repository.EmailLinkTokenRepository;
import com.bitandbyte.restaurant.repository.UserRepository;
import com.bitandbyte.restaurant.support.AuthTestSupport;
import com.bitandbyte.restaurant.support.AuthTestSupport.TestUser;
import com.bitandbyte.restaurant.support.EmailTestSupport;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import java.time.Instant;
import java.util.List;
import java.util.Properties;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** "Forgot password" through the real endpoints. Only the mail server is fake. */
@SpringBootTest(properties = {
        "bitandbyte.email.from=orders@bitandbyte.example",
        "bitandbyte.email.frontend-url=https://shop.example"})
@AutoConfigureMockMvc
class PasswordResetTest {

    private static final String NEW_PASSWORD = "NewBiryani456";

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository users;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private EmailLinkTokenRepository tokens;
    @Autowired @Qualifier(EmailConfig.EMAIL_EXECUTOR) private ThreadPoolTaskExecutor emailExecutor;
    @MockitoBean private JavaMailSender mailSender;

    private TestUser customer;

    @BeforeEach
    void setUp() throws Exception {
        when(mailSender.createMimeMessage()).thenAnswer(call -> new MimeMessage(Session.getInstance(new Properties())));
        customer = AuthTestSupport.registerCustomer(mockMvc);
        // Registering sends a verification email; these tests are about reset emails only.
        EmailTestSupport.waitForEmails(emailExecutor);
        clearInvocations(mailSender);
    }

    /** Leaves no email behind that could show up in the next test. */
    @AfterEach
    void finishEmails() throws Exception {
        EmailTestSupport.waitForEmails(emailExecutor);
    }

    @Test
    void resetChangesThePasswordOnceAndSignsOutEverywhere() throws Exception {
        String token = requestToken(1);
        assertThat(tokens.findAll()).noneMatch(t -> t.getTokenHash().equals(token));

        reset(token, NEW_PASSWORD).andExpect(status().isOk());

        login(PASSWORD).andExpect(status().isUnauthorized());
        login(NEW_PASSWORD).andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON)
                .content(refreshJson(customer.refreshToken()))).andExpect(status().isUnauthorized());
        assertThat(sent(2).get(1).getSubject()).isEqualTo("Your BitAndByte password was changed");

        expectInvalid(reset(token, "Another789"));
    }

    @Test
    void unknownUnverifiedAdminAndDisabledAccountsGetTheSameAnswerAndNoEmail() throws Exception {
        User user = users.findByUsernameIgnoreCase(customer.username()).orElseThrow();
        user.setActive(false);
        users.save(user);
        User admin = EmailTestSupport.createStaff(users, passwordEncoder, Role.ADMIN);
        admin.setEmailVerified(false);
        users.save(admin);

        for (String email : List.of("nobody@example.com", admin.getEmail(), customer.email())) {
            forgot(email).andExpect(status().isOk()).andExpect(jsonPath("$.message")
                    .value("If an account uses this email, it will get a link to reset the password. "
                            + "For kitchen staff, an admin approves it first."));
        }
        EmailTestSupport.waitForEmails(emailExecutor);
        verify(mailSender, never()).send(any(MimeMessage.class));
    }

    @Test
    void anAccountGetsAtMostFiveLinksPerHour() throws Exception {
        for (int i = 1; i <= 5; i++) {
            requestToken(i);
        }
        forgot(customer.email()).andExpect(status().isOk());
        EmailTestSupport.waitForEmails(emailExecutor);
        verify(mailSender, times(5)).send(any(MimeMessage.class));
    }

    @Test
    void oneResetAlsoClosesOlderLinks() throws Exception {
        String first = requestToken(1);
        String second = requestToken(2);
        reset(second, NEW_PASSWORD).andExpect(status().isOk());
        expectInvalid(reset(first, "Another789"));
    }

    @Test
    void expiredAndMadeUpTokensAreRejected() throws Exception {
        String token = requestToken(1);
        Long userId = users.findByUsernameIgnoreCase(customer.username()).orElseThrow().getId();
        EmailLinkToken saved = tokens.findAll().stream()
                .filter(t -> t.getUser().getId().equals(userId) && t.getPurpose() == EmailLinkPurpose.PASSWORD_RESET)
                .findFirst().orElseThrow();
        saved.setExpiresAt(Instant.now().minusSeconds(1));
        tokens.save(saved);

        expectInvalid(reset(token, NEW_PASSWORD));
        expectInvalid(reset("made-up", NEW_PASSWORD));
        login(PASSWORD).andExpect(status().isOk());
    }

    @Test
    void aWeakPasswordIsRejectedAndTheLinkStillWorks() throws Exception {
        String token = requestToken(1);
        reset(token, "short").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("newPassword"));
        reset(token, NEW_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void changingTheEmailOrPasswordClosesOpenLinks() throws Exception {
        String beforePasswordChange = requestToken(1);
        mockMvc.perform(put("/api/profile/password").header("Authorization", customer.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}".formatted(PASSWORD, NEW_PASSWORD)))
                .andExpect(status().isOk());
        expectInvalid(reset(beforePasswordChange, "Another789"));

        String beforeEmailChange = requestToken(2);
        mockMvc.perform(put("/api/profile").header("Authorization", customer.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"fullName":"Test Customer","email":"new_%s","phone":"%s","age":30,"gender":"FEMALE"}
                        """.formatted(customer.email(), customer.phone())))
                .andExpect(status().isOk());
        expectInvalid(reset(beforeEmailChange, "Another789"));
    }

    // ---- Helpers ----

    private ResultActions forgot(String email) throws Exception {
        return mockMvc.perform(post("/api/auth/forgot-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\"}".formatted(email)));
    }

    private ResultActions reset(String token, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"%s\",\"newPassword\":\"%s\"}".formatted(token, password)));
    }

    private ResultActions login(String password) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(loginJson(customer.username(), password)));
    }

    private static void expectInvalid(ResultActions result) throws Exception {
        result.andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value("INVALID_RESET_TOKEN"));
    }

    /** Asks for a link and reads the token from the email. {@code emailCount} counts this email too. */
    private String requestToken(int emailCount) throws Exception {
        forgot(customer.email().toUpperCase()).andExpect(status().isOk());
        MimeMessage message = sent(emailCount).get(emailCount - 1);
        assertThat(message.getAllRecipients()).extracting(Object::toString).containsExactly(customer.email());
        return EmailTestSupport.tokenFrom(message, "reset-password");
    }

    private List<MimeMessage> sent(int count) throws Exception {
        EmailTestSupport.waitForEmails(emailExecutor);
        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender, times(count)).send(captor.capture());
        return captor.getAllValues();
    }
}
