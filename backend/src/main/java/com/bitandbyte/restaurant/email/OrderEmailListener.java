package com.bitandbyte.restaurant.email;

import com.bitandbyte.restaurant.config.EmailConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Emails the customer when their order changes status.
 *
 * <p>Runs only after the order is saved (a rolled-back order sends nothing) and on a background
 * thread. A failed email is logged and never reaches the customer's request.
 */
@Component
public class OrderEmailListener {

    private static final Logger log = LoggerFactory.getLogger(OrderEmailListener.class);

    private final OrderEmailComposer composer;
    private final EmailSender sender;

    public OrderEmailListener(OrderEmailComposer composer, EmailSender sender) {
        this.composer = composer;
        this.sender = sender;
    }

    @Async(EmailConfig.EMAIL_EXECUTOR)
    @TransactionalEventListener
    public void onStatusChanged(OrderStatusChangedEvent event) {
        if (!sender.isEnabled() || !OrderEmailComposer.hasEmailFor(event.status())) {
            return;
        }
        try {
            sender.send(composer.compose(event.orderId(), event.status()));
            log.info("Sent {} email for order id {}", event.status(), event.orderId());
        } catch (Exception e) {
            log.error("Could not send {} email for order id {}", event.status(), event.orderId(), e);
        }
    }
}
