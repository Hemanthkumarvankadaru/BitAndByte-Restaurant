package com.bitandbyte.restaurant.controller;

import static com.bitandbyte.restaurant.support.ShopTestSupport.addToCart;
import static com.bitandbyte.restaurant.support.ShopTestSupport.placeOrder;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.bitandbyte.restaurant.config.EmailConfig;
import com.bitandbyte.restaurant.model.MenuItem;
import com.bitandbyte.restaurant.repository.CategoryRepository;
import com.bitandbyte.restaurant.repository.MenuItemRepository;
import com.bitandbyte.restaurant.support.AuthTestSupport;
import com.bitandbyte.restaurant.support.AuthTestSupport.TestUser;
import com.bitandbyte.restaurant.support.EmailTestSupport;
import com.bitandbyte.restaurant.support.MenuFixtures;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** Email verification through the real endpoints. Only the mail server is fake. */
@SpringBootTest(properties = {
        "bitandbyte.email.from=orders@bitandbyte.example",
        "bitandbyte.email.frontend-url=https://shop.example"})
@AutoConfigureMockMvc
class EmailVerificationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private CategoryRepository categories;
    @Autowired private MenuItemRepository menuItems;
    @Autowired @Qualifier(EmailConfig.EMAIL_EXECUTOR) private ThreadPoolTaskExecutor emailExecutor;
    @MockitoBean private JavaMailSender mailSender;

    private TestUser customer;

    @BeforeEach
    void setUp() throws Exception {
        when(mailSender.createMimeMessage()).thenAnswer(call -> new MimeMessage(Session.getInstance(new Properties())));
        customer = AuthTestSupport.registerCustomer(mockMvc);
    }

    /** Leaves no email behind that could show up in the next test. */
    @AfterEach
    void finishEmails() throws Exception {
        EmailTestSupport.waitForEmails(emailExecutor);
    }

    @Test
    void customerMustVerifyBeforeOrdering() throws Exception {
        MenuItem dish = MenuFixtures.item(menuItems, MenuFixtures.category(categories), "Verify Curry", "100.00", 5);
        addToCart(mockMvc, customer, dish.getId(), 1).andExpect(status().isOk());
        expectMustVerify(true);
        placeOrder(mockMvc, customer, "RAZORPAY").andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("EMAIL_NOT_VERIFIED"));
        assertThat(menuItems.findById(dish.getId()).orElseThrow().getStockQuantity()).isEqualTo(5);

        MimeMessage message = sent(1).get(0);
        assertThat(message.getAllRecipients()).extracting(Object::toString).containsExactly(customer.email());
        String token = EmailTestSupport.tokenFrom(message, "verify-email");
        verifyEmail(token).andExpect(status().isOk());
        // Opening the link twice is not an error.
        verifyEmail(token).andExpect(status().isOk());

        expectMustVerify(false);
        placeOrder(mockMvc, customer, "RAZORPAY").andExpect(status().isCreated());
    }

    @Test
    void aResetTokenCannotVerifyAndAMadeUpOneIsRejected() throws Exception {
        sent(1);
        mockMvc.perform(post("/api/auth/forgot-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\"}".formatted(customer.email()))).andExpect(status().isOk());
        String resetToken = EmailTestSupport.tokenFrom(sent(2).get(1), "reset-password");
        for (String token : List.of(resetToken, "made-up")) {
            verifyEmail(token).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("INVALID_VERIFICATION_LINK"));
        }
        expectMustVerify(true);

        // Using the reset link proves the address, so no second email is needed.
        mockMvc.perform(post("/api/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"%s\",\"newPassword\":\"NewBiryani456\"}".formatted(resetToken)))
                .andExpect(status().isOk());
        expectMustVerify(false);
    }

    @Test
    void changingTheEmailNeedsANewVerificationAndClosesTheOldLink() throws Exception {
        String oldToken = EmailTestSupport.tokenFrom(sent(1).get(0), "verify-email");
        mockMvc.perform(put("/api/profile").header("Authorization", customer.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"fullName":"Test Customer","email":"new_%s","phone":"%s","age":30,"gender":"FEMALE"}
                        """.formatted(customer.email(), customer.phone())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.mustVerifyEmail").value(true));

        verifyEmail(oldToken).andExpect(status().isBadRequest());
        MimeMessage message = sent(2).get(1);
        assertThat(message.getAllRecipients()).extracting(Object::toString).containsExactly("new_" + customer.email());
        verifyEmail(EmailTestSupport.tokenFrom(message, "verify-email")).andExpect(status().isOk());
        expectMustVerify(false);
    }

    @Test
    void resendIsLimitedAndNeedsLogin() throws Exception {
        mockMvc.perform(post("/api/auth/resend-verification")).andExpect(status().isUnauthorized());
        // Registration already sent the first of five.
        for (int i = 2; i <= 5; i++) {
            resend().andExpect(status().isOk());
        }
        resend().andExpect(status().isTooManyRequests()).andExpect(jsonPath("$.error").value("TOO_MANY_EMAILS"));
        sent(5);
    }

    @Test
    void resendDoesNothingOnceVerified() throws Exception {
        verifyEmail(EmailTestSupport.tokenFrom(sent(1).get(0), "verify-email")).andExpect(status().isOk());
        clearInvocations(mailSender);
        resend().andExpect(status().isOk());
        sent(0);
    }

    // ---- Helpers ----

    private ResultActions verifyEmail(String token) throws Exception {
        return mockMvc.perform(post("/api/auth/verify-email").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"%s\"}".formatted(token)));
    }

    private ResultActions resend() throws Exception {
        return mockMvc.perform(post("/api/auth/resend-verification").header("Authorization", customer.bearer()));
    }

    private void expectMustVerify(boolean expected) throws Exception {
        mockMvc.perform(get("/api/auth/me").header("Authorization", customer.bearer()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.mustVerifyEmail").value(expected));
    }

    private List<MimeMessage> sent(int count) throws Exception {
        EmailTestSupport.waitForEmails(emailExecutor);
        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender, times(count)).send(captor.capture());
        return captor.getAllValues();
    }
}
