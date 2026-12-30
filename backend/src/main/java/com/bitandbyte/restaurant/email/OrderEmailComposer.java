package com.bitandbyte.restaurant.email;

import com.bitandbyte.restaurant.config.EmailProperties;
import com.bitandbyte.restaurant.config.StoreProperties;
import com.bitandbyte.restaurant.exception.ResourceNotFoundException;
import com.bitandbyte.restaurant.model.CustomerOrder;
import com.bitandbyte.restaurant.model.OrderStatus;
import com.bitandbyte.restaurant.model.PaymentStatus;
import com.bitandbyte.restaurant.repository.CustomerOrderRepository;
import com.bitandbyte.restaurant.repository.PaymentRepository;
import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.thymeleaf.context.Context;
import org.thymeleaf.spring6.SpringTemplateEngine;

/**
 * Writes the email for one order status. The HTML part is {@code templates/email/order-status.html};
 * Thymeleaf escapes every value there, so names and reasons typed by people cannot inject HTML.
 */
@Component
public class OrderEmailComposer {

    /** What the template shows. Amounts and times are already formatted. */
    public record View(String heading, String message, String customerName, String orderNumber, String orderedAt,
                       List<Line> lines, String subtotal, String tax, String delivery, String grandTotal,
                       String address, String cancelReason, String refund, String orderUrl) {
    }

    public record Line(String name, int quantity, String total) {
    }

    private record Wording(String subject, String heading, String message) {
    }

    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("d MMM yyyy, h:mm a", Locale.ENGLISH);

    private final CustomerOrderRepository orders;
    private final PaymentRepository payments;
    private final SpringTemplateEngine templates;
    private final EmailProperties properties;
    private final StoreProperties store;

    public OrderEmailComposer(CustomerOrderRepository orders, PaymentRepository payments,
                              SpringTemplateEngine templates, EmailProperties properties, StoreProperties store) {
        this.orders = orders;
        this.payments = payments;
        this.templates = templates;
        this.properties = properties;
        this.store = store;
    }

    /** True for statuses customers are told about. PENDING only means the customer is still paying. */
    public static boolean hasEmailFor(OrderStatus status) {
        return status != OrderStatus.PENDING;
    }

    /** @param status the status to write about; the order may already have moved further */
    @Transactional(readOnly = true)
    public EmailMessage compose(Long orderId, OrderStatus status) {
        CustomerOrder order = orders.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        Wording wording = wordingFor(status);
        View view = view(order, status, wording);
        Context context = new Context(Locale.ENGLISH);
        context.setVariable("order", view);
        return new EmailMessage(order.getUser().getEmail(),
                wording.subject().formatted(order.getOrderNumber()),
                templates.process("email/order-status", context),
                plainText(view));
    }

    private static Wording wordingFor(OrderStatus status) {
        return switch (status) {
            case CONFIRMED -> new Wording("Order %s is confirmed", "Your order is confirmed",
                    "Thank you for your order. We have sent it to our kitchen.");
            case PREPARING -> new Wording("Order %s is being prepared", "We are preparing your food",
                    "Our kitchen has started cooking your order.");
            case OUT_FOR_DELIVERY -> new Wording("Order %s is out for delivery", "Your order is on its way",
                    "Your food has left our kitchen. Please keep your phone close by.");
            case DELIVERED -> new Wording("Order %s was delivered", "Your order was delivered",
                    "Enjoy your meal, and thank you for ordering with us.");
            case CANCELLED -> new Wording("Order %s was cancelled", "Your order was cancelled",
                    "This order will not be delivered.");
            case PENDING -> throw new IllegalArgumentException("No email is sent for PENDING orders");
        };
    }

    private View view(CustomerOrder order, OrderStatus status, Wording wording) {
        boolean cancelled = status == OrderStatus.CANCELLED;
        List<Line> lines = order.getItems().stream()
                .map(item -> new Line(item.getItemName(), item.getQuantity(), rupees(item.getLineTotal())))
                .toList();
        String address = Stream.of(order.getDeliveryStreet(), order.getDeliveryLandmark(), order.getDeliveryCity(),
                        order.getDeliveryState() + " - " + order.getDeliveryPincode())
                .filter(part -> part != null && !part.isBlank())
                .collect(Collectors.joining(", "));
        return new View(wording.heading(), wording.message(), order.getDeliveryName(), order.getOrderNumber(),
                DATE_TIME.format(order.getOrderedAt().atZone(store.timeZone())),
                lines, rupees(order.getSubtotal()), rupees(order.getTaxAmount()),
                order.getDeliveryCharge().signum() == 0 ? "FREE" : rupees(order.getDeliveryCharge()),
                rupees(order.getGrandTotal()), address,
                cancelled ? order.getCancelReason() : null,
                cancelled ? refundText(order.getId()) : null,
                properties.websiteUrl("/orders/" + order.getId()));
    }

    /** Only mentions a refund when a payment is really marked for one. */
    private String refundText(Long orderId) {
        return payments.findByOrderIdOrderByIdAsc(orderId).stream()
                .filter(payment -> payment.getStatus() == PaymentStatus.REFUND_PENDING)
                .findFirst()
                .map(payment -> "Your payment of " + rupees(payment.getAmount())
                        + " will be refunded to the original payment method.")
                .orElse(null);
    }

    private static String plainText(View view) {
        StringBuilder text = new StringBuilder();
        text.append("Hi ").append(view.customerName()).append(",\n\n")
                .append(view.heading()).append(". ").append(view.message()).append("\n\n");
        if (view.cancelReason() != null) {
            text.append("Reason: ").append(view.cancelReason()).append('\n');
        }
        if (view.refund() != null) {
            text.append(view.refund()).append('\n');
        }
        text.append("Order ").append(view.orderNumber()).append(", placed ").append(view.orderedAt()).append("\n\n");
        for (Line line : view.lines()) {
            text.append(line.quantity()).append(" x ").append(line.name()).append(": ").append(line.total()).append('\n');
        }
        text.append("\nSubtotal: ").append(view.subtotal())
                .append("\nGST: ").append(view.tax())
                .append("\nDelivery: ").append(view.delivery())
                .append("\nTotal: ").append(view.grandTotal())
                .append("\n\nDelivery address: ").append(view.address())
                .append("\n\nView your order: ").append(view.orderUrl())
                .append("\n\nBitAndByte Restaurant\n");
        return text.toString();
    }

    private static String rupees(BigDecimal amount) {
        // DecimalFormat is not thread-safe, so each call gets its own.
        return "₹" + new DecimalFormat("#,##0.00", DecimalFormatSymbols.getInstance(Locale.ENGLISH)).format(amount);
    }
}
