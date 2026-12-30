package com.bitandbyte.restaurant.email;

import static com.bitandbyte.restaurant.support.ShopTestSupport.addToCart;
import static com.bitandbyte.restaurant.support.ShopTestSupport.orderOne;
import static com.bitandbyte.restaurant.support.ShopTestSupport.placeOrder;
import static com.bitandbyte.restaurant.support.ShopTestSupport.setStatus;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.bitandbyte.restaurant.config.EmailConfig;
import com.bitandbyte.restaurant.model.MenuItem;
import com.bitandbyte.restaurant.model.OrderStatus;
import com.bitandbyte.restaurant.repository.CategoryRepository;
import com.bitandbyte.restaurant.repository.MenuItemRepository;
import com.bitandbyte.restaurant.repository.UserRepository;
import com.bitandbyte.restaurant.support.AuthTestSupport;
import com.bitandbyte.restaurant.support.AuthTestSupport.TestUser;
import com.bitandbyte.restaurant.support.EmailTestSupport;
import com.bitandbyte.restaurant.support.MenuFixtures;
import com.jayway.jsonpath.JsonPath;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import java.util.ArrayList;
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
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.MediaType;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Order emails, from the real endpoints down to the finished message. Only the mail server is fake. */
@SpringBootTest(properties = {
        "bitandbyte.email.from=orders@bitandbyte.example",
        "bitandbyte.email.frontend-url=https://shop.example/",
        "bitandbyte.email.retry-delay=1ms"})
@AutoConfigureMockMvc
class OrderEmailTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private CategoryRepository categories;
    @Autowired private MenuItemRepository menuItems;
    @Autowired private UserRepository users;
    @Autowired @Qualifier(EmailConfig.EMAIL_EXECUTOR) private ThreadPoolTaskExecutor emailExecutor;
    @Autowired private OrderEmailComposer composer;
    @Autowired private EmailSender sender;
    @Autowired private ApplicationEventPublisher events;
    @Autowired private PlatformTransactionManager transactions;
    @MockitoBean private JavaMailSender mailSender;

    private TestUser customer;
    private MenuItem dish;

    @BeforeEach
    void setUp() throws Exception {
        when(mailSender.createMimeMessage()).thenAnswer(call -> new MimeMessage(Session.getInstance(new Properties())));
        customer = AuthTestSupport.registerCustomer(mockMvc);
        dish = MenuFixtures.item(menuItems, MenuFixtures.category(categories), "Mail Curry", "600.00", 10);
        // Registering sends a verification email; these tests are about order emails only.
        EmailTestSupport.verifyEmail(users, customer);
        EmailTestSupport.waitForEmails(emailExecutor);
        clearInvocations(mailSender);
    }

    /** Leaves no email behind that could show up in the next test. */
    @AfterEach
    void finishEmails() throws Exception {
        EmailTestSupport.waitForEmails(emailExecutor);
    }

    @Test
    void confirmedOrderIsEmailedToTheCustomer() throws Exception {
        long orderId = orderOne(mockMvc, customer, dish.getId(), 2);

        MimeMessage message = sentMessages(1).get(0);
        assertThat(message.getAllRecipients()).extracting(Object::toString).containsExactly(customer.email());
        assertThat(((InternetAddress) message.getFrom()[0]).getAddress()).isEqualTo("orders@bitandbyte.example");
        assertThat(message.getSubject()).matches("Order BB-\\d{8}-\\w{5} is confirmed");
        for (String type : List.of("text/plain", "text/html")) {
            assertThat(body(message, type)).as(type)
                    .contains("Mail Curry", "₹1,200.00", "₹60.00", "FREE", "₹1,260.00", "Banjara Hills")
                    .contains("https://shop.example/orders/" + orderId)
                    .doesNotContain("Reason:");
        }
    }

    @Test
    void everyLaterStatusIsEmailedOnce() throws Exception {
        TestUser admin = AuthTestSupport.loginAdmin(mockMvc);
        long orderId = orderOne(mockMvc, customer, dish.getId(), 1);
        sentMessages(1);
        int sent = 1;
        for (String next : List.of("PREPARING", "OUT_FOR_DELIVERY", "DELIVERED")) {
            setStatus(mockMvc, admin, orderId, next).andExpect(status().isOk());
            sentMessages(++sent);
        }
        assertThat(subjects(sentMessages(4))).satisfiesExactly(
                s -> assertThat(s).endsWith("is confirmed"),
                s -> assertThat(s).endsWith("is being prepared"),
                s -> assertThat(s).endsWith("is out for delivery"),
                s -> assertThat(s).endsWith("was delivered"));
    }

    @Test
    void unpaidOrderIsEmailedOnlyAfterPaymentAndCancellingItMentionsTheRefund() throws Exception {
        long orderId = placeUnpaidOrder();
        EmailTestSupport.waitForEmails(emailExecutor);
        verify(mailSender, never()).send(any(MimeMessage.class));

        mockMvc.perform(post("/api/payments/test/" + orderId + "/simulate").param("action", "CONFIRM")
                .header("Authorization", customer.bearer())).andExpect(status().isOk());
        sentMessages(1);
        cancel(orderId, "Changed <b>my</b> mind");

        MimeMessage message = sentMessages(2).get(1);
        assertThat(message.getSubject()).endsWith("was cancelled");
        assertThat(body(message, "text/plain"))
                .contains("Reason: Changed <b>my</b> mind")
                .contains("Your payment of ₹630.00 will be refunded");
        assertThat(body(message, "text/html"))
                .contains("Changed &lt;b&gt;my&lt;/b&gt; mind")
                .contains("Your payment of ₹630.00 will be refunded");
    }

    @Test
    void cancellingAnUnpaidOrderDoesNotPromiseARefund() throws Exception {
        long orderId = placeUnpaidOrder();
        cancel(orderId, "Ordered by mistake");
        assertThat(body(sentMessages(1).get(0), "text/plain")).contains("Ordered by mistake").doesNotContain("refunded");
    }

    @Test
    void aBrokenMailServerDoesNotBreakTheOrder() throws Exception {
        doThrow(new MailSendException("connection refused")).when(mailSender).send(any(MimeMessage.class));
        addToCart(mockMvc, customer, dish.getId(), 1).andExpect(status().isOk());
        placeOrder(mockMvc, customer, "COD")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("CONFIRMED"));
        // Three attempts, then it gives up.
        EmailTestSupport.waitForEmails(emailExecutor);
        verify(mailSender, times(3)).send(any(MimeMessage.class));
    }

    @Test
    void aShortOutageIsRetried() {
        doThrow(new MailSendException("busy")).doNothing().when(mailSender).send(any(MimeMessage.class));
        sender.send(new EmailMessage("a@example.com", "Subject", "<p>Hi</p>", "Hi"));
        verify(mailSender, times(2)).send(any(MimeMessage.class));
    }

    @Test
    void wrongMailPasswordIsNotRetried() {
        doThrow(new MailAuthenticationException("bad credentials")).when(mailSender).send(any(MimeMessage.class));
        assertThatThrownBy(() -> sender.send(new EmailMessage("a@example.com", "Subject", "<p>Hi</p>", "Hi")))
                .isInstanceOf(MailAuthenticationException.class);
        verify(mailSender, times(1)).send(any(MimeMessage.class));
    }

    @Test
    void aRolledBackChangeSendsNothing() throws Exception {
        long orderId = placeUnpaidOrder();
        new TransactionTemplate(transactions).executeWithoutResult(tx -> {
            events.publishEvent(new OrderStatusChangedEvent(orderId, OrderStatus.CONFIRMED));
            tx.setRollbackOnly();
        });
        EmailTestSupport.waitForEmails(emailExecutor);
        verify(mailSender, never()).send(any(MimeMessage.class));
    }

    @Test
    void everyStatusExceptPendingHasAnEmail() throws Exception {
        doNothing().when(mailSender).send(any(MimeMessage.class));
        long orderId = placeUnpaidOrder();
        for (OrderStatus status : OrderStatus.values()) {
            if (status == OrderStatus.PENDING) {
                assertThat(OrderEmailComposer.hasEmailFor(status)).isFalse();
            } else {
                assertThat(OrderEmailComposer.hasEmailFor(status)).isTrue();
                assertThat(composer.compose(orderId, status).subject()).startsWith("Order BB-");
            }
        }
    }

    // ---- Helpers ----

    private long placeUnpaidOrder() throws Exception {
        addToCart(mockMvc, customer, dish.getId(), 1).andExpect(status().isOk());
        String body = placeOrder(mockMvc, customer, "RAZORPAY").andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.data.id")).longValue();
    }

    private void cancel(long orderId, String reason) throws Exception {
        mockMvc.perform(post("/api/orders/" + orderId + "/cancel").header("Authorization", customer.bearer())
                .contentType(MediaType.APPLICATION_JSON).content("{\"reason\":\"%s\"}".formatted(reason)))
                .andExpect(status().isOk());
    }

    /** Waits until exactly {@code count} emails were sent in this test and returns them in order. */
    private List<MimeMessage> sentMessages(int count) throws Exception {
        EmailTestSupport.waitForEmails(emailExecutor);
        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender, times(count)).send(captor.capture());
        return captor.getAllValues();
    }

    private static List<String> subjects(List<MimeMessage> messages) throws Exception {
        List<String> subjects = new ArrayList<>();
        for (MimeMessage message : messages) {
            subjects.add(message.getSubject());
        }
        return subjects;
    }

    /** The text of the first part with this content type. */
    private static String body(MimeMessage message, String mimeType) throws Exception {
        message.saveChanges();
        return find(message, mimeType);
    }

    private static String find(Part part, String mimeType) throws Exception {
        if (part.isMimeType(mimeType)) {
            return (String) part.getContent();
        }
        if (part.getContent() instanceof Multipart parts) {
            for (int i = 0; i < parts.getCount(); i++) {
                String found = find(parts.getBodyPart(i), mimeType);
                if (found != null) {
                    return found;
                }
            }
        }
        return null;
    }
}
