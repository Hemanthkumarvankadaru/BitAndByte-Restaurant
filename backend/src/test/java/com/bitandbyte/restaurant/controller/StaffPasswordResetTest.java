package com.bitandbyte.restaurant.controller;

import static com.bitandbyte.restaurant.support.AuthTestSupport.PASSWORD;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.bitandbyte.restaurant.config.EmailConfig;
import com.bitandbyte.restaurant.model.Role;
import com.bitandbyte.restaurant.model.User;
import com.bitandbyte.restaurant.repository.UserRepository;
import com.bitandbyte.restaurant.support.AuthTestSupport;
import com.bitandbyte.restaurant.support.AuthTestSupport.TestUser;
import com.bitandbyte.restaurant.support.EmailTestSupport;
import com.jayway.jsonpath.JsonPath;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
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

/** Forgotten staff passwords: direct for the admin, with admin approval for the kitchen. */
@SpringBootTest(properties = {
        "bitandbyte.email.from=orders@bitandbyte.example",
        "bitandbyte.email.frontend-url=https://shop.example"})
@AutoConfigureMockMvc
class StaffPasswordResetTest {

    private static final String NEW_PASSWORD = "NewBiryani456";

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository users;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired @Qualifier(EmailConfig.EMAIL_EXECUTOR) private ThreadPoolTaskExecutor emailExecutor;
    @MockitoBean private JavaMailSender mailSender;

    private User adminUser;
    private User kitchenUser;
    private TestUser admin;

    @BeforeEach
    void setUp() throws Exception {
        when(mailSender.createMimeMessage()).thenAnswer(call -> new MimeMessage(Session.getInstance(new Properties())));
        adminUser = EmailTestSupport.createStaff(users, passwordEncoder, Role.ADMIN);
        kitchenUser = EmailTestSupport.createStaff(users, passwordEncoder, Role.KITCHEN);
        admin = AuthTestSupport.login(mockMvc, adminUser.getUsername(), PASSWORD);
    }

    /** Leaves no email behind that could show up in the next test. */
    @AfterEach
    void finishEmails() throws Exception {
        EmailTestSupport.waitForEmails(emailExecutor);
    }

    @Test
    void adminGetsALinkDirectlyAndAtMostFivePerHour() throws Exception {
        for (int i = 0; i < 6; i++) {
            forgot(adminUser.getEmail());
        }
        List<MimeMessage> messages = sent(5);
        assertThat(messages.get(0).getAllRecipients()).extracting(Object::toString)
                .containsExactly(adminUser.getEmail());
        reset(EmailTestSupport.tokenFrom(messages.get(0), "reset-password")).andExpect(status().isOk());
        AuthTestSupport.login(mockMvc, adminUser.getUsername(), NEW_PASSWORD);
    }

    @Test
    void kitchenGetsTheLinkOnlyAfterAnAdminApproves() throws Exception {
        forgot(kitchenUser.getEmail());
        forgot(kitchenUser.getEmail());
        sent(0);

        // Asking twice still makes one request.
        int id = openRequestId();
        approve(id, kitchenUser.getEmail()).andExpect(status().isOk());
        String token = EmailTestSupport.tokenFrom(sent(1).get(0), "reset-password");
        reset(token).andExpect(status().isOk());
        AuthTestSupport.login(mockMvc, kitchenUser.getUsername(), NEW_PASSWORD);

        approve(id, kitchenUser.getEmail()).andExpect(status().isNotFound());
    }

    @Test
    void adminCanCorrectTheKitchenAddress() throws Exception {
        forgot(kitchenUser.getEmail());
        EmailTestSupport.waitForEmails(emailExecutor);
        int id = openRequestId();
        approve(id, adminUser.getEmail()).andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EMAIL_TAKEN"));

        String real = "real_" + kitchenUser.getEmail();
        approve(id, real).andExpect(status().isOk());
        assertThat(sent(1).get(0).getAllRecipients()).extracting(Object::toString).containsExactly(real);
        assertThat(users.findById(kitchenUser.getId()).orElseThrow().getEmail()).isEqualTo(real);
    }

    @Test
    void rejectedRequestSendsNothing() throws Exception {
        forgot(kitchenUser.getEmail());
        EmailTestSupport.waitForEmails(emailExecutor);
        mockMvc.perform(delete("/api/admin/password-requests/" + openRequestId())
                .header("Authorization", admin.bearer())).andExpect(status().isOk());
        assertThat(openRequests()).isEmpty();
        sent(0);
    }

    @Test
    void kitchenAlsoGetsAtMostFiveLinksPerHour() throws Exception {
        for (int i = 0; i < 5; i++) {
            forgot(kitchenUser.getEmail());
            EmailTestSupport.waitForEmails(emailExecutor);
            approve(openRequestId(), kitchenUser.getEmail()).andExpect(status().isOk());
        }
        forgot(kitchenUser.getEmail());
        EmailTestSupport.waitForEmails(emailExecutor);
        approve(openRequestId(), kitchenUser.getEmail()).andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value("TOO_MANY_EMAILS"));
        // The request stays open, so the admin can approve it later.
        assertThat(openRequests()).hasSize(1);
        sent(5);
    }

    @Test
    void onlyAdminsSeeAndDecideRequests() throws Exception {
        TestUser kitchen = AuthTestSupport.login(mockMvc, kitchenUser.getUsername(), PASSWORD);
        mockMvc.perform(get("/api/admin/password-requests").header("Authorization", kitchen.bearer()))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/password-requests/1/approve").header("Authorization", kitchen.bearer())
                .contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"a@example.com\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void aNewAdminEmailNeedsThePasswordAndMustBeVerifiedBeforeItCanResetIt() throws Exception {
        String next = "next_" + adminUser.getEmail();
        changeEmail(next, "WrongPass1").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("WRONG_PASSWORD"));
        changeEmail(next, PASSWORD).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value(next))
                .andExpect(jsonPath("$.data.mustVerifyEmail").value(true));
        String verifyToken = EmailTestSupport.tokenFrom(sent(1).get(0), "verify-email");

        clearInvocations(mailSender);
        forgot(next);
        sent(0);

        mockMvc.perform(post("/api/auth/verify-email").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"%s\"}".formatted(verifyToken))).andExpect(status().isOk());
        forgot(next);
        assertThat(sent(1).get(0).getSubject()).isEqualTo("Reset your BitAndByte password");
    }

    // ---- Helpers ----

    private void forgot(String email) throws Exception {
        mockMvc.perform(post("/api/auth/forgot-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\"}".formatted(email))).andExpect(status().isOk());
    }

    private ResultActions reset(String token) throws Exception {
        return mockMvc.perform(post("/api/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"%s\",\"newPassword\":\"%s\"}".formatted(token, NEW_PASSWORD)));
    }

    private ResultActions approve(int id, String email) throws Exception {
        return mockMvc.perform(post("/api/admin/password-requests/" + id + "/approve")
                .header("Authorization", admin.bearer()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\"}".formatted(email)));
    }

    private ResultActions changeEmail(String email, String password) throws Exception {
        return mockMvc.perform(put("/api/admin/account/email").header("Authorization", admin.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"currentPassword\":\"%s\"}".formatted(email, password)));
    }

    /** Ids of this test's kitchen account only; the database is shared with other tests. */
    private List<Integer> openRequests() throws Exception {
        String body = mockMvc.perform(get("/api/admin/password-requests").header("Authorization", admin.bearer()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data[?(@.username == '%s')].id".formatted(kitchenUser.getUsername()));
    }

    private int openRequestId() throws Exception {
        List<Integer> ids = openRequests();
        assertThat(ids).hasSize(1);
        return ids.get(0);
    }

    private List<MimeMessage> sent(int count) throws Exception {
        EmailTestSupport.waitForEmails(emailExecutor);
        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender, times(count)).send(captor.capture());
        return captor.getAllValues();
    }
}
